import { parse, parseFragment, serialize } from 'parse5';
import { CaptureError } from './public-capture.mjs';
import { fetchReferenceImportFixture, referenceFixtureStylesheetPath, referenceImportFixtureOrigin } from './reference-import-fixture.mjs';

export const fixturePreviewPath = '/demo/reference-fixture';
const mediaTypes = 'image/jpeg,image/png,image/webp';
const excludedElements = new Set(['form', 'iframe', 'link', 'object', 'script']);

/** Render only the rights-cleared fixture. There is no external transport behind this viewer. */
export async function renderReferenceFixturePreview(path) {
  const url = new URL(referenceImportFixtureOrigin + path);
  const { bytes } = await fetchReferenceImportFixture(url.href, { accept: 'text/html' });
  const document = parse(bytes.toString('utf8'));
  const html = document.childNodes.find(node => node.tagName === 'html');
  const head = html.childNodes.find(node => node.tagName === 'head');
  const linked = head.childNodes.some(node => node.tagName === 'link' && node.attrs.some(attr =>
    attr.name === 'href' && attr.value === referenceFixtureStylesheetPath));
  const style = linked ? (await fetchReferenceImportFixture(referenceFixtureStylesheetPath, {
    base: url.origin, accept: 'text/css',
  })).bytes.toString('utf8') : '';
  const extra = parseFragment(`<meta name="viewport" content="width=device-width, initial-scale=1"><style>${style}</style>`);
  head.childNodes.push(...extra.childNodes);
  const pending = [html];
  while (pending.length) {
    const node = pending.pop();
    if (node.tagName === 'a') {
      const link = node.attrs.find(attr => attr.name === 'href');
      const destination = link && URL.parse(link.value, url);
      if (destination?.origin === referenceImportFixtureOrigin) link.value = fixturePreviewPath + destination.pathname + destination.hash;
      else node.attrs = node.attrs.filter(attr => attr.name !== 'href');
    }
    if (node.tagName === 'img') {
      const source = node.attrs.find(attr => attr.name === 'src');
      node.attrs = node.attrs.filter(attr => attr.name !== 'srcset');
      try {
        const address = source && URL.parse(source.value, url);
        if (!address) throw new CaptureError('url');
        const image = await fetchReferenceImportFixture(address.href, { accept: mediaTypes, max: 224_000 });
        source.value = `data:${image.type};base64,${image.bytes.toString('base64')}`;
      } catch (error) {
        if (!(error instanceof CaptureError)) throw error;
        node.attrs = node.attrs.filter(attr => attr.name !== 'src');
        node.attrs.push({ name: 'class', value: 'fixture-missing' });
      }
    }
    if (node.childNodes) {
      node.childNodes = node.childNodes.filter(child => !excludedElements.has(child.tagName));
      pending.push(...node.childNodes);
    }
  }
  return serialize(document);
}
