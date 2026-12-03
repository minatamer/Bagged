import assert from 'node:assert/strict';
import test from 'node:test';
import { assistantRequest, assistantResult, createAssistant } from './assistant.mjs';
import { interpret } from './assistant-provider.mjs';
import { formatStorefrontObservation } from '../playground/launch-check.mjs';
import { isPasswordEditingRequest, starterSuggestions, workspaceAction } from '../playground/assistant.mjs';
import { WorkspaceArchiveLimit, WorkspaceMessage, workspaceErrorMessage } from '../playground/workspace.mjs';
import { saveCopy } from '../playground/storage.mjs';

test('password prompts match the native publication shortcut', () => {
  for (const prompt of ['Password-protect the tasting page', 'Set the password to sample text', 'Remove the password on this Special']) {
    assert(isPasswordEditingRequest(prompt));
  }
  assert(!isPasswordEditingRequest('Set the Special to Private'));
  assert(!isPasswordEditingRequest('Schedule the dinner page for next week'));
});

test('beginner questions open the Bagged customer preview without swallowing edits', () => {
  for (const question of ['How can I see what visitors will see?', 'I want to see my site as a customer.',
    'I’m new to this. I’m in the editor and want to see what customers will see after my price change. Where do I click?']) {
    assert.equal(workspaceAction(question)?.[1], 'preview');
  }
  assert.equal(workspaceAction('Change the title to “See what customers see”.'), undefined);
  assert.equal(workspaceAction('I want to see what customers see and change the site title.'), undefined);
  assert.equal(assistantRequest({ ...request, workspaceView: 'editor' }).workspaceView, 'editor');
  assert.equal(assistantRequest({ ...request, workspaceView: 'unknown' }), null);
});

test('workspace errors show deliberate recovery copy without leaking an unexpected exception', () => {
  const fallback = 'Try the WordPress action again.';
  const recovery = 'WordPress has newer changes. Review them again.';
  assert.equal(workspaceErrorMessage(new WorkspaceMessage(recovery), fallback), recovery);
  assert.equal(workspaceErrorMessage(new Error('Internal database path'), fallback), fallback);
  assert.equal(workspaceErrorMessage(new RangeError('Internal allocation'), fallback), fallback);
  assert.equal(workspaceErrorMessage(new WorkspaceMessage(), fallback), fallback);
  assert.equal(workspaceErrorMessage(null, fallback), fallback);
});

test('only an oversized checkpoint reports the visitor-facing archive limit', async () => {
  const qualityArchive = bytes => saveCopy('a'.repeat(16), bytes, undefined, 'bakery');
  await assert.rejects(qualityArchive({ byteLength: 50 * 1024 * 1024 + 1 }), WorkspaceArchiveLimit);
  await assert.rejects(qualityArchive({ byteLength: 0 }), error => !(error instanceof WorkspaceMessage));
});

const fields = [
  { id: 'design.layout', label: 'Homepage layout', type: 'choice', options: 'layout', current: 'Counter' },
  { id: 'widget.1.aaaaaaa.editor', label: 'Country Sourdough price', type: 'usd', options: null, current: 'US$8.50' },
  { id: 'guide.media', label: 'Media Library', type: 'guide', options: null, current: '' },
];
const choices = { layout: [{ value: 'editorial', label: 'Editorial' }] };
const request = { fields, choices, history: [], message: 'Set Country Sourdough to $9.25 and use the Editorial layout.' };
const reply = { reply: 'Here are the two changes to review.', edits: [
  { id: 'design.layout', value: 'editorial' }, { id: 'widget.1.aaaaaaa.editor', value: '9.25' },
], guides: [] };

