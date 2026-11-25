import { isLaunchCheck } from './launch-check.mjs';
import { workspaceErrorMessage } from './workspace.mjs';
import { setWordPressReference } from './wordpress-reference.mjs';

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
const capabilities = [
  'Update menu items, prices, opening hours and page copy. Swap in photos from your Media Library.',
  'Change your layout, colors, fonts and navigation.',
  'Draft pages from restaurant templates or show you where to make an edit.',
  'Review published pages and suggest what to fix before launch.',
];
const promptsByStarter = {
  bakery: [
    ['Try a price and layout edit', 'Price & layout', 'Set Country Sourdough to $9.25 and use the Editorial layout.'],
    ['Find the opening hours', 'Find hours', 'Show me where to edit the opening hours.'],
  ],
  scratch: [
    ['Name your site and draft a page', 'Draft a page', 'Rename my business to Juniper Kitchen and draft a Catering page.'],
    ['Find the site logo', 'Find site logo', 'Where can I change the site logo?'],
  ],
};

export function createEditingAssistant({ context, read, check, apply, open, openFinding, preview, undo }) {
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
  const send = byId('assistant-send');
  const stop = byId('assistant-stop');
  const pending = byId('assistant-pending');
  const status = byId('assistant-pending-text');
  byId('assistant-avatar').append(launcher.querySelector('.assistant-mark').cloneNode(true));
  let history = [];
  let job = null;
  let review = null;
  let editing = false;
  let following = true;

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

  function prepareFollowups(current, usedPrompt, afterLaunchCheck = false) {
    const prompts = current.access?.token ? promptsByStarter[current.starter] : [];
    followups.replaceChildren(...prompts.filter(([, , prompt]) => prompt !== usedPrompt)
      .map(([, label, prompt]) => promptAction(label, prompt)));
    if (!afterLaunchCheck) followups.append(promptAction('Launch check', launchPrompt));
  }

  function introduce(current, text) {
    welcome.hidden = true;
    input.value = '';
    message(text, 'visitor');
    const opening = 'I can help you build and edit your WordPress site.';
    const closing = current.access?.token
      ? 'Tell me what you want to change. You’ll review the edits before I apply them.'
      : 'AI editing is offline right now. I can still check your published pages.';
    const list = node('ul', 'assistant-capabilities');
    list.append(...capabilities.map(capability => node('li', '', capability)));
    const lead = node('p');
    setWordPressReference(lead, opening);
    message().append(lead, list, node('p', '', closing));
    history = [...history, { role: 'visitor', text }, {
      role: 'assistant', text: [opening, ...capabilities, closing].join('\n'),
    }].slice(-8);
    prepareFollowups(current);
    updateSend();
  }

  function message(text = '', speaker = 'assistant', kind = '') {
    follow();
    const article = node('div', 'assistant-message');
    if (kind === 'suggestions') article.append(node('strong', 'assistant-message-label', 'Suggestions'), node('p', '', text));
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
    const available = Boolean(context()?.access?.token);
    send.disabled = !available || editing || Boolean(job) || !input.value.trim();
    input.disabled = !available || editing;
    followups.hidden = Boolean(job || editing || review) || !followups.childElementCount;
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
      const result = await apply(proposal.revision, proposal.edits);
      if (context()?.identity !== proposal.identity) return;
      const count = result.saved.length;
      if (result.failed) {
        const field = proposal.lookup.get(result.failed)?.label ?? 'a field';
        message(count
          ? `Saved ${count} of ${proposal.edits.length} changes and stopped at ${field}. Check the preview or Undo the changes that were saved.`
          : `Couldn’t save ${field}. Open the field to finish the edit there.`, 'assistant', 'error');
      } else {
        message(`Done. Saved ${count === 1 ? 'your change' : `all ${count} changes`}.` +
          (result.preview ? ' The customer preview is up to date.' : ' Open Preview to see the updated site.'), 'assistant', 'receipt');
      }
      if (count) {
        const actions = node('div', 'assistant-review-actions');
        actions.append(action('See my site', () => {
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
    } catch (error) {
      if (context()?.identity !== proposal.identity) return;
      errorReply(workspaceErrorMessage(error, 'I couldn’t apply this review.'), proposal.prompt);
    } finally {
      editing = false;
      working('', false);
    }
  }

  function renderResult(result, catalog, current, prompt) {
    const lookup = new Map(catalog.fields.map(field => [field.id, field]));
    const changes = node('div', 'assistant-review');
    for (const edit of result.edits) changes.append(card(lookup.get(edit.id), current.identity, edit, catalog.choices));
    for (const id of result.guides) {
      if (!result.edits.some(edit => edit.id === id)) changes.append(card(lookup.get(id), current.identity));
    }
    if (result.edits.length) {
      const controls = node('div', 'assistant-review-actions');
      const proposal = { identity: current.identity, revision: catalog.revision, edits: result.edits, lookup, prompt };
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
    if (!current || job || editing || !text.trim()) return;
    if (/^what can you do(?: for me)?[.?]*$/i.test(text.trim())) {
      following = true;
      introduce(current, text);
      return;
    }
    const audit = isLaunchCheck(text);
    if (!current.access?.token && !audit) return;
    following = true;
    const controller = new AbortController();
    job = controller;
    retireReview();
    welcome.hidden = true;
    prepareFollowups(current, text, audit);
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
        catalog = await read(signal);
        const fields = catalog.fields.map(({ id, label, type, current, options }) => ({ id, label, type, current, options }));
        payload = { fields, choices: catalog.choices, history: previous };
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
        errorReply(errors[result.error] || errors.provider, ['session', 'limit', 'size', 'quota'].includes(result.error) ? null : text);
        return;
      }
      message(result.reply, 'assistant', audit ? 'suggestions' : '');
      history = [...history, { role: 'assistant', text: result.reply }].slice(-8);
      if (catalog) renderResult(result, catalog, current, text);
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
  launcher.addEventListener('click', () => {
    if (!context() || panel.open) return;
    panel.show();
    launcher.tabIndex = -1;
    launcher.setAttribute('aria-hidden', 'true');
    fitViewport();
    byId('assistant-title').focus({ preventScroll: true });
    follow();
  });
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
  input.addEventListener('input', updateSend);
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  stop.addEventListener('click', () => job?.abort());

  return {
    activate() {
      const current = context();
      launcher.hidden = false;
      examples.replaceChildren();
      examples.append(promptAction(introduction, introduction));
      if (current?.access?.token) {
        examples.append(...promptsByStarter[current.starter].map(([label, , prompt]) => promptAction(label, prompt)));
      } else {
        examples.append(action('Open WordPress', () => { panel.close(); open('/wp-admin/'); }));
      }
      availability.textContent = current?.access?.mode === 'fixture' ? 'Local demo responses'
        : current?.access?.token ? '' : 'AI editing is offline';
      availability.hidden = !availability.textContent;
      updateSend();
    },
    close() { if (panel.open) panel.close(); },
    reset() {
      job?.abort();
      job = null;
      editing = false;
      retireReview();
      history = [];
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
      for (const button of log.querySelectorAll('.assistant-card button, [data-undo-receipt]')) button.disabled = true;
    },
  };
}
