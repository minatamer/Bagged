import { isLaunchCheck } from './launch-check.mjs';
import { workspaceErrorMessage } from './workspace.mjs';
import { setWordPressReference } from './wordpress-reference.mjs';
import { ASSISTANT_IMAGE_ACCEPT, validateAssistantImage } from './assistant-media.mjs';

const byId = id => document.getElementById(id);
const node = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
};

const errors = {
  provider: 'I can’t reach the assistant right now. Try again or continue in the editor.',
  session: 'This assistant session ended. Reload to reconnect to your saved copy.',
  interpretation: 'I couldn’t turn that into a reliable set of edits. Try naming the page or field you mean.',
  quota: 'The model’s allowance is used up for now. You can still use the editor.',
  limit: 'The assistant has reached its request limit for now. You can still use the editor.',
  busy: 'I’m at capacity for a moment. Try again shortly.',
  size: 'This request is too large. Try a shorter message or fewer edits.',
};

const introduction = 'What can you do for me?';
const launchPrompt = 'Run a launch check.';
const chatPrefix = 'bagged-assistant-chat-v1:';
const chatKey = ({ starter, createdAt }) => chatPrefix + starter + ':' + createdAt;
const transcriptBlocks = new Set(['ARTICLE', 'DD', 'DIV', 'DT', 'H3', 'LI', 'P', 'SECTION', 'SMALL', 'SUMMARY']);

function transcriptText(node) {
  if (node.nodeType === 3) return node.textContent;
  if (node.nodeType !== 1 || node.matches('button, [aria-hidden="true"], .assistant-message-label')) return '';
  const text = Array.from(node.childNodes, transcriptText).join('');
  return transcriptBlocks.has(node.tagName) ? '\n' + text + '\n' : text;
}

const introductionPattern = /^what can you do(?: for me)?[.?]*$/i;
const starterGuidePrompts = {
  scratch: 'Help me set up my new website step by step.',
  bakery: 'Help me make this Bakery website my own step by step.',
};
const guideCommand = text => /^(?:help me set up my new website|help me make this bakery website my own) step by step[.!?]*$/i.test(text);
const nextGuideCommand = text => /^(?:next step|skip this step)[.!?]*$/i.test(text);
const logoStep = { key: 'logo', label: 'Add my logo', shortcut: 'branding' };
const menuStep = { key: 'menu', label: 'Work on the food menu',
  prompt: 'Help me with my food menu. Show me the exact editable menu field if I have one. If the menu page is missing, offer a menu draft and ask what dishes to include.' };

const brandingStep = {
  title: 'Logo and browser icon',
  detail: ({ access }) => 'Your logo appears in the storefront header. The site icon is the small image in the browser tab. Open Site Identity, choose each image and click Publish. You can also add a short tagline there.' +
    (access?.token ? ' To have me set the images, tell me which Media Library image to use for each.' : ''),
  actions: [{ label: 'Open Site Identity', shortcut: 'branding' }, { label: 'Open Media Library', shortcut: 'media' }],
};
const styleStep = {
  title: 'Style and preview',
  detail: 'Choose a layout, colors and fonts. Compare the result at Full, Tablet and Phone widths. To edit something you can see, open Inspect and select a highlighted heading, photo or link to find its editor.',
  actions: [{ label: 'Open Storefront Design', shortcut: 'design' }, { label: 'Try Inspect', prompt: 'Open Inspect.' }],
};
const extrasStep = {
  title: 'Optional extras',
  detail: 'Add a seasonal menu, a Special, or an extra page for catering or events if it suits your business. Tell me what you have in mind and I’ll help you pick a template or prepare a draft for you to review.',
  actions: [{ label: 'Open Seasonal templates', shortcut: 'seasonal-templates' }, { label: 'Open page templates', shortcut: 'restaurant-kit' }],
};
const nameStep = {
  title: 'Business name',
  detail: ({ starter, content, access }) => {
    const name = content?.name?.trim();
    const introduction = !name || (starter === 'scratch' && name === 'Your business')
      ? 'What’s your business called? The site name is what guests see at the top of the storefront.'
      : `Your site is called “${name}”.`;
    return `${introduction} Open Site Title to change the name.` +
      (access?.token ? ' Tell me the new name if you’d like me to prepare the change for review.' : '');
  },
  actions: [{ label: 'Open Site Title', shortcut: 'settings' }, { label: 'Tell Bagged my site name', compose: 'Name my site ' }],
};
const starterPageTitles = ['Home', 'Menu', 'Visit', 'About'];
const previewPageTitle = page => (page.title ?? page.label).trim().replace(/\s+/g, ' ');
const editBakeryName = { label: 'Change the bakery name', compose: 'Change the name of this bakery to ' };
const reviewBakeryMenu = { label: 'Review the existing menu',
  prompt: 'Show me two or three items and current prices on my existing Bakery Menu. Help me choose one to update. Do not change anything yet.' };

function firstPageActions({ content }) {
  const titles = new Set((content?.previewPages || []).filter(page => page.id && page.type === 'page')
    .map(page => previewPageTitle(page).toLowerCase()));
  const missing = starterPageTitles.filter(title => !titles.has(title.toLowerCase()));
  return [{ label: titles.size ? 'Review my pages' : 'Open Pages', shortcut: 'pages' }, missing.length
    ? { label: 'Draft missing pages', prompt: `Draft these missing pages using my business name: ${missing.join(', ')}. Keep them as drafts.` }
    : { label: 'Add dishes and prices', compose: 'Update my Menu page with these dishes and prices: ' }];
}