test('the proposal contract accepts exact IDs and rejects invented, duplicate or invalid edits', () => {
  const context = assistantRequest(request);
  assert.deepEqual(assistantResult(reply, context), reply);
  assert.equal(assistantResult({ ...reply, edits: [reply.edits[0], reply.edits[0]] }, context), null);
  for (const [id, value] of [
    ['guide.media', 'upload'], ['post.1.status', 'publish'],
    ['design.layout', 'Editorial'], ['widget.1.aaaaaaa.editor', 'EUR 9.25'],
  ]) {
    assert.equal(assistantResult({ ...reply, edits: [{ id, value }] }, context), null);
  }
  assert.equal(assistantResult({ ...reply, guides: ['/wp-admin/users.php'] }, context), null);
  assert.equal(assistantRequest({ ...request, fields: [fields[0], fields[0]] }), null);
  assert.equal(assistantRequest({ ...request, message: 'a'.repeat(1801) }), null);
  assert.equal(assistantResult(reply, assistantRequest({ ...request, review: ['Check the menu link.'] })), null);
});

test('clarifying replies keep exact choices and stay out of edit reviews', () => {
  const context = assistantRequest(request);
  const clarification = { reply: 'Which layout would you prefer?', edits: [], guides: [], replies: [
    { label: 'Editorial', message: 'Use the Editorial layout.' },
    { label: 'Counter', message: 'Keep the Counter layout.' },
    { label: 'editorial', message: 'Use Editorial.' },
  ] };
  assert.deepEqual(assistantResult(clarification, context).replies, clarification.replies.slice(0, 2));
  assert.deepEqual(assistantResult({ ...reply, replies: clarification.replies }, context), reply);
  const malformed = { ...clarification, replies: [{ label: 'Bad\nlabel', message: 'Use Editorial.' }, clarification.replies[0]] };
  assert.equal(assistantResult(malformed, context).replies, undefined);
});

test('Scratch setup offers one Home creator and rejects a duplicate Home review', () => {
  const setupFields = ['home', 'home-intro', 'menu', 'visit', 'about'].map(key => ({
    id: 'new.' + key, label: key, type: 'draft', options: null, current: 'New draft',
  }));
  const input = { starter: 'scratch', fields: setupFields, choices: {}, history: [] };
  const starter = assistantRequest({ ...input, message: 'Draft Home, Menu, Visit and About for my restaurant.' });
  assert(starter.fields.has('new.home-intro'));
  assert(!starter.fields.has('new.home'));
  const named = assistantRequest({ ...input, message: 'Draft Home called Counter Kitchen, Menu, Visit and About.' });
  assert(named.fields.has('new.home'));
  assert(!named.fields.has('new.home-intro'));
  const ungrouped = assistantRequest({ ...input, message: 'Draft my Home page.' });
  const edits = [{ id: 'new.home', value: 'Counter Kitchen' }, { id: 'new.home-intro', value: 'Welcome to Counter Kitchen' }];
  assert.equal(assistantResult({ reply: 'Both Home drafts', edits, guides: [] }, ungrouped), null);
  assert(assistantResult({ reply: 'One Home draft', edits: [edits[1]], guides: [] }, starter));
});

test('the complete choice catalog accepts WordPress parent pages and native Elementor caption choices within its bound', () => {
  const catalog = {
    ...Object.fromEntries(Array.from({ length: 15 }, (_, index) => [`group${index}`, []])),
    ...choices,
    pageparents: [{ value: '0', label: 'No parent' }, { value: '27', label: 'Visit' }],
    imagecaptions: [{ value: 'none', label: 'None' }, { value: 'attachment', label: 'Attachment Caption' },
      { value: 'custom', label: 'Custom Caption' }],
  };
  const parent = { id: 'post.42.parent', label: 'Hours page · Parent page', type: 'choice', options: 'pageparents', current: 'No parent' };
  const caption = { id: 'elementor.42.1ab0001.caption-source', label: 'Hours page · Image Caption source',
    type: 'choice', options: 'imagecaptions', current: 'None' };
  const context = assistantRequest({ ...request, fields: [...fields, parent, caption], choices: catalog });
  assert(context);
  const proposal = { reply: 'Review the new parent.', edits: [{ id: parent.id, value: '27' }], guides: [] };
  assert.deepEqual(assistantResult(proposal, context), proposal);
  assert.equal(assistantResult({ ...proposal, edits: [{ id: parent.id, value: '28' }] }, context), null);
  const captionProposal = { reply: 'Review the image caption.', edits: [{ id: caption.id, value: 'attachment' }], guides: [] };
  assert.deepEqual(assistantResult(captionProposal, context), captionProposal);
  assert.equal(assistantResult({ ...captionProposal, edits: [{ id: caption.id, value: 'Attachment Caption' }] }, context), null);
  assert.equal(assistantRequest({ ...request, choices: { ...catalog, extra: [] } }), null);
});

