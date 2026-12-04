import { spawn } from 'node:child_process';
import { mkdtemp, readFile, readdir, realpath, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, isAbsolute, join } from 'node:path';

async function openai(turn, env, signal, { images, fetchResponse = fetch } = {}) {
  const { schema, instructions, ...input } = turn;
  const message = JSON.stringify(input);
  const content = images ? [
    { type: 'input_text', text: message },
    ...images.map(image => ({ type: 'input_image', detail: 'low', image_url: `data:${image.mime};base64,${image.bytes.toString('base64')}` })),
  ] : null;
  const response = await fetchResponse('https://api.openai.com/v1/responses', {
    method: 'POST', redirect: 'error',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.OPENAI_API_KEY },
    body: JSON.stringify({
      model: env.BAGGED_OPENAI_MODEL || 'gpt-5-mini', store: false, max_output_tokens: 2400,
      instructions, input: content ? [{ role: 'user', content }] : message,
      text: { format: { type: 'json_schema', name: content ? 'bagged_reference_layout' : input.review ? 'bagged_launch_review' : 'bagged_edits', strict: true, schema } },
    }),
    signal: AbortSignal.any([signal, AbortSignal.timeout(40_000)]),
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error(response.status === 429 ? 'quota' : 'provider');
  }
  if (!response.body) throw new Error('provider');
  let size = 0;
  const chunks = [];
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > 96_000) throw new Error('interpretation');
    chunks.push(chunk);
  }
  const result = JSON.parse(Buffer.concat(chunks, size));
  const output = result.output?.flatMap(item => item.type === 'message' ? item.content : []) ?? [];
  if (result.status !== 'completed' || output.length !== 1 || output[0].type !== 'output_text') {
    throw new Error('interpretation');
  }
  return JSON.parse(output[0].text);
}

async function codexExecutable(env) {
  const windows = process.platform === 'win32';
  const name = windows ? 'codex.exe' : 'codex';
  const found = env.CODEX_EXECUTABLE;
  if (found) {
    if (!isAbsolute(found) || (windows && !/[/\\]codex\.exe$/i.test(found))) throw new Error('provider');
    return realpath(found);
  }
  if (windows && env.LOCALAPPDATA) {
    const path = join(env.LOCALAPPDATA, 'OpenAI', 'Codex', 'bin');
    const editions = await readdir(path, { withFileTypes: true }).catch(() => []);
    const binaries = await Promise.all(editions.filter(entry => entry.isDirectory()).map(async entry => {
      const file = join(path, entry.name, name);
      const details = await stat(file).catch(() => null);
      return details?.isFile() ? { file, date: details.mtimeMs } : null;
    }));
    const bundled = binaries.filter(Boolean).sort((a, b) => b.date - a.date)[0];
    if (bundled) return realpath(bundled.file);
  }
  for (const directory of (env.PATH || env.Path || '').split(delimiter).filter(isAbsolute)) {
    const file = join(directory, name);
    if ((await stat(file).catch(() => null))?.isFile()) return realpath(file);
  }
  throw new Error('provider');
}

const allowedEnv = new Set(['PATH', 'PATHEXT', 'SYSTEMROOT', 'WINDIR', 'COMSPEC', 'USERPROFILE',
  'LOCALAPPDATA', 'APPDATA', 'PROGRAMFILES', 'PROGRAMDATA', 'HOME', 'TMP', 'TEMP', 'TMPDIR',
  'SYSTEMDRIVE', 'HOMEDRIVE', 'HOMEPATH', 'LANG', 'LC_ALL', 'USER', 'LOGNAME']);

