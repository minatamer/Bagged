import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setImmediate } from 'node:timers/promises';
import test from 'node:test';
import { createReferenceImport } from '../playground/reference-import.mjs';

class Node extends EventTarget {
  constructor(tag) {
    super();
    this.tag = tag;
  }

  dataset = {};
  children = [];
  attributes = new Map();
  open = false;

  setAttribute(name, value) { this.attributes.set(name, value); }
  hasAttribute(name) { return this.attributes.has(name); }
  removeAttribute(name) { this.attributes.delete(name); }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  focus() { this.focused = true; }
  reset() {}
  showModal() { this.open = true; }
  close() {
    this.open = false;
    queueMicrotask(() => this.dispatchEvent(new Event('close')));
  }

  querySelector() { return this.summary ??= new Node('summary'); }

  querySelectorAll(tag) {
    return this.children.flatMap(child => [
      ...(child.tag === tag ? [child] : []),
      ...child.querySelectorAll(tag),
    ]);
  }
}

const textOf = node => [node.textContent, ...node.children.flatMap(textOf)].filter(Boolean);

const address = 'https://lantern.example/story?private-query=removed';
const copy = { launch: { starter: 'bakery' } };
const review = { pages: [{ id: 'home', sections: [] }], purpose: 'migration',
  routes: [{ id: 'home', title: 'Home', url: 'https://lantern.example/' }] };
const jsonReview = () => Response.json({ review });

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

function mount(t, overrides) {
  const { fetch = jsonReview, purpose = 'migration', ...actions } = overrides;
  const nodes = new Map();
  const get = id => {
    if (!nodes.has(id)) nodes.set(id, new Node());
    return nodes.get(id);
  };
  const oldDocument = globalThis.document;
  const oldForm = globalThis.FormData;
  globalThis.document = { getElementById: get, createElement: tag => new Node(tag) };
  globalThis.FormData = class {
    get(field) { return field === 'url' ? address : purpose; }
  };
  t.after(() => {
    globalThis.document = oldDocument;
    globalThis.FormData = oldForm;
  });
  t.mock.method(globalThis, 'fetch', fetch);
  const flow = createReferenceImport({ access: () => 'fixture', begin: () => copy, ...actions });
  flow.open();
  const panel = get('migration-panel');
  const screen = () => panel.dataset.screen;
  const click = id => get(id).dispatchEvent(new Event('click'));
  const submit = () => get('reference-source').dispatchEvent(new Event('submit', { cancelable: true }));
  const escape = () => panel.dispatchEvent(new Event('cancel', { cancelable: true }));
  return { get, flow, panel, screen, click, submit, escape };
}

test('a failed crawl-rule check returns to the URL form with a readable error before any build', async t => {
  let scans = 0;
  const { get, screen, submit, click } = mount(t, {
    fetch(_url, { body }) {
      assert.equal(JSON.parse(body).url, address);
      if (++scans === 1) return Response.json({ review: { ...review, pages: [], robotsFailure: 'timeout' } });
      return jsonReview();
    },
    build() { assert.fail('The failed scan cannot build an imported copy'); },
  });
  submit();
  await setImmediate();
  assert.equal(screen(), 'source');
  assert.equal(get('reference-build').hidden, true);
  assert.equal(get('reference-url').focused, true);
  assert.equal(get('reference-error').textContent, 'The site took too long to return its crawl rules. Try again in a moment.');
  assert.equal(get('reference-error').hidden, false);
  click('reference-build');
  submit();
  await setImmediate();
  assert.equal(screen(), 'review');
  assert.equal(get('reference-error').hidden, true);
});