test('launch review passes the literal page title and keeps long observations parseable', async () => {
  const title = 'Bakery – A fictional bakery business for demo purposes.';
  const observation = formatStorefrontObservation({
    page: 'Home', title, mainHeading: '“Bread worth getting up for.”', visibleLinks: ['Explore the menu'],
  });
  const readObservation = entry => JSON.parse(entry.slice('Observation: '.length));
  assert.equal(readObservation(observation).title, title);
  assert.equal(readObservation(observation).mainHeading, '“Bread worth getting up for.”');
  const escaped = '"\\'.repeat(120);
  const bounded = formatStorefrontObservation({ page: escaped, title: escaped, mainHeading: escaped, visibleLinks: [escaped, escaped, escaped] });
  assert(bounded.length <= 450);
  assert.equal(readObservation(bounded).title, escaped.slice(0, 80));

  const review = ['1 published page inspected.', observation];
  const assistant = createAssistant({ local: true, env: { PAID_DEMO_ENABLED: 'true' }, run: async (_provider, turn) => {
    assert.deepEqual(turn.review, review);
    assert.match(turn.instructions, /quoted field values, including punctuation/);
    assert.deepEqual(turn.schema.required, ['reply']);
    return { reply: 'Check mobile navigation.' };
  } });
  const { token } = assistant.grant().access;
  const result = await assistant.plan({ ...request, token, review });
  assert.equal(result.status, 200);
  assert.deepEqual(result.edits, []);
});

test('launch requests never pass draft fields, media choices or earlier chat to the provider', async () => {
  const review = ['1 published page inspected.', 'Finding: Give the Home link a useful label.'];
  const legacy = {
    message: 'Run a launch check.', review,
    fields: [...fields, { id: 'post.6.body', label: 'Draft', type: 'copy', options: null, current: 'Synthetic private text' }],
    choices: { ...choices, media: [{ value: '9', label: 'Synthetic private image' }] },
    history: [{ role: 'visitor', text: 'Synthetic private chat' }],
  };
  const assistant = createAssistant({ local: false, env: { PAID_DEMO_ENABLED: 'true', OPENAI_API_KEY: 'unit-test' }, run: async (provider, turn) => {
    assert.equal(provider, 'openai');
    assert.deepEqual(Object.keys(turn).sort(), ['instructions', 'message', 'review', 'schema']);
    assert.equal(turn.message, legacy.message);
    assert.deepEqual(turn.review, review);
    return { reply: 'Give the Home link a useful label.' };
  } });
  const { token } = assistant.grant().access;
  assert.equal((await assistant.plan({ ...legacy, token })).status, 200);
  assert.equal((await assistant.plan({ message: legacy.message, review, token })).status, 200);
  assert.equal(assistantResult({ reply: 'Try this link.', edits: [], guides: ['guide.media'] }, assistantRequest(legacy)), null);
  const longSuggestions = assistantResult({ reply: 'Try the navigation on a phone. '.repeat(40) }, assistantRequest(legacy));
  assert(longSuggestions.reply.length <= 900);
  assert.match(longSuggestions.reply, /phone\.$/);
  assert.deepEqual(longSuggestions.edits, []);
  assert.equal(assistantRequest({ ...legacy, review: ['a'.repeat(451)] }), null);
  assert.equal(assistantRequest({ ...legacy, review: undefined }).fields.get('post.6.body').current, 'Synthetic private text');
});