function child(binary, args, cwd, env, input, signal) {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const windows = process.platform === 'win32';
    const job = spawn(binary, args, { cwd, env, windowsHide: true, detached: !windows, stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    let stopped = false;
    const terminate = () => {
      if (!job.pid || job.exitCode !== null || stopped) return;
      stopped = true;
      if (windows) {
        const stop = spawn(join(env.SystemRoot || env.SYSTEMROOT || 'C:/Windows', 'System32', 'taskkill.exe'),
          ['/pid', String(job.pid), '/t', '/f'], { windowsHide: true, stdio: 'ignore' });
        stop.once('error', () => job.kill());
        stop.once('close', code => { if (code !== 0) job.kill(); });
      } else {
        try { process.kill(-job.pid, 'SIGKILL'); } catch { /* Child exited. */ }
      }
    };
    signal.addEventListener('abort', terminate, { once: true });
    job.stdout.setEncoding('utf8').on('data', chunk => {
      if (stdout.length + chunk.length > 256_000) terminate();
      else stdout += chunk;
    });
    job.stderr.setEncoding('utf8').on('data', chunk => { stderr = (stderr + chunk).slice(-16_000); });
    job.stdin.on('error', () => {});
    job.once('error', reject);
    job.once('close', code => {
      signal.removeEventListener('abort', terminate);
      if (code === 0 && !stopped && !signal.aborted) resolve({ stdout, stderr });
      else reject(new Error(/rate limit|usage limit|quota/i.test(stderr + stdout) ? 'quota' : 'provider'));
    });
    job.stdin.end(input);
  });
}