function homepageActions({ content }) {
  const pages = content?.previewPages || [];
  const drafts = pages.filter(page => page.draft && page.type === 'page' && page.id && starterPageTitles.includes(previewPageTitle(page)));
  if (drafts.length) return [{ label: 'Review my drafts', shortcut: 'pages' }, {
    label: 'Review publishing pages',
    prompt: `Show me a review to publish these existing page drafts: ${drafts.map(previewPageTitle).join(', ')}.`,
  }];
  const assigned = pages.some(page => page.path === '/' && page.id);
  return [assigned ? { label: 'See my homepage', prompt: 'Open my homepage.' } : { label: 'Set your homepage', shortcut: 'reading' },
    { label: 'Edit header links', shortcut: 'navigation' }];
}

function bakeryOpening({ content }) {
  const published = (content?.previewPages || []).filter(page => !page.draft && page.id && page.type === 'page');
  const pages = published.slice(0, 4).map(previewPageTitle).join(', ');
  const name = content?.name?.trim() || 'Bakery';
  const inventory = pages ? `“${name}” already has published pages: ${pages}. ` : '';
  const navigation = content?.hasPrimaryMenu ? 'The sample header links are already in place. ' : '';
  return `${inventory}${navigation}Start with a detail you want to make yours, like the name or an existing menu item. I’ll show you exactly what would change before you apply it.`;
}

function bakerySeasonActions({ content }) {
  const special = (content?.previewPages || []).find(page => page.type === 'food_special' && !page.draft);
  return [special ? { label: 'Review a published Special',
    prompt: `Show me what I could personalize on the existing Special named ${JSON.stringify(previewPageTitle(special))}. Do not change it yet.` }
    : { label: 'Open Seasonal templates', shortcut: 'seasonal-templates' }, { label: 'Run a launch check', prompt: launchPrompt }];
}

const starterGuideSteps = {
  scratch: [
    nameStep,
    brandingStep,
    {
      title: 'First pages',
      detail: 'Start with Home, Menu, Visit and About. Tell me a little about your business and I can help draft the missing pages and edit the copy. Use your actual dishes, prices, opening hours and location so guests can plan a visit.',
      actions: firstPageActions,
    },
    {
      title: 'Homepage and header links',
      detail: 'When a page is ready, publish it. Then choose which published page opens as your homepage and add visitor links to the header. Tell me the exact page you want to publish, assign or link, and I can prepare that change for review.',
      actions: homepageActions,
    },
    styleStep,
    extrasStep,
  ],
  bakery: [
    {
      title: 'Make the sample yours',
      detail: bakeryOpening,
      actions: ({ content }) => [editBakeryName, content?.pages?.menu ? reviewBakeryMenu : { label: 'Open Pages', shortcut: 'pages' }],
    },
    {
      title: 'Brand and homepage',
      detail: 'The sample homepage already has a headline, main photo, and calls to action. Keep what fits and replace the sample copy or photo with your own. Site Identity lets you change the header logo, tagline, and the small icon in the browser tab.',
      actions: [{ label: 'Open Site Identity', shortcut: 'branding' }, {
        label: 'Review the Home photo', prompt: 'Show me where to replace the main photo on the existing Bakery homepage. Do not change it yet.',
      }],
    },
    {
      title: 'Menu, Visit and About',
      detail: 'Check the sample dishes, prices and descriptions, then replace the example address, opening hours and story with your own. Tell me which existing item or page to update and the details you want visitors to see.',
      actions: [reviewBakeryMenu, { label: 'Update Visit details', compose: 'Update the existing Visit page with these details: ' }],
    },
    {
      title: 'Check the existing header links',
      detail: 'Open Preview and check that the header still leads to your Menu, Specials, Visit and About pages. Tell me which existing link to rename or move if you want a different label or order.',
      actions: [{ label: 'Preview the site', prompt: 'Open my site.' }, { label: 'Edit header links', shortcut: 'navigation' }],
    },
    styleStep,
    {
      title: 'Seasonal content and launch',
      detail: 'Check the published Specials for sample offers, photos and dates you want to replace. When the main pages look right, run a launch check for things a visitor might miss.',
      actions: bakerySeasonActions,
    },
  ],
};
const workspaceActions = [
  [/^(?:how (?:do|can) i )?(?:import|migrate) (?:content|my (?:old|current|existing) (?:site|website))(?: from (?:a|my) (?:site|website))?[.!?]*$/i,
    'import', 'Open import', 'Use Import next to Export in Preview. Enter your public site address and review the content before it goes into WordPress.'],
  [/^(?:how (?:do|can) i )?(?:export|download) (?:my (?:site|website|content)|a copy)[.!?]*$/i,
    'export', 'Open export and handoff', 'The export includes your pages and uploads. The handoff also points to the main editing controls.'],
  [/^(?:open|show)(?: me)? (?:my site|the (?:customer )?preview)[.!?]*$/i,
    'preview', 'Open customer preview', 'Here’s the preview of your current WordPress copy.'],
  [/^(?:i[’']m new to this[.!]\s+)?(?:how (?:do|can|should) i|where (?:do|can) i|i (?:want|need) to|i(?:[’']m| am) in (?:the )?editor and (?:want|need) to) (?:see|check|view|preview) (?:what (?:customers|visitors|guests|people) (?:will )?see|my (?:site|website) as (?:a )?(?:customer|visitor|guest))(?: (?:after|before) (?:my|the) [a-z -]{1,60}changes?)?[.!?]*(?:\s+where do i click[!?]*)?$/i,
    'preview', 'Open customer preview', 'Choose Preview my site in Bagged, or Preview site on a smaller screen. The Page menu lets you switch pages. Open the customer preview below to check the page you were editing.'],
  [/^(?:open|show)(?: me)? (?:my|the) homepage[.!?]*$/i,
    'homepage', 'Open homepage', 'Open the page visitors see first.'],
  [/^(?:open|try|how (?:do|can) i use) (?:preview )?inspect(?: mode)?[.!?]*$/i,
    'inspect', 'Open Inspect', 'Select a highlighted heading, photo or link in Preview. Bagged will open the editor for what you select.'],
  [/^save (?:my |the )?(?:changes|copy)(?: to this browser)?[.!?]*$/i,
    'save', 'Save to this browser', 'Use Save when your changes are pending. Bagged keeps the recovery copy in this browser.'],
  [/^undo (?:my |the )?last (?:saved )?change[.!?]*$/i,
    'undo', 'Open Undo', 'Open Undo to go back to the previous saved version of this copy.'],
  [/^reset (?:my |the )?(?:copy|demo|workspace)[.!?]*$/i,
    'reset', 'Open reset confirmation', 'Reset opens a confirmation where you can choose whether to clear this copy.'],
];
export const workspaceAction = text => workspaceActions.find(([pattern]) => pattern.test(text));
export const isPasswordEditingRequest = text => /\bpasswords?\b/i.test(text);
const capabilities = [
  'Update menu items, prices, opening hours and page copy. Swap in photos from your Media Library.',
  'Change your layout, colors, fonts and navigation.',
  'Draft pages from restaurant templates or show you where to make an edit.',
  'Review published pages and suggest what to fix before launch.',
];
const bakerySteps = [
  { key: 'brand', label: 'Make it my brand', compose: 'Make this Bakery site my own. My business is ' },
  menuStep,
  { key: 'seasonal', label: 'Plan a seasonal page',
    prompt: 'Help me plan a seasonal page. Start by asking which occasion or season I want.' },
  logoStep,
  { key: 'design', label: 'Explore styles', shortcut: 'design' },
];