test('inspiration recap describes original drafts and adds newly available routes through continuation', async t => {
  const home = { id: 'home', title: 'Home', sections: [{ type: 'image' }, { type: 'image' }] };
  const catalog = { id: 'catalog', title: 'Catalog', sections: [{ type: 'text' }] };
  const item = { id: 'item', title: 'Item 1', sections: [{ type: 'image' }] };
  const pageRoute = (id, displayTitle, path) => ({ id, title: displayTitle, url: 'https://lantern.example' + path });
  const drafts = {
    purpose: 'inspiration',
    pages: [home, catalog],
    routes: [
      pageRoute('home', 'Lantern & Loaf Café', '/'),
      pageRoute('catalog', 'Winter treats', '/collections/winter'),
      { ...pageRoute('item', 'Cardamom rolls', '/products/rolls'), status: 'skipped', reason: 'page-limit' },
    ],
    navigation: { header: [{ label: 'Catalog', pageId: 'catalog', children: [{ label: 'Item 1', pageId: 'item' }] }] },
    continuation: { handle: 'more' },
  };
  let selected;
  let replacement;
  const { get, screen, submit, click, panel } = mount(t, {
    purpose: 'inspiration',
    fetch(_url, { body }) {
      const request = JSON.parse(body);
      if (request.continuation) {
        assert.equal(request.continuation, 'more');
        const { continuation, ...result } = drafts;
        return Response.json({ review: { ...result, pages: [...drafts.pages, item], routes: [
          ...drafts.routes.slice(0, 2), pageRoute('item', 'Cardamom rolls', '/products/rolls'),
        ] } });
      }
      assert.equal(request.purpose, 'inspiration');
      return Response.json({ review: drafts });
    },
    build(_current, _review, ids) {
      selected = ids;
      return { count: ids.length, media: { attached: 0 }, dispose() {} };
    },
    replace(_current, prepared) { replacement = prepared; },
  });

  submit();
  await setImmediate();
  assert.equal(screen(), 'review');
  assert.equal(get('reference-stages').children[3].textContent, 'Preparing photo slots');
  assert.equal(get('reference-page-count').textContent, '2');
  assert.equal(get('reference-photo-count').textContent, '0');
  assert.equal(get('reference-details').open, false);
  const [catalogLink] = get('reference-navigation-trees').children[1].children;
  assert.equal(catalogLink.textContent, 'Catalog');
  assert.equal(catalogLink.children.length, 0);
  const routes = get('reference-routes');
  assert.equal(routes.querySelectorAll('input').length, 0);
  assert.deepEqual(routes.children.map(textOf), [
    ['Home', '/ · 2 photo slots'],
    ['Catalog', '/collections/winter'],
    ['Cardamom rolls', '/products/rolls · Outside this import · Reached the capture limit'],
  ]);
  click('reference-continue');
  await setImmediate();
  assert.equal(get('reference-page-count').textContent, '3');
  assert.equal(get('reference-continue').hidden, true);
  assert.deepEqual(textOf(routes.children[2]), ['Item 1', '/products/rolls · 1 photo slot']);
  const [remainingGroup] = get('reference-navigation-trees').children[1].children;
  assert.equal(remainingGroup.textContent, 'Catalog');
  assert.equal(remainingGroup.children[0].children[0].textContent, 'Item 1');
  click('reference-build');
  await setImmediate();
  assert.deepEqual(selected, ['home', 'catalog', 'item']);
  assert.equal(replacement.count, 3);
  assert.equal(panel.open, false);
});

test('migration review shows the title that WordPress will save, original link labels and image counts', async t => {
  const { get, submit } = mount(t, {
    fetch: () => Response.json({ review: { ...review, source: address,
      pages: [{ id: 'home', title: 'Draft title', sections: [] }],
      routes: [{ id: 'home', title: 'Source title', url: 'https://lantern.example/' }],
      navigation: { header: [{ label: 'Source menu link', pageId: 'home' }] },
      identity: { logo: { mediaId: 'logo' } },
      assets: [{ id: 'logo', mime: 'image/png', data: 'bG9nbw==' }],
    } }),
  });
  submit();
  await setImmediate();
  assert.deepEqual(textOf(get('reference-routes').children[0]), ['Draft title', '/']);
  assert.deepEqual(textOf(get('reference-navigation-trees')).slice(0, 2), ['Header', 'Source menu link']);
  assert.equal(get('reference-review-source').textContent, 'lantern.example');
  assert.equal(get('reference-page-count').textContent, '1');
  assert.equal(get('reference-photo-count').textContent, '1');
  assert.deepEqual(get('reference-recap-gallery').querySelectorAll('img').map(photo => photo.alt), ['Header logo']);
  assert.equal(get('reference-build-note').hidden, false);
  assert.equal(get('reference-close').textContent, 'Close');
});

