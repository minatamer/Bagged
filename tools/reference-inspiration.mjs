const maxSections = 64;
const maxCatalogCards = 16;
const skippedTags = new Set(['script', 'style', 'template', 'noscript', 'svg', 'iframe', 'object', 'form', 'input',
  'button', 'video', 'audio', 'source', 'nav']);
const heading = /^h[1-6]$/;
const prose = /^(?:p|address|blockquote|dd|li)$/;
const imageReason = 'Add a photo owned by your business.';
const roleCopy = new Map([
  ['home', ['Home', 'Introduce your business and give guests a reason to visit.', 'What guests can expect', 'Go to Home']],
  ['story', ['Our story', 'Tell guests how your business started and what matters to you.', 'A part of our story', 'Read our story']],
  ['menu', ['Menu', 'Introduce your menu and describe what guests can order.', 'Menu section', 'See the menu']],
  ['visit', ['Visit', 'Add your location, opening hours and helpful details about visiting.', 'Plan your visit', 'Plan your visit']],
  ['contact', ['Contact', 'Add the ways you would like guests to contact you.', 'Contact details', 'Get in touch']],
  ['delivery', ['Delivery', 'Explain delivery options and where guests can order.', 'Delivery details', 'See delivery options']],
  ['careers', ['Careers', 'Introduce your team and share how people can apply.', 'Working with us', 'See careers']],
  ['policies', ['Policies', 'Add the policies guests need to know about your business.', 'Policy details', 'Read our policies']],
  ['help', ['Help', 'Answer common questions about visiting, ordering or getting in touch.', 'Common question', 'Get help']],
  ['catalog', ['Catalog', 'Introduce the items your business offers.', 'Explore the catalog', 'Browse the catalog']],
  ['collection', ['Collection', 'Explain what this collection has in common.', 'Collection highlights', 'Browse the collection']],
  ['product', ['Item', 'Describe this item in your own words.', 'Item details', 'View this item']],
  ['blog', ['Updates', 'Introduce the stories or updates you plan to share.', 'Latest updates', 'Read our updates']],
  ['article', ['Article', 'Introduce this story in your own words.', 'Story section', 'Read the article']],
  ['page', ['Page', 'Introduce the purpose of this page.', 'More details', 'Learn more']],
]);

const attr = (node, name) => node.attrs?.find(entry => entry.name === name)?.value ?? '';
const hidden = node => node.attrs?.some(entry => entry.name === 'hidden' ||
  entry.name === 'aria-hidden' && entry.value === 'true');
const visitLabel = /^(?:visit|opening hours|our locations|locations|find us)$/i;

function* nodes(root, omit = new Set()) {
  const pending = root ? [root] : [];
  const insideMain = root?.tagName === 'main' || root && attr(root, 'role') === 'main';
  for (let count = 0; pending.length && count < 18_000; count++) {
    const node = pending.pop();
    if (hidden(node)) continue;
    yield node;
    if (omit.has(node) || node !== root && (skippedTags.has(node.tagName) ||
        !insideMain && ['header', 'footer'].includes(node.tagName))) continue;
    const children = node.childNodes ?? [];
    for (let index = children.length - 1; index >= 0; index--) pending.push(children[index]);
  }
}

function pageRole(route, visits) {
  if (roleCopy.has(route.kind) && !['page', 'blog'].includes(route.kind)) return route.kind;
  const path = URL.parse(route.finalUrl || route.url)?.pathname.toLowerCase() ?? '';
  const name = path.split('/').filter(Boolean).at(-1) ?? '';
  if (visits.has(route.id) || visitLabel.test(route.title?.trim() ?? '')) return 'visit';
  if (/(?:^|[-_])(?:about|story|history)(?:[-_]|$)/.test(name)) return 'story';
  if (/(?:^|[-_])menus?(?:[-_]|$)/.test(name)) return 'menu';
  if (/(?:^|[-_])(?:visit|hours|locations?|find-us)(?:[-_]|$)/.test(name)) return 'visit';
  if (/(?:^|[-_])contact(?:[-_]|$)/.test(name)) return 'contact';
  if (/(?:^|[-_])(?:delivery|shipping|order)(?:[-_]|$)/.test(name)) return 'delivery';
  if (/(?:^|[-_])(?:career[s]?|jobs|join-us)(?:[-_]|$)/.test(name)) return 'careers';
  if (/(?:^|[-_])(?:policy|policies|exchange[s]?|privacy|returns|terms)(?:[-_]|$)/.test(name)) return 'policies';
  if (/(?:^|[-_])(?:help|faq[s]?)(?:[-_]|$)/.test(name)) return 'help';
  if (/(?:^|[-_])(?:shop|catalog|collections)(?:[-_]|$)/.test(name)) return 'catalog';
  return route.kind === 'blog' ? 'blog' : 'page';
}