test('the local launch review distinguishes observations from flagged findings', async () => {
  const observation = formatStorefrontObservation({ page: 'Home', title: 'Bakery.', mainHeading: 'Home',
    visibleLinks: [], headerLinks: ['Home', 'Menu', 'Seasonal menu', 'Visit', 'About', 'Visit'] });
  const { contentLinks, headerLinks, headerLinkCount } = JSON.parse(observation.slice('Observation: '.length));
  assert.deepEqual(contentLinks, []);
  assert.deepEqual(headerLinks, ['Home', 'Menu', 'Seasonal menu', 'Visit', 'About']);
  assert.equal(headerLinkCount, 5);
  const review = ['1 published page inspected.', observation];
  const clean = await interpret('fixture', { review });
  const flagged = await interpret('fixture', { review: [...review, 'Finding: Home · Check an internal destination.'] });
  assert.doesNotMatch(clean.reply, /flagged item/);
  assert.match(flagged.reply, /first flagged item/);
  assert.deepEqual(Object.keys(clean), ['reply']);
});

test('the shared mode switches gate paid providers and keep fixtures local', async () => {
  const dispatches = [];
  const run = async (provider, turn) => {
    dispatches.push(provider);
    assert.deepEqual(turn.fields, fields);
    return reply;
  };
  const paid = { PAID_DEMO_ENABLED: 'true', OPENAI_API_KEY: 'test' };
  for (const config of [
    { local: true, env: paid },
    { local: true, env: { ...paid, AI_PROVIDER: 'openai', BAGGED_AI_PROVIDER: 'codex' } },
    { local: true, env: { ...paid, BAGGED_AI_PROVIDER: 'openai' } },
    { local: false, env: paid },
    { local: true, env: { ...paid, FAKE_MODE: 'true', AI_PROVIDER: 'openai' } },
  ]) {
    const assistant = createAssistant({ ...config, run });
    const { token } = assistant.grant().access;
    assert.equal((await assistant.plan({ ...request, token })).status, 200);
  }
  for (const config of [
    { local: true, env: { PAID_DEMO_ENABLED: 'false' } },
    { local: true, env: { AI_PROVIDER: 'openai', OPENAI_API_KEY: 'test' } },
    { local: false, env: {} },
    { local: false, env: { AI_PROVIDER: 'openai', OPENAI_API_KEY: 'test' } },
    { local: false, env: { ...paid, AI_PROVIDER: 'codex' } },
    { local: false, env: { ...paid, AI_PROVIDER: 'fixture' } },
    { local: false, env: { ...paid, FAKE_MODE: 'true' } },
  ]) {
    const assistant = createAssistant({ ...config, run });
    const grant = assistant.grant().access;
    assert.equal(grant.mode, 'unavailable');
    assert.equal(grant.token, undefined);
    assert.equal(grant.captureToken, undefined);
    assert.equal((await assistant.plan(request)).status, 503);
  }
  assert.deepEqual(dispatches, ['codex', 'openai', 'openai', 'openai', 'fixture']);
});

test('verified grants have finite lifetime, allowance, and no duplicate in-flight requests', async () => {
  let now = 0;
  let dispatches = 0;
  let finish;
  const run = async () => {
    if (++dispatches === 1) await new Promise(resolve => { finish = resolve; });
    return reply;
  };
  const assistant = createAssistant({ local: true, env: { PAID_DEMO_ENABLED: 'true' }, now: () => now, run });
  assert.equal((await assistant.plan(request)).status, 403);
  const { token } = assistant.grant().access;
  const turn = { ...request, token };
  const first = assistant.plan(turn);
  assert.equal((await assistant.plan(turn)).error, 'busy');
  finish();
  assert.equal((await first).status, 200);
  for (let turnIndex = 1; turnIndex < 18; turnIndex++) assert.equal((await assistant.plan(turn)).status, 200);
  assert.equal((await assistant.plan(turn)).error, 'limit');
  now += 2 * 60 * 60 * 1000;
  assert.equal((await assistant.plan(turn)).error, 'session');
});

test('hosted admission with paid chat never grants a capture token or runs capture work', async () => {
  const assistant = createAssistant({ local: false, publicSiteImport: true,
    env: { PAID_DEMO_ENABLED: 'true', OPENAI_API_KEY: 'test' } });
  const grant = assistant.grant();
  assert.match(grant.access.token, /^[a-zA-Z0-9_-]{32}$/);
  assert.equal(grant.access.captureToken, undefined);
  assert.deepEqual(assistant.resume(grant.admission), grant.access);
  assert.deepEqual(await assistant.capture(grant.access.token, () => assert.fail('capture ran')),
    { status: 404, error: 'unavailable' });
});