test('read-only recap counts only drafts and ready images in the 48-page plan', async t => {
  const pageRoute = (id, title) => ({ id, title, url: 'https://lantern.example/' + id });
  const photo = (id, alt) => ({ id, alt, mime: 'image/png', data: Buffer.from(id).toString('base64'), width: 720, height: 480 });
  const image = mediaId => ({ type: 'image', mediaId });
  const pages = [
    { id: 'home', sections: [image('bread')] },
    { id: 'menu', sections: [{ type: 'products', items: [{ image: image('cake') }] }] },
    ...Array.from({ length: 45 }, (_, index) => ({ id: 'page-' + (index + 3), sections: [] })),
  ];
  const firstReview = { ...review, source: address, pages,
    routes: [{ ...pageRoute('excluded', 'Unavailable'), status: 'failed', reason: 'not-found' },
      ...pages.map(({ id }) => pageRoute(id, id))],
    navigation: { header: [
      { label: 'Home', pageId: 'home' }, { label: 'Menu', pageId: 'menu' },
      { label: 'Story', pageId: 'story' }, { label: 'Overflow', pageId: 'overflow' },
    ] },
    identity: { title: 'Our café', logo: { mediaId: 'logo' } },
    assets: [photo('logo', 'Logo'), photo('bread', 'Bread'), photo('cake', 'Cake'), photo('unused', 'Unreferenced photo')],
    continuation: { handle: 'more' },
  };
  const newPages = [
    { id: 'story', sections: [image('story-photo')] },
    { id: 'overflow', sections: [image('overflow-photo')] },
  ];
  const nextReview = { ...firstReview, continuation: undefined,
    pages: [...pages, ...newPages],
    routes: [...firstReview.routes, ...newPages.map(({ id }) => pageRoute(id, id))],
    assets: [...firstReview.assets, photo('story-photo', 'Story'), photo('overflow-photo', 'Overflow')],
  };
  let built;
  let disposed = 0;
  let replaced = 0;
  const { get, screen, submit, click, panel } = mount(t, {
    fetch: (_url, { body }) => Response.json({ review: JSON.parse(body).continuation ? nextReview : firstReview }),
    build(current, draft, ids) {
      assert.equal(current, copy);
      built = { draft, ids };
      return { dispose() { disposed++; } };
    },
    replace() { replaced++; },
  });
  const routes = get('reference-routes');
  const photos = get('reference-media-list');
  const gallery = get('reference-recap-gallery');
  const details = get('reference-details');
  const names = () => get('reference-navigation-trees').children[1].children.map(link => link.textContent);
  const galleryImages = () => new Set(gallery.querySelectorAll('img').map(node => Buffer.from(node.src.split(',')[1], 'base64').toString()));
  details.open = true;
  submit();
  await setImmediate();
  assert.equal(screen(), 'review');
  assert.equal(details.open, false);
  assert.match(get('reference-review-source').textContent, /lantern\.example|Our café/);
  assert.doesNotMatch(get('reference-review-source').textContent, /private-query/);
  assert.equal(get('reference-page-count').textContent, '47');
  assert.equal(get('reference-photo-count').textContent, '3');
  assert.deepEqual(galleryImages(), new Set(['bread', 'cake']));
  assert.deepEqual(names(), ['Home', 'Menu']);
  assert.equal(routes.querySelectorAll('input').length, 0);
  assert.equal(photos.querySelectorAll('input').length, 0);
  assert.match(textOf(routes.children[0]).join(' '), /Unavailable.*Could not read this page/);
  assert.equal(replaced, 0);
  details.open = true;
  click('reference-continue');
  await setImmediate();
  assert.equal(details.open, true);
  assert.equal(get('reference-page-count').textContent, '48');
  assert.equal(get('reference-photo-count').textContent, '4');
  assert.deepEqual(galleryImages(), new Set(['bread', 'cake', 'story-photo']));
  assert.deepEqual(names(), ['Home', 'Menu', 'Story']);
  assert.equal(routes.querySelectorAll('input').length, 0);
  assert.equal(photos.querySelectorAll('input').length, 0);
  assert.equal(get('reference-build').disabled, false);
  assert.equal(replaced, 0);
  click('reference-build');
  click('reference-build');
  await setImmediate();
  assert.deepEqual(built.ids, [...pages.map(page => page.id), 'story']);
  assert.equal(built.draft.assets.every(asset => typeof asset.data === 'string'), true);
  assert.equal(replaced, 1);
  assert.equal(disposed, 1);
  assert.equal(panel.open, false);
});

