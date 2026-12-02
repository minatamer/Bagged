export function isLaunchCheck(text) {
  return /\b(?:launch (?:check|review|audit)|(?:audit|review|check) (?:my|the) (?:website|site|storefront)|(?:what.*improv|what.*needs attention).*(?:website|site|storefront))\b/i.test(text);
}

function localRoute(value, page, home) {
  try {
    const url = new URL(value, new URL(page.replace(/^\//, ''), home));
    if (url.origin !== home.origin || !url.pathname.startsWith(home.pathname)) return null;
    const path = '/' + url.pathname.slice(home.pathname.length);
    return { key: routeKey(path, url.search), path, hash: decodeURIComponent(url.hash.slice(1)), query: url.search };
  } catch {
    return null;
  }
}

function routeKey(path, query = '') {
  return (path.replace(/\/$/, '') || '/') + query;
}

function pageKey(path) {
  const url = new URL(path, 'https://workspace.invalid');
  return routeKey(url.pathname, url.search);
}

export function formatStorefrontObservation({ page, title, mainHeading, visibleLinks, headerLinks = [] }) {
  const excerpt = (value, limit) => (value || '').replace(/[\s\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, limit).toWellFormed() || null;
  const headerLabels = [...new Set(headerLinks.map(label => label.trim()).filter(Boolean))];
  const note = (pageLimit, titleLimit, headingLimit, linkLimit, headerLimit) => `Observation: ${JSON.stringify({
    page: excerpt(page, pageLimit), title: excerpt(title, titleLimit), mainHeading: excerpt(mainHeading, headingLimit),
    contentLinks: visibleLinks.slice(0, linkLimit).map(label => excerpt(label, 42)).filter(Boolean),
    headerLinks: headerLabels.slice(0, headerLimit).map(label => excerpt(label, 42)).filter(Boolean),
    headerLinkCount: headerLabels.length,
  })}`;
  const full = note(64, 100, 90, 3, 8);
  if (full.length <= 450) return full;
  const brief = note(36, 80, 48, 0, 5);
  return brief.length <= 450 ? brief : note(30, 80, 38, 0, 0);
}

const starterPlaceholders = new Set([
  'Introduce your business',
  'Tell visitors what you make, who it’s for and what they can do next.',
  'Use this space to highlight a menu item, introduce a service or tell your story.',
  'Introduce your menu in a sentence. Replace the example items and USD prices below with your own.',
  'Add a short description guests can scan.',
  'Describe your drink or side.',
  'Mention size or serving details.',
  'Give visitors the essentials for planning a trip to your restaurant.',
  'Add your street address and city. Include any landmarks that help guests find your entrance.',
  'List your opening days and hours, including any days when you are closed.',
  'Add the details that help guests prepare, such as parking, step-free access or whether they should book.',
  'Use the button below to send guests to the next relevant page.',
  'Tell visitors who you are, what you make and what made you want to open your doors.',
  'Describe how the business started or introduce the people behind the food.',
  'Share a detail about your ingredients, your approach to service or a tradition your guests should know about.',
  'Introduce your seasonal dishes, desserts and any group options.',
  'Add a featured dish or offer.',
  'Add an option for guests with dietary needs.',
  'Add your holiday hours, seating times and collection deadlines.',
]);

function placeholderCopy(element) {
  const text = element.textContent.replace(/\s+/g, ' ').trim();
  const emptyPhoto = element.classList.contains('bagged-photo-hint') && !element.parentElement?.querySelector('img[src]:not([src=""])');
  return starterPlaceholders.has(text) || emptyPhoto ? text : '';
}

export async function checkStorefront({ pages, origin, request, signal }) {
  const home = new URL(origin);
  const candidates = pages.filter(page => !page.draft && /^\/(?!\/)[^#\\]*$/.test(page.path));
  const known = new Set(candidates.map(page => pageKey(page.path)));
  const selected = candidates.slice(0, 6);
  const findings = [];
  const observations = [];
  const rendered = new Map();
  const renderedRoutes = new Map();
  let scanned = 0;
  const report = (page, label, detail, element, fallback) => {
    if (findings.length >= 16) return;
    const raw = element?.closest('[data-bagged-target]')?.getAttribute('data-bagged-target');
    let target;
    if (raw && raw.length < 400) {
      try {
        const parsed = JSON.parse(raw);
        if (['post', 'navigation', 'identity', 'settings', 'design'].includes(parsed?.kind)) target = parsed;
      } catch { /* The regular page editor is still available. */ }
    }
    const screen = fallback || (Number.isSafeInteger(page.id)
      ? '/wp-admin/post.php?post=' + page.id + '&action=edit' : '/wp-admin/edit.php?post_type=page');
    findings.push({ page: page.label, label, detail, screen, target });
  };

  for (const page of selected) {
    signal.throwIfAborted();
    let response;
    try { response = await request(page.path, signal); } catch { signal.throwIfAborted(); }
    if (response?.httpStatusCode !== 200 || typeof response.text !== 'string' || response.text.length > 900_000) {
      const status = response?.httpStatusCode;
      const reason = status && status !== 200 ? `The preview returned HTTP ${status}.` : status === 200
        ? 'The preview was too large or could not be read.' : 'The preview request did not finish.';
      report(page, 'Page needs a preview check', reason + ' Open the customer preview to check this page.');
      continue;
    }
    // Template contents are never attached, so page scripts, embeds and resource URLs remain inert.
    const template = document.createElement('template');
    template.innerHTML = response.text;
    const root = template.content;
    const main = root.querySelector('main') || root;
    const title = root.querySelector('title')?.textContent.trim() || '';
    const headings = [...main.querySelectorAll('h1,h2,h3,h4,h5,h6')];
    if (!title) report(page, 'Add a page title', 'The page has no document title.');
    if (headings.filter(heading => heading.tagName === 'H1').length !== 1) {
      report(page, 'Review the main heading', 'Use one clear main heading so visitors know what the page is about.', headings[0]);
    }
    const skip = headings.find((heading, index) => index > 0 && Number(heading.tagName[1]) > Number(headings[index - 1].tagName[1]) + 1);
    if (skip) report(page, 'Review heading order', 'The heading levels skip a step.', skip);
    const missingAlt = [...main.querySelectorAll('img')].filter(image =>
      !image.hasAttribute('alt') && image.getAttribute('role') !== 'presentation' && image.getAttribute('aria-hidden') !== 'true');
    if (missingAlt.length) report(page, 'Add image descriptions', `${missingAlt.length} image${missingAlt.length === 1 ? '' : 's'} have no alt attribute. Describe meaningful images in the editor.`, missingAlt[0]);
    const unclear = [...main.querySelectorAll('a[href]')].filter(link => !link.textContent.trim() &&
      !link.getAttribute('aria-label')?.trim() && !link.querySelector('img[alt]:not([alt=""])'));
    if (unclear.length) report(page, 'Label an unlabeled link', 'Give the link a name that describes where it leads.', unclear[0]);
    const mainHeading = headings.find(heading => heading.tagName === 'H1')?.textContent.trim();
    const visibleLinks = [...main.querySelectorAll('a[href]')].slice(0, 3).map(link => link.textContent);
    const headerLinks = [...root.querySelectorAll('header nav a[href]')].map(link => link.textContent);
    observations.push(formatStorefrontObservation({ page: page.label, title, mainHeading, visibleLinks, headerLinks }));
    const sample = [...main.querySelectorAll('h1, p, li')].find(placeholderCopy);
    if (sample) report(page, 'Replace starter instructions', `Replace “${placeholderCopy(sample)}” and check this page for other starter copy.`, sample);
    const text = [...main.querySelectorAll('address, h1, h2, h3, p, li')].filter(element => !placeholderCopy(element))
      .map(element => element.textContent.trim()).join(' ').slice(0, 18_000);
    rendered.set(page, { root, text });
    const key = pageKey(page.path);
    if (!renderedRoutes.has(key)) renderedRoutes.set(key, root);
    scanned++;
  }
  const mainPage = rendered.get(selected[0]);
  if (mainPage && !mainPage.root.querySelector('header nav a[href]')) {
    report(selected[0], 'Set up primary navigation', 'The header has no menu links.', null, '/wp-admin/nav-menus.php');
  }
  for (const [page, { root }] of rendered) {
    const unseen = new Set();
    for (const link of [...root.querySelectorAll('header a[href], main a[href]')].slice(0, 140)) {
      const route = localRoute(link.getAttribute('href'), page.path, home);
      if (!route || (route.query && !known.has(route.key)) || /\.[a-z0-9]{2,5}\/?$/i.test(route.path) ||
          /\/wp-(?:admin|content|includes)(?:\/|$)/.test(route.path)) continue;
      const destination = renderedRoutes.get(route.key);
      const missing = !known.has(route.key) || (route.hash && destination && !destination.getElementById(route.hash));
      if (!missing || unseen.has(route.key + route.hash)) continue;
      unseen.add(route.key + route.hash);
      const label = (link.textContent.trim() || link.getAttribute('aria-label') || 'Unlabeled link').slice(0, 90);
      report(page, 'Check an internal destination', `“${label}” points to a page or section the scan could not confirm.`, link);
      if (unseen.size >= 2) break;
    }
  }
  if (selected.length) {
    const text = [...rendered.values()].map(entry => entry.text).join(' ');
    const labels = candidates.map(page => page.label).join(' ');
    if (!/\bmenu\b/i.test(labels)) report(selected[0], 'Make your menu easy to find', 'The published page list has no clearly named Menu page.');
    if (!/\b(opening hours|business hours|hours|[0-9]\s*(?:am|pm))\b/i.test(text)) {
      report(selected[0], 'Make opening hours visible', 'Opening hours were not found on the pages checked.');
    }
    if (!/\b(visit|contact|location|book|reservations?)\b/i.test(labels + ' ' + text)) {
      report(selected[0], 'Add an easy way to visit or get in touch', 'No contact, visit, location or booking information stood out on the pages checked.');
    }
  }
  return { scanned, available: candidates.length, findings, observations };
}