function namePages(fetched, previousTitles, visits) {
  const counts = new Map();
  const reserved = new Set(fetched.map(route => previousTitles.get(route.id)).filter(Boolean));
  return new Map(fetched.map(route => {
    const role = pageRole(route, visits);
    const [name, lead, subheading, action] = roleCopy.get(role);
    const numbered = ['collection', 'product', 'article', 'page'].includes(role);
    let title = previousTitles.get(route.id);
    if (!title) {
      let number = counts.get(role) ?? 0;
      do {
        number++;
        title = number > 1 || numbered ? `${name} ${number}` : name;
      } while (reserved.has(title));
      counts.set(role, number);
      reserved.add(title);
    }
    return [route.id, { id: route.id, role, title, lead, subheading,
      action: title !== name ? `View ${title.toLowerCase()}` : action }];
  }));
}

function dimension(value, fallback) {
  return /^[0-9]{1,5}$/.test(value) && Number(value) > 0 ? Math.min(Number(value), 2400) : fallback;
}

function photo(node, alt, fallback = [1200, 800]) {
  return { type: 'image', alt, width: dimension(attr(node, 'width'), fallback[0]),
    height: dimension(attr(node, 'height'), fallback[1]), reason: imageReason };
}

const bodyCopy = {
  menu: 'Describe the dishes or drinks in this section.',
  visit: 'Add directions, opening hours or another detail guests need when planning their visit.',
  contact: 'Add the relevant contact details or next step.',
  article: 'Continue the story with your own details.',
  product: 'Add details that help guests understand this item.',
  default: 'Add the information you want guests to know about this section.',
};

function catalogNode(node, role) {
  if (/(?:^|\s)(?:product-grid|collection-grid|grid--products|product-list)(?:\s|$)/.test(attr(node, 'class')) ||
      attr(node, 'data-layout') === 'catalog') return true;
  return role === 'collection' && ['ul', 'ol'].includes(node.tagName);
}

function catalogRows(node, route, lookup, linkTarget, groupId) {
  const cards = new Map();
  const base = URL.parse(route.finalUrl || route.url);
  for (const item of nodes(node)) {
    if (item.tagName !== 'a') continue;
    const url = URL.parse(attr(item, 'href'), base ?? undefined);
    const productPath = /\/products?\/[^/]+/i.exec(url?.pathname ?? '')?.[0];
    if (!productPath || url.origin !== base?.origin) continue;
    const page = lookup.get(linkTarget(item, route));
    if (page && page.role !== 'product') continue;
    const key = page?.id ?? productPath;
    if (cards.has(key)) continue;
    let card = item;
    for (let level = 0; level < 3 && card.parentNode && card.parentNode !== node; level++) {
      if (['li', 'article'].includes(card.tagName)) break;
      card = card.parentNode;
    }
    const image = [...nodes(card)].find(element => element.tagName === 'img');
    cards.set(key, { page, image });
    if (cards.size > maxCatalogCards) break;
  }
  const selected = [...cards.values()].slice(0, maxCatalogCards);
  const sections = selected.flatMap(({ page, image }, index) => {
    const layout = { pattern: 'grid', groupId: `${groupId}-${Math.floor(index / 4)}`, cardId: `${groupId}-${index}` };
    return [
      { type: 'heading', text: page?.title ?? 'Item to add', level: 3 },
      photo(image ?? {}, 'Item photo', [800, 800]),
      page ? { type: 'link', text: page.action, pageId: page.id }
        : { type: 'text', text: 'Add your own description and item details.' },
    ].map(section => ({ ...section, sourceLayout: layout }));
  });
  return { sections, unlinked: selected.some(card => !card.page), limited: cards.size > maxCatalogCards };
}

