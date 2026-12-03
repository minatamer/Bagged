import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

export const turnstileAction = 'editor_start';

const loopback = ['localhost', '127.0.0.1'];
const standardNames = {
  FRONTEND_ORIGIN: 'BAGGED_GUIDE_ORIGIN',
  TURNSTILE_SITE_KEY: 'BAGGED_TURNSTILE_SITE_KEY',
  TURNSTILE_SECRET_KEY: 'BAGGED_TURNSTILE_SECRET',
  AI_PROVIDER: 'BAGGED_AI_PROVIDER',
};
const verificationNames = ['TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY'];
const reportedNames = [...Object.keys(standardNames), 'PORT', 'FAKE_MODE', 'PAID_DEMO_ENABLED', 'OPENAI_API_KEY'];

function readLocalFile(name) {
  try {
    return parseEnv(readFileSync(new URL('../' + name, import.meta.url), 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return {};
    throw new Error(`Unable to load ${name}.`);
  }
}

export function runtimeConfig({ environment = process.env, args = process.argv, read = readLocalFile } = {}) {
  const local = args.includes('--local') && !environment.K_SERVICE;
  const container = Boolean(environment.K_SERVICE || environment.BAGGED_CONTAINER === '1');
  const files = local && !container ? { '.env': read('.env'), '.env.local': read('.env.local') } : {};
  const processValues = { ...environment };
  for (const name of [...reportedNames, ...Object.values(standardNames)]) {
    if (Object.hasOwn(environment, name)) processValues[name] = environment[name];
  }
  const sources = { ...files, process: processValues };
  const env = { ...files['.env'], ...files['.env.local'], ...processValues };
  const value = name => env[name] ?? env[standardNames[name]];
  const port = Number(env.PORT || 46235);
  const configured = value('FRONTEND_ORIGIN') || (local ? `http://127.0.0.1:${port}` : '');
  const parsedOrigin = URL.parse(configured);
  const fake = env.FAKE_MODE === 'true';
  const paid = env.PAID_DEMO_ENABLED === 'true';
  const fixture = local && (args.includes('--turnstile-fixture') || fake);
  const fatal = [];
  const warnings = [];
  const issues = [];

  if (!Number.isInteger(port) || port < 1 || port > 65535) fatal.push('invalid PORT');
  if (configured && (!parsedOrigin || parsedOrigin.origin !== configured ||
      (local ? parsedOrigin.protocol !== 'http:' || !loopback.includes(parsedOrigin.hostname) ||
        Number(parsedOrigin.port || 80) !== port : parsedOrigin.protocol !== 'https:'))) {
    fatal.push('FRONTEND_ORIGIN must be the exact local HTTP listener or a bare hosted HTTPS origin');
  }
  for (const name of ['FAKE_MODE', 'PAID_DEMO_ENABLED']) {
    if (env[name] !== undefined && !['true', 'false'].includes(env[name])) fatal.push(`invalid ${name}`);
  }
  if (fake && paid) fatal.push('FAKE_MODE and PAID_DEMO_ENABLED cannot both be true');
  if (!local && fake) fatal.push('hosted mode cannot use FAKE_MODE');

  const keySources = {};
  for (const name of reportedNames) {
    const legacy = standardNames[name];
    const selected = env[name] !== undefined || !legacy ? name : legacy;
    const claims = Object.entries(sources).filter(([, values]) => Object.hasOwn(values, selected));
    if (verificationNames.includes(name)) keySources[name] = claims.at(-1)?.[0] ?? null;
    if (legacy && env[name] !== undefined && env[legacy] !== undefined) warnings.push(`${name} overrides ${legacy}`);
    if (claims.length > 1) warnings.push(`${selected} is set in multiple sources (using ${claims.at(-1)[0]})`);
    if ((verificationNames.includes(name) || name === 'OPENAI_API_KEY') &&
        [name, legacy].some(key => key && Object.hasOwn(files['.env'] ?? {}, key))) {
      warnings.push(`move ${name} from .env to .env.local`);
    }
  }

  const sitekey = value('TURNSTILE_SITE_KEY') || '';
  const secret = value('TURNSTILE_SECRET_KEY')?.trim() || '';
  if (!fixture) {
    if (!parsedOrigin) issues.push('missing FRONTEND_ORIGIN');
    for (const [name, key, limit] of [[verificationNames[0], sitekey, 120], [verificationNames[1], secret, 512]]) {
      if (!key) issues.push(`missing ${name}`);
      else if (/^[123]x0{18,}[A-Z]{2}$/.test(key)) issues.push(`test credential in live ${name}`);
      else if (key.length > limit || !/^[A-Za-z0-9_-]+$/.test(key)) issues.push(`invalid ${name}`);
    }
  }
  const provider = value('AI_PROVIDER') || (local && !container ? 'codex' : 'openai');
  let assistant = 'paid AI off';
  if (local && !container && (fake || provider === 'fixture')) assistant = 'local fixture';
  else if (paid && provider === 'openai') {
    assistant = env.OPENAI_API_KEY?.trim() ? 'OpenAI configured' : 'OpenAI configuration incomplete';
    if (assistant === 'OpenAI configuration incomplete') warnings.push('missing OPENAI_API_KEY for paid OpenAI');
  } else if (paid && local && !container && provider === 'codex') assistant = 'Codex selected, CLI sign-in unverified';
  else if (paid) {
    assistant = 'unsupported provider';
    warnings.push('AI_PROVIDER is unsupported in this profile');
  }

  const alternateHost = local && parsedOrigin && !fatal.length
    ? loopback.find(host => host !== parsedOrigin.hostname) + (parsedOrigin.port ? `:${parsedOrigin.port}` : '') : null;
  const publicSiteImport = local && !container && !fatal.length;
  const legacySiteCapture = publicSiteImport && args.includes('--public-site-import-research');
  const referenceFixtureCopy = publicSiteImport && fixture && args.includes('--reference-import-disposable-copy');
  return { env, local, container, publicSiteImport, legacySiteCapture, referenceFixtureCopy, port, parsedOrigin, sitekey, secret,
    fixture, alternateHost,
    summary: {
      mode: fixture ? 'local fixture' : local ? 'local live' : 'hosted',
      demoUrl: parsedOrigin && !fatal.length ? parsedOrigin.origin + '/demo/' : null,
      expectedHostname: parsedOrigin && !fatal.length ? parsedOrigin.hostname : null,
      expectedAction: turnstileAction,
      turnstile: fatal.length || issues.length ? 'configuration incomplete' : fixture
        ? 'fixture' : 'configured, live proof pending',
      keySources, assistant,
      problems: [...fatal, ...issues], warnings,
    }, fatal,
  };
}