async function codex(turn, env, signal, { images, locateCodex = codexExecutable, runChild = child } = {}) {
  const deadline = AbortSignal.any([signal, AbortSignal.timeout(65_000)]);
  const binary = await locateCodex(env);
  const directory = await mkdtemp(join(tmpdir(), 'bagged-editor-'));
  const childEnv = Object.fromEntries(Object.entries(env).filter(([key]) => allowedEnv.has(key.toUpperCase())));
  try {
    const auth = await runChild(binary, ['login', 'status'], directory, childEnv, '', deadline);
    if (!/logged in using chatgpt/i.test(auth.stdout + auth.stderr)) throw new Error('provider');
    const { instructions, schema, ...input } = turn;
    const schemaPath = join(directory, 'response.json');
    const output = join(directory, 'answer.json');
    const instructionPath = join(directory, 'inference.md');
    await Promise.all([
      writeFile(schemaPath, JSON.stringify(schema)), writeFile(instructionPath, instructions),
    ]);
    const imagePaths = [];
    for (const [index, image] of (images ?? []).entries()) {
      deadline.throwIfAborted();
      const extension = image.mime === 'image/png' ? 'png' : 'jpg';
      const path = join(directory, `evidence-${index + 1}.${extension}`);
      if (path.includes(',')) throw new Error('provider');
      await writeFile(path, image.bytes, { flag: 'wx', mode: 0o600 });
      imagePaths.push(path);
    }
    const config = {
      forced_login_method: 'chatgpt', model_provider: 'bagged_chatgpt',
      'model_providers.bagged_chatgpt.name': 'OpenAI',
      'model_providers.bagged_chatgpt.requires_openai_auth': true,
      'model_providers.bagged_chatgpt.wire_api': 'responses',
      'model_providers.bagged_chatgpt.request_max_retries': 0, 'model_providers.bagged_chatgpt.stream_max_retries': 0,
      approval_policy: 'never', web_search: 'disabled', 'mcp_servers': {},
      'agents.enabled': false, 'features.code_mode.enabled': false, 'features.code_mode_host': false,
      'skills.bundled.enabled': false, 'skills.include_instructions': false,
      'project_doc_max_bytes': 0, 'analytics.enabled': false, 'model_reasoning_effort': 'low',
      model_instructions_file: instructionPath,
    };
    const disabled = ['shell_tool', 'unified_exec', 'apps', 'hooks', 'multi_agent', 'multi_agent_v2',
      'browser_use', 'plugins', 'image_generation', 'skill_search', 'skill_mcp_dependency_install', 'memories', 'goals'];
    const { stdout: events } = await runChild(binary, ['exec', '--ignore-user-config', '--ephemeral', '--skip-git-repo-check',
      '--sandbox', 'read-only', '--color', 'never', '--json', '--output-schema', schemaPath, '--output-last-message', output,
      ...Object.entries(config).flatMap(([key, value]) => ['-c', key + '=' + JSON.stringify(value)]),
      ...disabled.flatMap(feature => ['--disable', feature]),
      ...imagePaths.flatMap(path => ['--image', path]), ...(images ? ['--', '-'] : ['-'])], directory, childEnv,
    'Interpret the JSON data below using the configured instructions. Return only the response JSON.\n' + JSON.stringify(input), deadline);
    let turnStarted = false;
    if (events.split('\n').filter(line => line.trim()).some(line => {
      const event = JSON.parse(line);
      if (event.type === 'turn.started') turnStarted = true;
      // This startup notice confirms the disabled host. In-turn errors and all tool events still fail closed.
      if (!turnStarted && event.item?.type === 'error' &&
          event.item.message?.startsWith('Code Mode is unavailable because code-mode host is disabled. Code mode will fail closed;')) return false;
      return event.item && !['reasoning', 'agent_message'].includes(event.item.type);
    })) throw new Error('interpretation');
    if ((await stat(output)).size > 12_000) throw new Error('interpretation');
    return JSON.parse(await readFile(output, 'utf8'));
  } catch (error) {
    deadline.throwIfAborted();
    throw error;
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

function fixture(turn) {
  if (turn.review) {
    return {
      reply: turn.review.some(entry => entry.startsWith('Finding: ')) ? 'I’d start with the first flagged item, then make sure a visitor can find the menu, hours and location from the homepage.'
        : 'I’d still open the phone preview and see how quickly you can get from the homepage to the menu and opening hours.',
    };
  }
  const request = turn.message.toLowerCase();
  const fields = turn.fields;
  const find = pattern => fields.find(field => pattern.test(field.label))?.id;
  const brief = turn.starter === 'scratch' &&
    turn.message.match(/\b(?:site|website) for (?:my |an? )?((?:[a-z]+\s+){0,4}(?:restaurant|cafe|bakery))\s+(?:(?:called|named)\s+)?["“]?([^"”.!?,;\n]{1,50})/i);
  const name = brief && brief[2].trim();
  if (name && fields.some(field => field.id === 'site.title' && field.current === 'Your business')) {
    const home = fields.some(field => field.id === 'new.home-intro') ? ['home-intro', `${name} · ${brief[1]}`] : ['home', 'Home'];
    const drafts = [home, ['menu', 'Menu'], ['visit', 'Visit'], ['about', 'About']]
      .filter(([key]) => fields.some(field => field.id === 'new.' + key))
      .map(([key, value]) => ({ id: 'new.' + key, value }));
    return { reply: `Let’s give ${name} a place to start. Review the site name and these editable drafts, then we can add your logo and real menu details.`,
      edits: [{ id: 'site.title', value: name }, ...drafts], guides: [] };
  }
  if (request.startsWith('help me with my food menu')) {
    const price = fields.find(field => field.type === 'usd' && /^menu page · /.test(field.label.toLowerCase()));
    const menu = price?.id ?? find(/menu.*(?:heading|page title|menu section)/i);
    if (menu) return { reply: price ? `Here’s ${price.label.split(' · ')[1]} in the editor. Tell me the dish and price you want to add or change.`
      : 'Here’s a menu control you can open in the editor. What dish would you like to start with?', edits: [], guides: [menu] };
    if (fields.some(field => field.id === 'new.menu')) {
      return { reply: 'Let’s start with a Menu page. What dishes and prices should I add once the draft is ready?',
        edits: [{ id: 'new.menu', value: 'Menu' }], guides: [] };
    }
  }
  if (request.startsWith('help me plan a seasonal page')) {
    return { reply: 'What are you planning for? Tell me the occasion or season and I’ll help you pick a starting template.', edits: [], guides: [] };
  }
  const publication = request.match(/^publish the (home|menu|visit|about) page[.!]?$/);
  if (publication) {
    const field = fields.find(({ label, current }) => current === 'draft' && label.toLowerCase() === `${publication[1]} page · publication status`);
    if (field) return { reply: 'Review the status change to make this page visible in your private site preview.',
      edits: [{ id: field.id, value: 'publish' }], guides: [] };
  }
  const homepage = request.match(/^set (.+) as my homepage[.!]?$/);
  const navigation = request.match(/^add (.+) to my header links[.!]?$/);
  if (homepage || navigation) {
    const name = (homepage || navigation)[1];
    const pages = (turn.choices.pages || []).filter(({ label }) =>
      label.toLowerCase() === name || JSON.stringify(label).toLowerCase() === name);
    if (pages.length > 1) {
      return { reply: 'More than one published page has that name. Open the native settings to choose the exact page.', edits: [], guides: [] };
    }
    const [page] = pages;
    const id = homepage ? 'site.homepage' : 'nav.add';
    if (page && fields.some(field => field.id === id)) {
      return { reply: homepage ? 'Review which page opens at your site’s main address.' : 'Review the new link in your storefront header.',
        edits: [{ id, value: page.value }], guides: [] };
    }
    return { reply: 'Publish that page first, then I can use it for your homepage or header links.', edits: [], guides: [] };
  }
  const edits = [];
  for (const [pattern, id, fallback] of [
    [/\b(?:name|rename|call) (?:my |the )?(?:business|site|bakery)(?: to| as)?\s+["“]?([^"”.\n;,]+?)(?=["”.\n;,]|\s+and\s+(?:draft|create|set|change|use)\b|$)/i, 'site.title', null],
    [/\b(?:editorial|market|counter) layout\b/i, 'design.layout', word => word.split(' ')[0].toLowerCase()],
    [/\bfull[- ]screen hero\b/i, 'design.layout', () => 'fullscreen'],
    [/\b(?:ink|olive|tomato)(?: & (?:butter|linen|cream))?(?: palette| colors)\b/i, 'design.palette', word => word.split(' ')[0].toLowerCase()],
    [/\bcountry sourdough\b[^.!?]{0,30}?\$\s*(\d+(?:\.\d{1,2})?)/i, find(/country sourdough.*price/i), null],
    [/\b(?:draft|create) (?:a )?catering page\b/i, 'new.catering', () => 'Catering'],
    [/\b(?:draft|create) (?:a )?christmas (?:menu|page|campaign)\b/i, 'new.christmas', () => 'Christmas menu'],
    [/\b(?:draft|create) (?:a )?summer (?:specials|campaign)\b/i, 'new.summer-specials', () => 'Summer specials'],
  ]) {
    const match = turn.message.match(pattern);
    if (match && id && fields.some(field => field.id === id)) edits.push({ id, value: (fallback ? fallback(match[0]) : match[1]).trim() });
  }
  const guides = request.includes('hours') ? [find(/opening hours/i)].filter(Boolean)
    : request.includes('logo') ? ['site.logo'].filter(id => fields.some(field => field.id === id))
      : request.includes('photo') ? [find(/home.*hero.*photo/i), find(/media library/i)].filter(Boolean)
      : ['site.title'].filter(id => fields.some(field => field.id === id));
  if (/^(?:how|where|show me where)\b/.test(request) || !edits.length) {
    return { reply: 'I can point you to the right spot in WordPress. Pick a control below, or tell me exactly what you’d like to change.', edits: [], guides };
  }
  return { reply: 'I’ve pulled those into a checklist. Take a look, then apply the changes when you’re happy with them.', edits, guides: [] };
}

export function interpret(provider, turn, env, signal) {
  if (provider === 'fixture') return fixture(turn);
  return provider === 'codex' ? codex(turn, env, signal) : openai(turn, env, signal);
}

export function interpretVisual(provider, turn, images, env, signal, dependencies = {}) {
  const options = { ...dependencies, images };
  if (provider === 'codex') return codex(turn, env, signal, options);
  if (provider === 'openai') return openai(turn, env, signal, options);
  throw new Error('provider');
}