export function starterSuggestions({ starter, content, access }, passed = []) {
  const pages = content?.previewPages || [];
  const front = pages.find(page => page.path === '/');
  const drafts = pages.filter(page => page.draft && page.type === 'page');
  const publishedPages = pages.filter(page => page.id && page.type === 'page' && !page.draft);
  const published = publishedPages.length > 0;
  const homePages = publishedPages.filter(page => previewPageTitle(page).toLowerCase() === 'home');
  const namedHome = homePages.length === 1 ? homePages[0] : null;
  const onlyPublishedPage = publishedPages.length === 1 ? publishedPages[0] : null;
  const setupPage = front?.id ? front : namedHome ?? onlyPublishedPage;
  const setupTitle = setupPage ? previewPageTitle(setupPage) : '';
  const matchingTitles = publishedPages.filter(page => previewPageTitle(page).toLowerCase() === setupTitle.toLowerCase());
  const setupPageName = setupTitle && setupTitle.length <= 120 && matchingTitles.length === 1 ? JSON.stringify(setupTitle) : null;
  const title = content?.name?.trim();
  const hasName = Boolean(title && title !== 'Your business');
  const siteBrief = hasName
    ? { prompt: 'Use my current site name and help me draft any missing Home, Menu, Visit, and About pages.' }
    : { compose: 'I’m building a site for ' };
  const scratchSteps = [
    { key: 'draft', label: 'Draft my site', ...siteBrief, relevant: !drafts.length && !published },
    { ...logoStep, relevant: !content?.hasLogo }, menuStep,
    { key: 'review', label: 'Review draft pages', shortcut: 'pages', relevant: drafts.length > 0 },
    { key: 'publish', label: 'Publish the Home draft', prompt: 'Publish the Home page.',
      relevant: !front?.id && drafts.some(page => page.label.toLowerCase() === 'home') },
    { key: 'homepage', label: 'Set my homepage', relevant: published && !front?.id,
      ...(access?.token && setupPageName ? { prompt: `Set ${setupPageName} as my homepage.` } : { shortcut: 'reading' }) },
    { key: 'navigation', label: 'Add header links', relevant: published && !content?.hasPrimaryMenu,
      ...(access?.token && setupPageName ? { prompt: `Add ${setupPageName} to my header links.` } : { shortcut: 'navigation' }) },
    { key: 'design', label: 'Choose a site style', shortcut: 'design' },
  ];
  const steps = starter === 'scratch' && (published || drafts.length)
    ? [...scratchSteps.slice(3, 7), ...scratchSteps]
    : starter === 'scratch' ? scratchSteps : bakerySteps;
  const seen = new Set(passed);
  return steps.filter(step => {
    if (seen.has(step.key) || step.relevant === false || (!access?.token && !step.shortcut)) return false;
    seen.add(step.key);
    return true;
  }).slice(0, 3);
}

