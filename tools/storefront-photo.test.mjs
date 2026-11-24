import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const script = await readFile(new URL('../wp-content/themes/food-site/assets/motion.js', import.meta.url), 'utf8');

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