test('local capture has no usage quota and still requires a valid grant and one scan at a time', async () => {
  let time = 0;
  const assistant = createAssistant({ local: true, publicSiteImport: true, env: {}, now: () => time });
  const grant = assistant.grant();
  assert.match(grant.access.captureToken, /^[a-zA-Z0-9_-]{32}$/);
  assert.notEqual(grant.admission, grant.access.captureToken);
  assert.equal(assistant.resume(grant.access.captureToken), null);
  const capture = () => assistant.capture(grant.access.captureToken, () => ({ status: 200 }));
  let finish;
  const active = assistant.capture(grant.access.captureToken, () => new Promise(resolve => { finish = resolve; }));
  assert.deepEqual(await capture(), { status: 429, error: 'busy' });
  finish({ status: 200 });
  assert.equal((await active).status, 200);
  for (let attempt = 0; attempt < 64; attempt++) assert.equal((await capture()).status, 200);
  time = grant.expires - 1;
  assert.deepEqual(assistant.resume(grant.admission), grant.access);
  assert.deepEqual(await capture(), { status: 200 });
  time = grant.expires;
  assert.equal(assistant.resume(grant.admission), null);
  assert.deepEqual(await capture(), { status: 403, error: 'session' });
});

test('private hosted capture retains both workspace and process quotas', async () => {
  const assistant = createAssistant({ local: false, hostedReference: true, env: {} });
  const subject = 'test-owner';
  const capture = token => assistant.capture(token, () => ({ status: 200 }), subject);
  for (let workspace = 0; workspace < 15; workspace++) {
    const { captureToken } = assistant.grant(subject).access;
    for (let attempt = 0; attempt < 4; attempt++) assert.equal((await capture(captureToken)).status, 200);
    assert.deepEqual(await capture(captureToken), { status: 429, error: 'limit' });
  }
  assert.deepEqual(await capture(assistant.grant(subject).access.captureToken), { status: 429, error: 'limit' });
});

test('the demo prompt proposes both native edits as valid values', async () => {
  const fixture = createAssistant({ local: true, env: { AI_PROVIDER: 'fixture' } });
  const { token } = fixture.grant().access;
  const result = await fixture.plan({ ...request, token });
  assert.equal(result.status, 200);
  assert.deepEqual(result.edits, reply.edits);
  const scratch = await fixture.plan({
    ...request, token, message: 'Rename my business to Juniper Kitchen and draft a Catering page.',
    fields: [
      { id: 'site.title', label: 'Site name', type: 'text', options: null, current: 'Your business' },
      { id: 'new.catering', label: 'Create Catering draft', type: 'draft', options: null, current: 'New draft' },
    ],
  });
  assert.deepEqual(scratch.edits, [{ id: 'site.title', value: 'Juniper Kitchen' }, { id: 'new.catering', value: 'Catering' }]);
});

test('a new Scratch brief proposes a personal Home draft without publishing pages', async () => {
  const assistant = createAssistant({ local: true, env: { AI_PROVIDER: 'fixture' } });
  const { token } = assistant.grant().access;
  const field = (id, type, current) => ({ id, type, label: id, options: null, current });
  const proposal = await assistant.plan({
    token, starter: 'scratch', message: 'I’m building a site for my Italian restaurant Pastini.',
    choices: {}, history: [],
    fields: [field('site.title', 'text', 'Your business'), field('new.home-intro', 'text', 'New draft'),
      ...['home', 'menu', 'visit', 'about'].map(key => field('new.' + key, 'draft', 'New draft'))],
  });
  assert.deepEqual(proposal.edits, [
    { id: 'site.title', value: 'Pastini' }, { id: 'new.home-intro', value: 'Pastini · Italian restaurant' },
    { id: 'new.menu', value: 'Menu' }, { id: 'new.visit', value: 'Visit' }, { id: 'new.about', value: 'About' },
  ]);
});