test('missing image descriptions can all be reached in short batches', async t => {
  const images = Array.from({ length: 81 }, (_, index) => ({ type: 'image', alt: `Photo ${index + 1}`, width: 720, height: 480 }));
  const { get, submit } = mount(t, {
    fetch: () => Response.json({ review: { ...review, pages: [{ id: 'home', sections: images }] } }),
  });
  submit();
  await setImmediate();
  const list = get('reference-media-list');
  assert.equal(get('reference-photo-count').textContent, '0');
  assert.equal(get('reference-recap-gallery').querySelectorAll('img').length, 0);
  assert.equal(get('reference-details').open, false);
  assert.equal(list.querySelectorAll('input').length, 0);
  assert.equal(list.children.length, 25);
  const showMore = () => list.children.at(-1).children[0];
  assert.equal(showMore().textContent, 'Show 24 more replacements');
  showMore().dispatchEvent(new Event('click'));
  assert.equal(list.children[24].focused, true);
  showMore().dispatchEvent(new Event('click'));
  assert.equal(showMore().textContent, 'Show 9 more replacements');
  showMore().dispatchEvent(new Event('click'));
  assert.equal(list.children.length, 81);
  assert.equal(list.children.at(-1).children[0].textContent, 'Photo 81');
});

test('image replacement summary counts unique sources and explains the observed reasons', async t => {
  const image = mediaId => ({ type: 'image', mediaId, alt: 'Photo', width: 720, height: 480 });
  const { get, submit } = mount(t, {
    fetch: () => Response.json({ review: { ...review, pages: [{ id: 'home', sections: [
      image('a'), image('a'), image('b'), image('c'),
    ] }], assets: [
      { id: 'a', failure: 'oversize' }, { id: 'b', failure: 'oversize' }, { id: 'c', failure: 'deadline' },
    ] } }),
  });
  submit();
  await setImmediate();
  assert.equal(get('reference-selection-limit').textContent, '3 image replacements to review in WordPress.');
  assert.equal(get('reference-media-summary').textContent, '2 too large · 1 timed out');
  assert.equal(get('reference-media-summary').hidden, false);
});

test('a recap with no available drafts keeps the saved copy and disables build', async t => {
  let builds = 0;
  let replacements = 0;
  const { get, screen, submit, click } = mount(t, {
    fetch: () => Response.json({ review: {
      ...review, pages: [], routes: [{ ...review.routes[0], status: 'failed', reason: 'rate-limited' }],
      identity: { title: 'Our café', logo: { mediaId: 'logo' } },
      assets: [{ id: 'logo', mime: 'image/png', data: 'bG9nbw==' }],
    } }),
    build() { builds++; },
    replace() { replacements++; },
  });
  submit();
  await setImmediate();
  assert.equal(screen(), 'review');
  assert.equal(get('reference-page-count').textContent, '0');
  assert.equal(get('reference-photo-count').textContent, '0');
  assert.equal(get('reference-recap-gallery').querySelectorAll('img').length, 0);
  assert.equal(get('reference-build').disabled, true);
  assert.equal(get('reference-build-note').hidden, true);
  click('reference-build');
  await setImmediate();
  assert.equal(builds, 0);
  assert.equal(replacements, 0);
  assert.equal(screen(), 'review');
});

test('preflight shows pending progress and Escape restores the form before the baseline resolves', async t => {
  const suspended = deferred();
  let signal;
  let requests = 0;
  const { get, flow, screen, submit, escape } = mount(t, {
    begin(requestSignal) { signal = requestSignal; return suspended.promise; },
    fetch() { requests++; return jsonReview(); },
  });
  submit();
  assert.equal(screen(), 'progress');
  assert.equal(get('reference-review').hidden, true);
  assert.match(get('reference-progress-detail').textContent, /Checking your saved copy/);
  assert.equal(get('reference-progress-context').textContent, 'https://lantern.example/story · Saved browser copy');
  assert.equal(get('reference-progress').dataset.stage, 'discover');
  assert.equal(get('reference-stage-count').hidden, true);
  assert.equal(get('reference-close').disabled, false);
  assert.equal(get('reference-progress-title').focused, true);

  assert.equal(escape(), false);
  assert.equal(signal.aborted, true);
  assert.equal(screen(), 'source');
  assert.equal(get('reference-progress').hidden, true);
  assert.equal(get('reference-url').focused, true);
  flow.reset();
  flow.open();
  submit();
  suspended.resolve(copy);
  await setImmediate();
  assert.equal(requests, 1);
  assert.equal(screen(), 'review');
  assert.equal(get('reference-progress-context').textContent, 'https://lantern.example/story · Saved Bakery copy');
});