function draftPage(route, page, main, structure, linkTarget, lookup, applyLayout, choices, issues) {
  const sections = [];
  const catalogNodes = new Set();
  const seenLinks = new Set();
  let headings = 0;
  let pictures = 0;
  let missingLinks = 0;
  let forms = 0;
  const push = (node, section) => sections.push({ ...section,
    sectionId: structure?.sectionIds.get(node), sourceLayout: structure?.hints.get(node) });

  for (const node of nodes(main, catalogNodes)) {
    if (sections.length >= maxSections) {
      issues.push({ pageId: route.id, reason: 'This layout reached its editable section limit. Review the remaining source structure.' });
      break;
    }
    const tag = node.tagName;
    if (catalogNode(node, page.role)) {
      const catalog = catalogRows(node, route, lookup, linkTarget, `${page.id}-catalog-${catalogNodes.size}`);
      if (catalog.sections.length && sections.length + catalog.sections.length <= maxSections) {
        catalogNodes.add(node);
        sections.push(...catalog.sections);
        if (catalog.unlinked) issues.push({ pageId: route.id, reason: 'Add your own details for catalog items that could not be linked.' });
        if (catalog.limited) issues.push({ pageId: route.id, reason: 'Add any additional catalog cards you want in WordPress.' });
        continue;
      }
    }
    if (tag === 'form') forms++;
    else if (heading.test(tag)) {
      const index = headings++;
      push(node, { type: 'heading', level: index ? Math.max(2, Number(tag[1])) : 1,
        text: index ? `${page.subheading}${index > 1 ? ` ${index}` : ''}` : page.title });
    } else if (prose.test(tag) && (tag !== 'li' || !node.childNodes?.some(child => child.tagName))) {
      const previous = sections.at(-1);
      if (previous?.type !== 'text') {
        push(node, { type: 'text', text: headings <= 1 ? page.lead : bodyCopy[page.role] ?? bodyCopy.default });
      }
    } else if (tag === 'img') {
      if (attr(node, 'role') === 'presentation' || attr(node, 'role') === 'none') continue;
      const alt = page.role === 'product' ? 'Item photo' : pictures ? 'Supporting photo' : 'Opening photo';
      pictures++;
      push(node, photo(node, alt, page.role === 'product' ? [800, 800] : undefined));
    } else if (tag === 'a') {
      const destination = lookup.get(linkTarget(node, route));
      if (destination && destination.id !== page.id && !seenLinks.has(destination.id)) {
        seenLinks.add(destination.id);
        push(node, { type: 'link', text: destination.action, pageId: destination.id });
      } else if (!destination && attr(node, 'href') && !attr(node, 'href').startsWith('#')) missingLinks++;
    }
  }
  if (!headings) sections.unshift({ type: 'heading', text: page.title, level: 1 });
  if (sections.length === 1) sections.push({ type: 'text', text: page.lead });
  if (page.role === 'product' && !pictures && sections.length < maxSections) {
    sections.push(photo({}, 'Item photo', [800, 800]));
  }
  if (missingLinks) issues.push({ pageId: route.id, reason: 'Some source links need a destination you provide.' });
  if (forms) issues.push({ pageId: route.id, reason: 'Add your own form if this page needs one.' });
  return { id: page.id, title: page.title, sections: applyLayout(sections, choices) };
}

function draftNavigation(navigation, lookup, aliases, issues) {
  let remaining = 100;
  let omitted = 0;
  let groups = 0;
  function entriesFor(entries, depth = 0) {
    const draft = [];
    for (const entry of entries ?? []) {
      if (depth > 3 || remaining < 1 || draft.length >= 60) {
        omitted++;
        continue;
      }
      const target = lookup.get(entry.routeId) ?? lookup.get(aliases.get(entry.routeId));
      const hasChildren = entry.children?.length > 0;
      if (!target && !hasChildren) {
        omitted++;
        continue;
      }
      remaining--;
      const children = hasChildren ? entriesFor(entry.children, depth + 1) : [];
      if (target) draft.push({ label: target.title, pageId: target.id, ...(children.length && { children }) });
      else if (children.length) {
        const catalog = children.some(child => ['collection', 'product'].includes(lookup.get(child.pageId)?.role));
        const name = catalog && !groups ? 'Browse the catalog' : 'More pages';
        draft.push({ label: name + (groups > 0 ? ` ${groups + 1}` : ''), children });
        groups++;
      } else remaining++;
    }
    return draft;
  }
  const header = entriesFor(navigation.header);
  const footer = entriesFor(navigation.footer);
  const home = [...lookup.values()].find(page => page.role === 'home') ?? lookup.values().next().value;
  if (!header.length && home && remaining > 0) header.push({ label: home.title, pageId: home.id });
  if (omitted) issues.push({ reason: 'Some source menu destinations need a replacement link or separate setup.' });
  return { header, footer };
}

/** Draft original content slots from source structure without retaining source copy, prices, branding, or media. */
export function prepareReferenceInspiration({ fetched, routes, navigation, mains, structures, choices, applyLayout, linkTarget,
  previousTitles = new Map() }) {
  const aliases = new Map(routes.filter(route => route.redirectedTo).map(route => [route.id, route.redirectedTo]));
  const entries = [...navigation.header, ...navigation.footer];
  const visits = new Set();
  for (const entry of entries) {
    if (entry.routeId && visitLabel.test(entry.label?.trim() ?? '')) visits.add(aliases.get(entry.routeId) ?? entry.routeId);
    if (entry.children?.length) entries.push(...entry.children);
  }
  const lookup = namePages(fetched, previousTitles, visits);
  const reviewIssues = [];
  const pages = fetched.map(route => draftPage(route, lookup.get(route.id), mains.get(route.id), structures.get(route.id),
    linkTarget, lookup, applyLayout, choices.get(route.id), reviewIssues));
  return { pages, navigation: draftNavigation(navigation, lookup, aliases, reviewIssues), reviewIssues };
}