test('Scratch suggestions follow WordPress page, brand and menu prerequisites', () => {
  const scratch = { starter: 'scratch', access: { token: 'fixture' }, content: {} };
  const keys = context => starterSuggestions(context).map(action => action.key);
  assert.deepEqual(keys(scratch), ['draft', 'logo', 'menu']);
  scratch.content = { hasLogo: true, previewPages: [{ id: 21, type: 'food_special', label: 'Special', draft: false }] };
  assert.deepEqual(keys(scratch), ['draft', 'menu', 'design']);
  scratch.content.previewPages.push({ id: 22, type: 'page', label: 'Home', draft: true });
  assert.deepEqual(keys(scratch), ['review', 'publish', 'menu']);
  scratch.content.previewPages[1].draft = false;
  assert.deepEqual(keys(scratch), ['homepage', 'navigation', 'menu']);
  const [homepage, navigation] = starterSuggestions(scratch);
  assert.equal(homepage.prompt, 'Set "Home" as my homepage.');
  assert.equal(navigation.prompt, 'Add "Home" to my header links.');
  const offline = starterSuggestions({ ...scratch, access: null });
  assert.deepEqual(offline.slice(0, 2).map(action => action.shortcut), ['reading', 'navigation']);
  const choices = { ...scratch, content: { previewPages: [
    { id: 23, type: 'page', label: 'Visit' }, { id: 24, type: 'page', label: 'Menu' },
  ] } };
  assert.deepEqual(starterSuggestions(choices).slice(0, 2).map(action => action.shortcut), ['reading', 'navigation']);
  scratch.content.previewPages[1].path = '/';
  scratch.content.hasPrimaryMenu = true;
  assert.deepEqual(keys(scratch), ['menu', 'design']);
  assert.deepEqual(keys({ ...scratch, access: null }), ['design']);
});

test('the onboarding shortcuts review homepage and navigation for a published page with a custom title', async () => {
  const page = { id: 23, type: 'page', label: 'Welcome to Pastini' };
  const scratch = { starter: 'scratch', content: { previewPages: [page] }, access: { token: 'fixture' } };
  const [homepage] = starterSuggestions(scratch);
  scratch.content.previewPages = [{ ...page, label: 'Home', title: page.label, path: '/' }];
  const [navigation] = starterSuggestions(scratch);
  const choices = { pages: [{ label: 'Welcome to Pastini', value: '23' }] };
  for (const [index, id] of ['site.homepage', 'nav.add'].entries()) {
    const fields = [{ id }];
    const message = [homepage, navigation][index].prompt;
    const result = await interpret('fixture', { message, choices, fields, starter: 'scratch' });
    assert.deepEqual(result.edits, [{ id, value: '23' }]);
  }
});

test('Responses uses a closed schema and handles incomplete responses without returning an edit', async t => {
  const schema = { type: 'object', additionalProperties: false };
  const turn = { instructions: 'Test only', schema, ...request };
  const transport = t.mock.method(globalThis, 'fetch', async (url, config) => {
    assert.equal(url, 'https://api.openai.com/v1/responses');
    const body = JSON.parse(config.body);
    assert.equal(body.store, false);
    assert.deepEqual(body.text.format.schema, schema);
    assert.equal(body.text.format.strict, true);
    assert.equal(body.text.format.name, 'bagged_edits');
    assert.equal(body.tools, undefined);
    return Response.json({
      status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(reply) }] }],
    });
  });
  assert.deepEqual(await interpret('openai', turn, { OPENAI_API_KEY: 'unit-test' }, new AbortController().signal), reply);
  transport.mock.mockImplementation(async (_url, config) => {
    const body = JSON.parse(config.body);
    assert.equal(body.text.format.name, 'bagged_launch_review');
    return Response.json({ status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: '{"reply":"Check phone navigation."}' }] }] });
  });
  assert.deepEqual(await interpret('openai', { ...turn, review: [] }, { OPENAI_API_KEY: 'unit-test' }, new AbortController().signal), { reply: 'Check phone navigation.' });
  transport.mock.mockImplementation(async () => Response.json({ status: 'incomplete', output: [] }));
  await assert.rejects(interpret('openai', turn, { OPENAI_API_KEY: 'unit-test' }, new AbortController().signal), /interpretation/);
});