test('the import status markup has a stage count and no progress bars', async () => {
  const document = await readFile(new URL('../playground/index.html', import.meta.url), 'utf8');
  const progress = document.match(/<section id="reference-progress"[\s\S]*?<\/section>/)?.[0];
  assert.ok(progress);
  assert.match(progress, /id="reference-stage-count"/);
  assert.doesNotMatch(progress, /<progress\b|role="progressbar"|reference-(?:progress-meter|stage-meter|stage-track)/i);
});

test('streamed measurements show the current step and only truthful stage counts', async t => {
  let output;
  const body = new ReadableStream({ start(controller) { output = controller; } });
  const { get, screen, submit } = mount(t, {
    fetch: () => new Response(body, { headers: { 'Content-Type': 'application/x-ndjson' } }),
  });
  const send = entry => output.enqueue(new TextEncoder().encode(JSON.stringify(entry) + '\n'));
  const stages = get('reference-stages').children;
  const stageCount = get('reference-stage-count');
  const assertStep = (key, index) => {
    assert.equal(get('reference-progress').dataset.stage, key);
    assert.deepEqual(stages.filter(stage => stage.attributes.get('aria-current') === 'step'), [stages[index]]);
    assert.deepEqual(stages.map(stage => stage.dataset.status), stages.map((_, position) =>
      position < index ? 'complete' : position === index ? 'active' : 'waiting'));
  };
  submit();
  assertStep('discover', 0);
  assert.equal(stageCount.hidden, true);
  send({ type: 'progress', stage: 'discover', completed: 2, total: 4, detail: 'Finding pages.' });
  await setImmediate();
  assertStep('discover', 0);
  assert.equal(stageCount.hidden, true);
  send({ type: 'progress', stage: 'capture', completed: 0, total: 2, detail: 'Capturing the first view.' });
  await setImmediate();
  assertStep('capture', 1);
  assert.equal(stageCount.hidden, false);
  assert.equal(stageCount.textContent, '0 of 2');
  send({ type: 'progress', stage: 'capture', completed: 1, total: 2, detail: 'The desktop view is ready.',
    preview: { mime: 'image/jpeg', data: 'eA==', title: 'Home', viewport: 'desktop', source: 'sanitized-source' } });
  await setImmediate();
  assert.equal(stageCount.textContent, '1 of 2');
  const visual = get('reference-visual-image');
  const caption = get('reference-visual-label');
  assert.equal(visual.hidden, true);
  assert.equal(visual.src, 'data:image/jpeg;base64,eA==');
  visual.naturalWidth = 1366;
  visual.dispatchEvent(new Event('load'));
  assert.equal(visual.hidden, false);
  assert.equal(caption.hidden, false);
  assert.equal(caption.textContent, 'Home · desktop source layout');
  visual.dispatchEvent(new Event('error'));
  assert.equal(visual.hidden, true);
  assert.equal(caption.hidden, true);
  send({ type: 'progress', stage: 'capture', completed: 0, total: 0, detail: 'Checking for another view.' });
  await setImmediate();
  assert.equal(stageCount.hidden, true);
  send({ type: 'progress', stage: 'layout', detail: 'Choosing editable sections.' });
  send({ type: 'progress', stage: 'capture', completed: 2, total: 2, detail: 'A late capture update.' });
  await setImmediate();
  assertStep('layout', 2);
  assert.equal(stageCount.hidden, true);
  assert.equal(get('reference-progress-detail').textContent, 'Choosing editable sections.');
  send({ type: 'result', review });
  output.close();
  await setImmediate();
  assert.equal(screen(), 'review');
});

