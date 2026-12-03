import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const script = await readFile(new URL('../wp-content/themes/food-site/assets/motion.js', import.meta.url), 'utf8');

function importedNavigation({ narrow, capture = false } = {}) {
  let restoredFocus = false;
  const summary = { focus() { restoredFocus = true; } };
  const attributes = new Set();
  const document = Object.assign(new EventTarget(), {
    body: { classList: { contains: () => false } }, activeElement: null,
    querySelector: () => null, querySelectorAll: selector => selector === 'details.site-nav-disclosure' ? [menu] : [],
  });
  const menu = Object.assign(new EventTarget(), { open: true, querySelector: () => summary,
    querySelectorAll: () => [], contains: element => element === summary,
    toggleAttribute: (name, value) => value ? attributes.add(name) : attributes.delete(name),
    classList: { contains: name => name === 'site-nav-disclosure-responsive' } });
  const viewport = Object.assign(new EventTarget(), { matches: narrow });
  vm.runInNewContext(script, { document, window: { baggedPortfolioCapture: capture, matchMedia(media) {
    assert.equal(media, '(max-width: 860px)');
    return viewport;
  } } });
  return { menu, viewport, attributes, didRestoreFocus: () => restoredFocus };
}

test('imported phone navigation is collapsed and Escape closes it without closing desktop navigation', () => {
  const { menu, viewport, attributes, didRestoreFocus } = importedNavigation({ narrow: true });
  assert.equal(menu.open, false);
  assert.equal(attributes.has('data-reference-menu-inline'), false);
  const escape = () => menu.dispatchEvent(Object.assign(new Event('keydown', { cancelable: true }), { key: 'Escape' }));
  menu.open = true;
  escape();
  assert.equal(menu.open, false);
  assert.equal(didRestoreFocus(), true);
  viewport.matches = false;
  viewport.dispatchEvent(new Event('change'));
  escape();
  assert.equal(menu.open, true);
  assert.equal(attributes.has('data-reference-menu-inline'), true);
});

test('PDF capture initializes imported top-level layout at the captured width', () => {
  const desktop = importedNavigation({ narrow: false, capture: true });
  const phone = importedNavigation({ narrow: true, capture: true });
  assert.equal(desktop.menu.open, true);
  assert.equal(desktop.attributes.has('data-reference-menu-inline'), true);
  assert.equal(phone.menu.open, false);
  assert.equal(phone.attributes.has('data-reference-menu-inline'), false);
});

test('the imported submenu fits the viewport and Escape restores its own disclosure focus', () => {
  let focusRestored = false;
  const summary = { focus() { focusRestored = true; } };
  const panel = { getBoundingClientRect: () => ({ left: 820, right: 1090 }) };
  const styles = new Map();
  const group = Object.assign(new EventTarget(), { open: true, matches: () => true,
    style: { removeProperty: name => styles.delete(name), setProperty: (name, value) => styles.set(name, value) },
    querySelector: selector => selector === ':scope > summary' ? summary : panel,
    querySelectorAll: () => [], contains: () => false,
  });
  const document = Object.assign(new EventTarget(), {
    body: { classList: { contains: () => false } }, documentElement: { clientWidth: 1000 }, querySelector: () => null,
    querySelectorAll: selector => selector === '.bagged-reference-submenu' ? [group] : [],
  });
  vm.runInNewContext(script, { document, window: new EventTarget() });

  group.dispatchEvent(new Event('toggle'));
  assert.equal(styles.get('--reference-submenu-shift'), '-102px');
  const escape = Object.assign(new Event('keydown', { cancelable: true }), { key: 'Escape' });
  assert.equal(group.dispatchEvent(escape), false);
  assert.equal(group.open, false);
  assert.equal(focusRestored, true);
  group.open = true;
  document.dispatchEvent(new Event('pointerdown'));
  assert.equal(group.open, false);
});

function photo(decode, source = '/loaf.jpg') {
  const image = new EventTarget();
  Object.assign(image, { complete: false, naturalWidth: 0, alt: 'Sourdough', currentSrc: source,
    closest: () => null, getAttribute: name => name === 'src' ? source : null, removeAttribute() {}, decode });
  const frame = { dataset: {}, querySelector: () => image, children: [], append(element) { this.children.push(element); } };
  const content = { querySelectorAll: () => [frame] };
  const document = {
    body: { classList: { contains: () => false } }, querySelectorAll: () => [],
    querySelector: selector => selector === '#content' ? content : { textContent: '{"country-sourdough":"data:image/jpeg;base64,abcd"}' },
    createElement: () => ({ setAttribute(name, value) { this[name] = value; }, remove() { frame.children.pop(); } }),
  };
  vm.runInNewContext(script, { document, window: {}, URL });
  return { image, frame };
}

test('ready photos recover from a stale error while a true failure remains described', async () => {
  let decoded;
  const delayed = photo(() => new Promise(resolve => { decoded = resolve; }));
  assert.equal(delayed.frame.dataset.bakeryPhoto, 'pending');
  delayed.image.dispatchEvent(new Event('error'));
  assert.equal(delayed.frame.children[0]['aria-label'], 'Photo unavailable. Sourdough');
  Object.assign(delayed.image, { complete: true, naturalWidth: 1200 });
  decoded();
  await Promise.resolve();
  assert.equal(delayed.frame.dataset.bakeryPhoto, undefined);
  assert.equal(delayed.frame.children.length, 0);
  delayed.image.dispatchEvent(new Event('error'));
  assert.equal(delayed.frame.dataset.bakeryPhoto, undefined);

  const broken = photo(() => Promise.reject(new Error('missing image')));
  broken.image.complete = true;
  broken.image.dispatchEvent(new Event('error'));
  await Promise.resolve();
  assert.equal(broken.frame.dataset.bakeryPhoto, 'error');
  assert.equal(broken.frame.children[0].textContent, 'Photo unavailable');
});

test('a failed seeded photo tries its packaged copy once', () => {
  const seeded = photo(undefined, 'https://wpsandbox.example/scope:1/wp-content/uploads/2026/11/country-sourdough-768x960.jpg');
  seeded.image.dispatchEvent(new Event('error'));
  assert.equal(seeded.frame.dataset.bakeryPhoto, 'pending');
  assert.equal(seeded.image.src, 'data:image/jpeg;base64,abcd');
  assert.equal(seeded.frame.children.length, 0);
  seeded.image.dispatchEvent(new Event('error'));
  assert.equal(seeded.frame.dataset.bakeryPhoto, 'error');
});
