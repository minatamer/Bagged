const origin = 'https://bagged.invalid';
export const sampleUrlPath = '/demo/sample/';
const rootAsset = /^(?:wp-content\/(?:themes\/food-site|plugins\/elementor\/assets|uploads\/(?:elementor\/css|\d{4}\/\d{2}))\/|wp-includes\/(?:js|blocks|css)\/)/;
const extension = /\.(?:css|m?js|jpe?g|webp|png|gif|avif|svg|woff2?|ttf|eot)$/i;

export function migrateSamplePaths(content) {
  // Simply Static also emits path strings with JSON-escaped slashes in inline settings.
  return content.replace(/(^|[\s"'(,=])(\\?\/)bakery(?=\\?\/|[?#\s"')]|$)/gm,
    (_match, boundary, slash) => `${boundary}${sampleUrlPath.slice(0, -1).replaceAll('/', slash)}`);
}

export function assetReferences(content, source) {
  const values = new Set();
  const add = value => {
    if (/^(?:#|data:|blob:)/i.test(value.trim())) return;
    let url;
    try {
      url = new URL(value.replaceAll('&amp;', '&'), origin + sampleUrlPath + source);
    } catch {
      return;
    }
    const path = url.pathname.replace(/^\/(?:(?:demo\/sample|bakery)\/)?/, '');
    if (url.origin === origin && rootAsset.test(path) && extension.test(path)) {
      values.add(path);
    }
  };
  const text = content.replaceAll('\\/', '/');
  for (const [, attribute, , value] of text.matchAll(/\b(srcset|src|href|poster)\s*=\s*(["'])(.*?)\2/gis)) {
    if (attribute.toLowerCase() === 'srcset') {
      for (const variant of value.split(',')) add(variant.trim().split(/\s+/)[0]);
    } else {
      add(value);
    }
  }
  for (const [, value] of text.matchAll(/\burl\(\s*["']?([^"')]+)["']?\s*\)/gi)) {
    add(value.trim());
  }
  // WordPress emits resource URLs in inline module configuration as well as tags.
  for (const [, value] of text.matchAll(/["']((?:\/(?:demo\/sample|bakery))?\/wp-(?:content|includes)\/[a-z0-9_./%@+-]+)(?=["'?])/gi)) {
    add(value);
  }
  if (/\.m?js$/.test(source)) {
    for (const [, value] of text.matchAll(/(?:\bfrom|\bimport\s*\(?)\s*["']([^"']+)["']/g)) add(value);
  }
  return values;
}