export function createEditingAssistant({ context, read, check, apply, revision, upload, open, openShortcut, openFinding, openWorkspaceAction, preview, undo }) {
  const launcher = byId('assistant-launcher');
  const panel = byId('assistant-panel');
  const close = byId('assistant-close');
  const expand = byId('assistant-expand');
  const scroll = byId('assistant-scroll');
  const log = byId('assistant-history');
  const reviewBar = byId('assistant-review-bar');
  const welcome = byId('assistant-welcome');
  const examples = byId('assistant-starters');
  const availability = byId('assistant-availability');
  const followups = byId('assistant-followups');
  const form = byId('assistant-form');
  const input = byId('assistant-input');
  const composeMeasure = byId('assistant-compose-measure');
  const attach = byId('assistant-attach');
  const fileInput = byId('assistant-image');
  const send = byId('assistant-send');
  const stop = byId('assistant-stop');
  const pending = byId('assistant-pending');
  const status = byId('assistant-pending-text');
  byId('assistant-avatar').append(launcher.querySelector('.assistant-mark').cloneNode(true));
  fileInput.accept = ASSISTANT_IMAGE_ACCEPT;
  let history = [];
  let job = null;
  let review = null;
  let editing = false;
  let following = true;
  let guideIndex = null;
  let suggestedReplies = [];
  let storedChatKey;
  let saveChatTimer;
  const passed = new Set();

  function saveChat() {
    if (!storedChatKey) return;
    try {
      const entries = Array.from(log.children).flatMap(row => {
        const text = transcriptText(row).trim().replace(/\n{3,}/g, '\n\n');
        if (!text) return [];
        return [{ text, speaker: row.dataset.speaker, kind: row.dataset.kind,
          label: row.querySelector('.assistant-message-label')?.textContent }];
      });
      if (!entries.length && !input.value && !passed.size) return;
      sessionStorage.setItem(storedChatKey, JSON.stringify({
        entries, history: history.slice(-8), draft: input.value, guideIndex, passed: [...passed],
        unfinished: editing ? 'write' : review ? 'review' : job ? 'request' : null,
      }));
    } catch { /* Chat remains usable without tab storage. */ }
  }

  function queueChatSave() {
    clearTimeout(saveChatTimer);
    if (storedChatKey) saveChatTimer = setTimeout(saveChat, 180);
  }

  function restoreChat(current) {
    if (!current || !Number.isSafeInteger(current.createdAt)) return;
    storedChatKey = chatKey(current);
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(storedChatKey)); } catch { return; }
    if (!Array.isArray(saved?.entries)) return;
    history = (Array.isArray(saved.history) ? saved.history : []).slice(-8).filter(turn =>
      ['visitor', 'assistant'].includes(turn?.role) && typeof turn.text === 'string' && turn.text.length <= 1800);
    if (Number.isInteger(saved.guideIndex) && saved.guideIndex >= 0 &&
        saved.guideIndex <= (starterGuideSteps[current.starter]?.length ?? 0)) guideIndex = saved.guideIndex;
    if (Array.isArray(saved.passed)) {
      for (const key of saved.passed) if (typeof key === 'string') passed.add(key);
    }
    if (typeof saved.draft === 'string') input.value = saved.draft.slice(0, 1800);
    for (const entry of saved.entries) {
      if (typeof entry?.text !== 'string') continue;
      const speaker = entry.speaker === 'visitor' ? 'visitor' : 'assistant';
      const kind = ['suggestions', 'error', 'receipt'].includes(entry.kind) ? entry.kind : '';
      message(entry.text, speaker, kind, typeof entry.label === 'string' ? entry.label : '');
    }
    const interrupted = {
      request: 'The last request was interrupted when this page reloaded. Send it again to continue.',
      review: 'Ask me to review the proposed changes again before applying them.',
      write: 'The page reloaded while a change was saving. Check WordPress for the result before trying again.',
    };
    if (Object.hasOwn(interrupted, saved.unfinished)) message(interrupted[saved.unfinished]);
    welcome.hidden = Boolean(log.childElementCount);
  }

  new MutationObserver(queueChatSave).observe(log, { childList: true, subtree: true, characterData: true });

  function follow() {
    if (panel.open && following) {
      requestAnimationFrame(() => scroll.scrollTo({ top: scroll.scrollHeight, behavior: 'smooth' }));
    }
  }

  function action(label, handler, { primary = false } = {}) {
    const button = node('button', 'assistant-action');
    setWordPressReference(button, label);
    button.type = 'button';
    if (primary) button.dataset.primary = '';
    button.addEventListener('click', handler);
    return button;
  }

  function promptAction(label, prompt) {
    return action(label, () => {
      if (job || editing) return;
      scroll.focus({ preventScroll: true });
      void ask(prompt);
    });
  }

  function setupAction(step) {
    return action(step.label, () => {
      const current = context();
      if (!current || job || editing) return;
      if (step.key) {
        passed.add(step.key);
        prepareFollowups(current);
      }
      if (step.shortcut) {
        panel.close();
        openShortcut(step.shortcut);
      } else if (step.compose) {
        if (!input.value.trim()) input.value = step.compose;
        input.focus({ preventScroll: true });
        updateSend();
      } else {
        scroll.focus({ preventScroll: true });
        void ask(step.prompt);
      }
    });
  }

  function prepareFollowups(current, afterLaunchCheck = false) {
    if (!current) return;
    const guide = starterGuideSteps[current.starter];
    const step = guide?.[guideIndex];
    if (step) {
      const nameSaved = current.starter === 'scratch' && step === nameStep && current.content?.name?.trim() &&
        current.content.name.trim() !== 'Your business';
      const stepActions = typeof step.actions === 'function' ? step.actions(current) : step.actions;
      const actions = stepActions.filter(({ shortcut, prompt }) => shortcut || !nameSaved &&
        (current.access?.token || prompt === launchPrompt || workspaceAction(prompt)));
      const next = guideIndex + 1 === guide.length ? 'Finish guide' : 'Next step';
      const replies = current.access?.token && suggestedReplies.length ? suggestedReplies.slice(0, 2) : actions;
      followups.replaceChildren(...replies.map(setupAction), action(next, () => {
        const latest = context();
        if (latest?.identity !== current.identity || job || editing || review) return;
        guideIndex++;
        scroll.focus({ preventScroll: true });
        renderGuideStep(latest);
      }, { primary: true }));
      updateSend();
      return;
    }
    if (current.access?.token && suggestedReplies.length) {
      followups.replaceChildren(...suggestedReplies.map(setupAction));
      updateSend();
      return;
    }
    const steps = starterSuggestions(current, passed);
    followups.replaceChildren(...steps.map(setupAction));
    if (guide && guideIndex === guide.length) {
      if (!afterLaunchCheck) followups.replaceChildren(...steps.slice(0, 2).map(setupAction), promptAction('Run a launch check', launchPrompt));
    } else if (steps.length) {
      followups.append(action('Skip this suggestion', () => {
        const activeStep = steps[0];
        passed.add(activeStep.key);
        prepareFollowups(context());
        followups.querySelector('button')?.focus({ preventScroll: true });
      }));
    } else if (!afterLaunchCheck) followups.append(promptAction('Launch check', launchPrompt));
    updateSend();
  }

  function renderGuideStep(current) {
    suggestedReplies = [];
    const guide = starterGuideSteps[current.starter];
    const step = guide[guideIndex];
    const label = step ? `Step ${guideIndex + 1} of ${guide.length} · ${step.title}` : 'Website guide complete';
    const detail = step
      ? typeof step.detail === 'function' ? step.detail(current) : step.detail
      : 'You can keep asking me how to use the editor or request a specific change. Use Preview to see what guests will see.';
    message(detail, 'assistant', '', label);
    history = [...history, { role: 'assistant', text: `${label}\n${detail}` }].slice(-8);
    prepareFollowups(current);
  }

  function beginGuide(current, prompt) {
    welcome.hidden = true;
    following = true;
    if (guideIndex === null) {
      guideIndex = 0;
      message(prompt, 'visitor');
      history.push({ role: 'visitor', text: prompt });
    }
    renderGuideStep(current);
  }

  function introduce(current, text) {
    welcome.hidden = true;
    input.value = '';
    if (text) message(text, 'visitor');
    const opening = 'I can help you build and edit your WordPress site.';
    const closing = current.access?.token
      ? 'Tell me what you want to change. You’ll review the edits before I apply them.'
      : 'AI editing is offline right now. I can still open workspace tools and check your published pages.';
    const list = node('ul', 'assistant-capabilities');
    list.append(...capabilities.map(capability => node('li', '', capability)));
    const lead = node('p');
    setWordPressReference(lead, opening);
    message().append(lead, list, node('p', '', closing));
    if (text) history.push({ role: 'visitor', text });
    history = [...history, {
      role: 'assistant', text: [opening, ...capabilities, closing].join('\n'),
    }].slice(-8);
    prepareFollowups(current);
    updateSend();
  }

  function message(text = '', speaker = 'assistant', kind = '', label = '') {
    follow();
    const article = node('div', 'assistant-message');
    if (label || kind === 'suggestions') article.append(node('strong', 'assistant-message-label', label || 'Suggestions'), node('p', '', text));
    else article.textContent = text;
    article.dataset.speaker = speaker;
    if (kind) article.dataset.kind = kind;
    log.append(article);
    return article;
  }

  function working(text, cancelable) {
    follow();
    pending.hidden = !text;
    status.textContent = text;
    stop.hidden = !cancelable;
    updateSend();
  }

  function updateSend() {
    send.disabled = !context() || editing || Boolean(job) || !input.value.trim();
    attach.disabled = editing || Boolean(job) || Boolean(review);
    input.disabled = editing;
    followups.hidden = Boolean(job || editing || review) || !followups.childElementCount;
    resizeComposer();
  }

  function resizeComposer() {
    if (!panel.open) return;
    if (composeMeasure.textContent !== input.value) composeMeasure.textContent = input.value;
    const lineHeight = Math.ceil(parseFloat(getComputedStyle(input).lineHeight));
    form.toggleAttribute('data-multiline', input.value.includes('\n') || composeMeasure.scrollHeight > lineHeight);
  }

  function retireReview() {
    reviewBar.hidden = true;
    reviewBar.replaceChildren();
    review = null;
  }

  function valueLabel(field, value, choices) {
    if (field.options) return choices[field.options]?.find(option => option.value === value)?.label ?? value;
    return field.type === 'usd' ? 'US$' + Number(value).toFixed(2) : value;
  }

  function card(field, identity, edit, choices) {
    const article = node('article', 'assistant-card');
    const editor = field.editor?.replace(/^WordPress(?: · |$)/, '');
    article.append(node('h3', '', field.label));
    if (editor) article.append(node('small', '', editor));
    if (edit) {
      const values = node('dl', 'assistant-diff');
      const previous = field.options && choices[field.options]?.find(option => option.label === field.current)?.value;
      for (const [title, value, key] of [
        ['Before', field.current || 'Empty', previous],
        ['After', valueLabel(field, edit.value, choices) || 'Clear text', edit.value],
      ]) {
        const group = node('div');
        const detail = node('dd', '', value);
        if (key && ['layout', 'palette'].includes(field.options)) {
          const swatch = node('span', 'assistant-swatch');
          swatch.setAttribute('aria-hidden', 'true');
          swatch.dataset.sample = key;
          detail.prepend(swatch);
        }
        group.append(node('dt', '', title), detail);
        values.append(group);
      }
      article.append(values);
    } else if (field.current) {
      article.append(node('p', 'assistant-apply-note', 'Currently: ' + field.current));
    }
    article.append(action('Open in editor', () => {
      if (editing || context()?.identity !== identity) return;
      panel.close();
      open(field.screen);
    }));
    return article;
  }

  function errorReply(text, retry) {
    message(text, 'assistant', 'error');
    if (retry) log.append(action('Try again', event => {
      if (job || editing) return;
      event.currentTarget.remove();
      void ask(retry, false);
    }));
  }

  async function applyReview(proposal) {
    if (proposal !== review || job || editing || context()?.identity !== proposal.identity) return;
    editing = true;
    retireReview();
    working('Saving the reviewed changes…', false);
    try {
      const result = proposal.file ? await upload(proposal.revision, proposal.file) : await apply(proposal.revision, proposal.edits);
      if (context()?.identity !== proposal.identity) return;
      const count = result.saved.length;
      if (result.failed) {
        const field = proposal.lookup.get(result.failed)?.label ?? 'a field';
        message(count
          ? `Saved ${count} of ${proposal.edits.length} changes and stopped at ${field}. Check the preview or Undo the changes that were saved.`
          : `Couldn’t save ${field}. Open the field to finish the edit there.`, 'assistant', 'error');
      } else {
        const draftsCreated = result.saved.some(id => id.startsWith('new.'));
        message(result.media ? `I added ${result.media.title} to your Media Library.` :
          `Done. Saved ${count === 1 ? 'your change' : `all ${count} changes`}.` +
          (draftsCreated ? ' Open Preview → Page → Draft pages to see the drafts before publishing.' :
            result.preview ? ' The customer preview is up to date.' : ' Open Preview to see the updated site.'), 'assistant', 'receipt');
      }
      if (count) {
        for (const id of result.saved) {
          if (id.startsWith('new.') && proposal.starter === 'scratch') passed.add('draft');
          if (id === 'site.title' && proposal.starter === 'bakery') passed.add('brand');
          if (id === 'site.logo') passed.add('logo');
          if (id === 'site.homepage') passed.add('homepage');
        }
        const actions = node('div', 'assistant-review-actions');
        actions.append(result.media ? action('Use as my logo', () => void reviewUploadedLogo(result.media, proposal.identity)) : action('See my site', () => {
          panel.close();
          if (!result.preview) preview();
        }, { primary: true }));
        if (result.undo) {
          const revert = action('Undo changes…', () => {
            const current = context();
            if (current?.identity !== proposal.identity || current.checkpoint !== result.undo) {
              revert.disabled = true;
              message('A newer version is saved. Use the workspace Undo for the latest change.');
              return;
            }
            panel.close();
            undo();
          });
          revert.dataset.undoReceipt = '';
          actions.append(revert);
        }
        log.append(actions);
      }
      const current = context();
      if (!result.failed && result.saved.includes('site.title') &&
          starterGuideSteps[current.starter]?.[guideIndex] === nameStep) {
        guideIndex++;
        renderGuideStep(current);
      }
    } catch (error) {
      if (context()?.identity !== proposal.identity) return;
      errorReply(workspaceErrorMessage(error, 'I couldn’t apply this review.'), proposal.prompt);
    } finally {
      if (context()?.identity === proposal.identity) {
        editing = false;
        working('', false);
        prepareFollowups(context());
      }
    }
  }

  async function reviewUploadedLogo(media, identity) {
    if (job || editing || review || context()?.identity !== identity) return;
    editing = true;
    working('Finding your uploaded image…', false);
    try {
      const catalog = await read(AbortSignal.timeout(12_000), 'site logo ' + media.title);
      const current = context();
      if (current?.identity !== identity) return;
      const value = String(media.id);
      if (!catalog.fields.some(field => field.id === 'site.logo') ||
          !catalog.choices.media?.some(option => option.value === value)) {
        message('Open Site Identity to choose the logo from your Media Library.');
        log.append(setupAction(logoStep));
        return;
      }
      renderResult({ edits: [{ id: 'site.logo', value }], guides: [] }, catalog, current);
    } catch (error) {
      if (context()?.identity === identity) message(workspaceErrorMessage(error, 'I couldn’t find that image in WordPress.'), 'assistant', 'error');
    } finally {
      if (context()?.identity === identity) {
        editing = false;
        working('', false);
      }
    }
  }

  attach.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    const current = context();
    fileInput.value = '';
    if (!file || !current || job || editing || review) return;
    editing = true;
    working('Getting your image ready to review…', false);
    try {
      validateAssistantImage(file);
      const currentRevision = await revision(AbortSignal.timeout(12_000));
      if (context()?.identity !== current.identity) return;
      welcome.hidden = true;
      message(`Add ${file.name} to your WordPress Media Library? You can use it on the site after it uploads.`);
      const proposal = { identity: current.identity, file, revision: currentRevision, edits: [] };
      const controls = node('div', 'assistant-review-actions');
      controls.append(action('Upload image', () => void applyReview(proposal), { primary: true }),
        action('Cancel upload', () => {
          retireReview();
          message('Upload canceled.');
          attach.focus({ preventScroll: true });
        }));
      review = proposal;
      reviewBar.append(controls);
      reviewBar.hidden = false;
      controls.querySelector('button').focus({ preventScroll: true });
    } catch (error) {
      if (context()?.identity === current.identity) message(workspaceErrorMessage(error, 'I couldn’t prepare that image.'), 'assistant', 'error');
    } finally {
      if (context()?.identity === current.identity) {
        editing = false;
        working('', false);
      }
    }
  });

  function renderResult(result, catalog, current, prompt) {
    const lookup = new Map(catalog.fields.map(field => [field.id, field]));
    const changes = node('div', 'assistant-review');
    for (const edit of result.edits) changes.append(card(lookup.get(edit.id), current.identity, edit, catalog.choices));
    for (const id of result.guides) {
      if (!result.edits.some(edit => edit.id === id)) changes.append(card(lookup.get(id), current.identity));
    }
    if (result.edits.length) {
      const controls = node('div', 'assistant-review-actions');
      const proposal = { identity: current.identity, starter: current.starter, revision: catalog.revision, edits: result.edits, lookup, prompt };
      controls.append(action(result.edits.length === 1 ? 'Apply change' : `Apply ${result.edits.length} changes`,
        () => void applyReview(proposal), { primary: true }), action('Dismiss review', () => {
        if (review !== proposal) return;
        retireReview();
        message('Review dismissed. No changes applied.');
        input.focus({ preventScroll: true });
      }));
      if (current.admin) reviewBar.append(node('p', 'assistant-apply-note', 'Save any open editor work first.'));
      reviewBar.append(controls);
      reviewBar.hidden = false;
      review = proposal;
    }
    if (changes.childElementCount) log.append(changes);
  }

  function renderCheck(result, current) {
    const count = result.scanned;
    const report = node('section', 'assistant-launch-report');
    report.append(node('h3', '', 'Launch review'));
    if (!count) {
      report.append(node('p', '', 'No published pages could be checked. Publish a page or check your customer preview, then try again.'));
      log.append(report);
      return;
    }
    const metrics = node('div', 'assistant-launch-metrics');
    metrics.append(node('span', '', `${count} of ${result.available} published pages checked`),
      node('span', '', result.findings.length ? `${result.findings.length} to review` : 'No automatic findings'));
    report.append(metrics);
    log.append(report);
    if (!result.findings.length) return;
    const group = node('details', 'assistant-check-list');
    group.open = true;
    group.append(node('summary', '', `${result.findings.length} storefront ${result.findings.length === 1 ? 'finding' : 'findings'}`));
    const cards = node('div', 'assistant-review');
    for (const finding of result.findings) {
      const article = node('article', 'assistant-card');
      article.append(node('small', '', finding.page), node('h3', '', finding.label), node('p', '', finding.detail));
      article.append(action('Open in editor', () => {
        if (context()?.identity !== current.identity) return;
        panel.close();
        openFinding(finding.target, finding.screen);
      }));
      cards.append(article);
    }
    group.append(cards);
    report.append(group);
  }

  async function ask(text, append = true) {
    const current = context();
    text = text.trim();
    if (!current || job || editing || !text) return;
    suggestedReplies = [];
    const nextStep = starterGuideSteps[current.starter]?.[guideIndex] && nextGuideCommand(text);
    if (guideCommand(text) || nextStep) {
      if (review) {
        message('Finish or dismiss your current review, then open the guide.');
        return;
      }
      input.value = '';
      if (nextStep) {
        following = true;
        message(text, 'visitor');
        guideIndex++;
        renderGuideStep(current);
      } else beginGuide(current, text);
      return;
    }
    if (isPasswordEditingRequest(text)) {
      retireReview();
      welcome.hidden = true;
      following = true;
      input.value = '';
      const reply = message('On the page or Special, open Status & visibility to manage its password directly in WordPress.');
      for (const [key, label] of [['pages', 'Open Pages'], ['specials', 'Open Specials']]) {
        reply.append(action(label, () => {
          if (context()?.identity !== current.identity) return;
          panel.close();
          openShortcut(key);
        }));
      }
      prepareFollowups(current);
      return;
    }
    if (introductionPattern.test(text)) {
      following = true;
      introduce(current, text);
      return;
    }
    const local = workspaceAction(text);
    if (local) {
      const [, key, label, detail] = local;
      retireReview();
      welcome.hidden = true;
      following = true;
      input.value = '';
      message(text, 'visitor');
      if (key === 'import' && !current.access?.captureToken) {
        message('Public-site import is currently unavailable. I can help you build pages from text and photos you provide.');
      } else {
        const reply = message(detail);
        reply.append(action(label, () => {
          if (context()?.identity !== current.identity) return;
          if (!openWorkspaceAction(key, () => panel.close())) message('That control is unavailable right now.');
        }, { primary: true }));
      }
      prepareFollowups(current);
      return;
    }
    const audit = isLaunchCheck(text);
    if (!current.access?.token && !audit) {
      following = true;
      welcome.hidden = true;
      input.value = '';
      if (append) message(text, 'visitor');
      const step = starterGuideSteps[current.starter]?.[guideIndex];
      message(step === nameStep
        ? 'AI editing is offline right now. Choose Open Site Title below, enter your business name in WordPress, and save your changes.'
        : 'AI editing is offline right now. You can still use the setup guide, open WordPress tools, or run a launch check.');
      if (review) updateSend();
      else prepareFollowups(current);
      return;
    }
    following = true;
    const controller = new AbortController();
    job = controller;
    retireReview();
    welcome.hidden = true;
    prepareFollowups(current, audit);
    input.value = '';
    const previous = audit ? [] : history.slice(-8);
    if (append) {
      message(text, 'visitor');
      history.push({ role: 'visitor', text });
    } else if (previous.at(-1)?.role === 'visitor' && previous.at(-1)?.text === text) {
      previous.pop();
    }
    working(audit ? 'Checking your published pages…' : 'Finding the right fields…', true);
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(82_000)]);
      let catalog;
      let payload;
      if (audit) {
        const result = await check(signal);
        signal.throwIfAborted();
        if (context()?.identity !== current.identity) return;
        renderCheck(result, current);
        if (!result.scanned || !current.access?.token) return;
        const review = [`${result.scanned} published pages inspected.`,
          ...result.observations.slice(0, 6),
          ...result.findings.slice(0, 9).map(item => `Finding: ${item.page} · ${item.label}. ${item.detail}`.slice(0, 450))];
        payload = { review };
      } else {
        catalog = await read(signal, text);
        const fields = catalog.fields.map(({ id, label, type, current, options }) => ({ id, label, type, current, options }));
        payload = { fields, choices: catalog.choices, history: previous, starter: current.starter,
          workspaceView: current.admin ? 'editor' : 'preview' };
      }
      signal.throwIfAborted();
      if (context()?.identity !== current.identity) return;
      working(audit ? 'Prioritizing improvements…' : 'Putting your request together…', true);
      const response = await fetch('/demo/assistant', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: current.access.token, message: text, ...payload }),
        signal,
      });
      const result = await response.json();
      signal.throwIfAborted();
      if (context()?.identity !== current.identity) return;
      if (!response.ok) {
        const explanation = audit && result.error === 'interpretation'
          ? 'The published-page scan is ready above. Try again to get suggestions.' : errors[result.error] || errors.provider;
        errorReply(explanation, ['session', 'limit', 'size', 'quota'].includes(result.error) ? null : text);
        return;
      }
      message(result.reply, 'assistant', audit ? 'suggestions' : '');
      history = [...history, { role: 'assistant', text: result.reply }].slice(-8);
      if (catalog) renderResult(result, catalog, current, text);
      if (catalog && Array.isArray(result.replies)) {
        suggestedReplies = result.replies.map(({ label, message }) => ({ label, compose: message }));
        prepareFollowups(current);
      }
    } catch {
      if (context()?.identity !== current.identity) return;
      if (controller.signal.aborted) message('Stopped. Tell me when you’re ready to try again.');
      else errorReply(errors.provider, text);
    } finally {
      if (job === controller) {
        job = null;
        working('', false);
      }
    }
  }

  function fitViewport() {
    const visible = window.visualViewport;
    if (!visible || !panel.open) return;
    const inset = Math.max(0, window.innerHeight - visible.height - visible.offsetTop);
    panel.style.setProperty('--assistant-visible-height', `${visible.height}px`);
    panel.style.setProperty('--assistant-viewport-inset', `${inset}px`);
  }
  window.visualViewport?.addEventListener('resize', fitViewport);
  window.visualViewport?.addEventListener('scroll', fitViewport);
  scroll.addEventListener('scroll', () => {
    following = scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight < 100;
  });
  const saveToast = byId('save-toast');
  new ResizeObserver(() => {
    document.body.style.setProperty('--assistant-toast-clearance', `${Math.ceil(saveToast.getBoundingClientRect().height) + 16}px`);
  }).observe(saveToast);
  new ResizeObserver(resizeComposer).observe(form);
  function showPanel() {
    const current = context();
    if (!current || panel.open) return false;
    if (welcome.hidden) prepareFollowups(current);
    panel.show();
    launcher.tabIndex = -1;
    launcher.setAttribute('aria-hidden', 'true');
    fitViewport();
    byId('assistant-title').focus({ preventScroll: true });
    follow();
    return true;
  }
  launcher.addEventListener('click', showPanel);
  function minimize() {
    panel.close();
    launcher.removeAttribute('aria-hidden');
    launcher.tabIndex = 0;
    launcher.focus({ preventScroll: true });
  }
  close.addEventListener('click', minimize);
  panel.addEventListener('close', () => {
    launcher.tabIndex = 0;
    launcher.removeAttribute('aria-hidden');
  });
  panel.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    minimize();
  });
  expand.addEventListener('click', () => {
    const reading = panel.toggleAttribute('data-expanded');
    const label = reading ? 'Make chat compact' : 'Expand chat';
    expand.setAttribute('aria-label', label);
    expand.setAttribute('aria-pressed', String(reading));
    expand.title = label;
    if (following) panel.addEventListener('transitionend', follow, { once: true });
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!send.disabled) void ask(input.value.trim());
  });
  input.addEventListener('input', () => {
    updateSend();
    queueChatSave();
  });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.defaultPrevented && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
      event.preventDefault();
      if (!send.disabled) form.requestSubmit(send);
    }
  });
  stop.addEventListener('click', () => job?.abort());

  return {
    activate() {
      const current = context();
      restoreChat(current);
      launcher.hidden = false;
      examples.replaceChildren();
      examples.append(promptAction(introduction, introduction));
      if (current?.access?.token) {
        examples.append(...starterSuggestions(current, passed).slice(0, 2).map(setupAction));
      } else {
        examples.append(action('Open WordPress', () => { panel.close(); open('/wp-admin/'); }));
      }
      availability.textContent = current?.access?.mode === 'fixture' ? 'Local test responses'
        : current?.access?.token ? '' : 'AI editing is offline';
      availability.hidden = !availability.textContent;
      updateSend();
    },
    startGuide(starter) {
      const current = context();
      if (current?.starter !== starter || !starterGuidePrompts[starter]) return false;
      if (!panel.open && !showPanel()) return false;
      if (guideIndex === null && !job && !editing && !review) beginGuide(current, starterGuidePrompts[starter]);
      return true;
    },
    close() { if (panel.open) panel.close(); },
    forgetHistory(session) {
      const key = session && chatKey(session);
      if (!key || key === storedChatKey) storedChatKey = undefined;
      try {
        if (key) sessionStorage.removeItem(key);
        else for (let index = sessionStorage.length - 1; index >= 0; index--) {
          const entry = sessionStorage.key(index);
          if (entry?.startsWith(chatPrefix)) sessionStorage.removeItem(entry);
        }
      } catch { /* Tab storage may be disabled. */ }
    },
    reset() {
      clearTimeout(saveChatTimer);
      saveChat();
      storedChatKey = undefined;
      job?.abort();
      job = null;
      editing = false;
      retireReview();
      history = [];
      guideIndex = null;
      suggestedReplies = [];
      passed.clear();
      following = true;
      log.replaceChildren();
      followups.replaceChildren();
      input.value = '';
      welcome.hidden = false;
      launcher.hidden = true;
      if (panel.open) panel.close();
      working('', false);
    },
    invalidate() {
      retireReview();
      suggestedReplies = [];
      prepareFollowups(context());
      for (const button of log.querySelectorAll('.assistant-card button, [data-undo-receipt]')) button.disabled = true;
    },
  };
}