test('cancelled draft work cannot overwrite a newer review or leave its late client open', async t => {
  const suspended = deferred();
  const storage = deferred();
  let staleSignal;
  let staleReport;
  let attempts = 0;
  const disposed = [];
  const replaced = [];
  const draft = name => ({ name, dispose() { disposed.push(name); } });
  const { get, screen, click, submit, panel } = mount(t, {
    build(_current, _review, _choices, signal, report) {
      attempts++;
      if (attempts > 1) return draft('new');
      staleSignal = signal;
      staleReport = report;
      return suspended.promise;
    },
    replace(_current, prepared) {
      replaced.push(prepared.name);
      return storage.promise;
    },
  });
  submit();
  await setImmediate();
  click('reference-build');
  assert.equal(screen(), 'progress');
  click('reference-close');
  assert.equal(screen(), 'review');
  assert.equal(staleSignal.aborted, true);
  assert.equal(get('reference-routes').querySelectorAll('input').length, 0);
  assert.equal(get('reference-page-count').textContent, '1');
  click('reference-build');
  staleReport({ stage: 'drafts', detail: 'An abandoned draft reported late.' });
  suspended.resolve(draft('stale'));
  await setImmediate();
  assert.equal(screen(), 'progress');
  assert.deepEqual(replaced, ['new']);
  assert.deepEqual(disposed, ['stale']);
  assert.doesNotMatch(get('reference-progress-detail').textContent, /abandoned/);
  storage.resolve();
  await setImmediate();
  assert.deepEqual(disposed, ['stale', 'new']);
  assert.equal(panel.open, false);
});

test('packaging can be cancelled and an interrupted durable write re-enables recovery', async t => {
  const packaging = deferred();
  const storage = deferred();
  let activeSignal;
  let builds = 0;
  let attempts = 0;
  const disposed = [];
  const { get, screen, click, submit, escape, panel } = mount(t, {
    build(_current, _review, _choices, _signal, report) {
      const number = ++builds;
      report({ stage: 'drafts', completed: 1, total: 10, detail: 'Adding image 2 of 10 to WordPress.' });
      return { number, dispose() { disposed.push(number); } };
    },
    replace(_current, prepared, signal, report) {
      activeSignal = signal;
      assert.equal(++attempts, prepared.number);
      if (attempts === 1) return packaging.promise;
      if (attempts === 2) {
        report({ stage: 'save', committing: true, detail: 'Writing the new copy to this browser.' });
        return storage.promise;
      }
    },
  });
  submit();
  await setImmediate();
  click('reference-build');
  assert.equal(get('reference-progress-detail').textContent, 'Adding image 2 of 10 to WordPress.');
  assert.equal(get('reference-stage-count').hidden, true);
  await setImmediate();
  assert.equal(screen(), 'progress');
  assert.equal(get('reference-close').disabled, false);
  assert.equal(escape(), false);
  assert.equal(activeSignal.aborted, true);
  assert.equal(screen(), 'review');
  packaging.reject(new DOMException('Cancelled', 'AbortError'));
  await setImmediate();
  assert.deepEqual(disposed, [1]);
  assert.equal(get('reference-error').hidden, true);

  click('reference-build');
  assert.equal(get('reference-progress-title').textContent, 'Building WordPress drafts');
  await setImmediate();
  assert.equal(screen(), 'progress');
  assert.equal(get('reference-close').disabled, true);
  click('reference-close');
  assert.equal(escape(), false);
  assert.equal(activeSignal.aborted, false);
  storage.reject(new DOMException('Storage full', 'QuotaExceededError'));
  await setImmediate();
  assert.equal(screen(), 'review');
  assert.equal(get('reference-close').disabled, false);
  assert.equal(get('reference-error').hidden, false);
  assert.match(get('reference-error').textContent, /previous copy is still available/);
  assert.deepEqual(disposed, [1, 2]);
  click('reference-build');
  await setImmediate();
  assert.deepEqual(disposed, [1, 2, 3]);
  assert.equal(panel.open, false);
});

test('a failed draft build returns to the recap without trying to replace the saved copy', async t => {
  let replacements = 0;
  const { get, screen, click, submit } = mount(t, {
    build() { throw new Error('The draft runtime stopped.'); },
    replace() { replacements++; },
  });
  submit();
  await setImmediate();
  click('reference-build');
  await setImmediate();
  assert.equal(replacements, 0);
  assert.equal(screen(), 'review');
  assert.equal(get('reference-page-count').textContent, '1');
  assert.match(get('reference-error').textContent, /previous copy is still available/);
});
