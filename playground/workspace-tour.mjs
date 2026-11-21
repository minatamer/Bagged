const sharedSteps = [
  { panel: 'preview', target: '#view-site', title: 'Check the customer view',
    detail: 'Preview my site opens the latest pages in your WordPress copy. Follow your navigation to see what a customer sees.' },
  { target: '#save-copy', title: 'Keep your work',
    detail: 'Save to this browser keeps your design, pages and photos here. You can resume this copy when you return.' },
];

const designStep = { panel: 'edit', target: '#design-layout-options', title: 'Choose your storefront design',
  detail: 'Pick a Home layout, then choose a palette, type and header. Apply design shows your Home preview.',
  button: 'Choose a layout', focus: '#layout-counter' };

const templateStep = { panel: 'edit', target: '#page-template', title: 'Start a page from a template',
  detail: 'Choose Home, Catering or Events to open an editable draft in WordPress. Publish it when it’s ready.',
  button: 'Choose a template', focus: '#page-template-choice' };

const stepsByStarter = {
  bakery: [
    { panel: 'edit', target: '#menu-edit', title: 'Change a menu price',
      detail: 'Pick a dish, enter a USD price and save. WordPress updates the Menu page in your copy.',
      button: 'Try a price edit', focus: '#menu-item' },
    designStep,
    { panel: 'edit', target: '#native-tools', title: 'Make the site your own',
      detail: 'Open the Menu in Elementor to change dishes, or use the WordPress tools here to manage pages and publish Specials.',
      button: 'Open Menu in Elementor', action: '[data-native="menu"]' },
    templateStep,
    ...sharedSteps,
  ],
  scratch: [
    { panel: 'edit', target: '#business-tools [data-native="settings"]', title: 'Name your business',
      detail: 'Set your business name in the WordPress Site Title field and save it. The name appears on your customer site.',
      button: 'Open site settings', action: '[data-native="settings"]' },
    templateStep,
    { panel: 'edit', target: '#business-tools', title: 'Set up your home and navigation',
      detail: 'Choose a published homepage in Reading settings. Use Arrange site navigation to give customers links to your pages.',
      button: 'Choose a homepage', action: '[data-native="reading"]' },
    designStep,
    ...sharedSteps,
  ],
};

function viewport() {
  const visual = window.visualViewport;
  const left = visual?.offsetLeft ?? 0;
  const top = visual?.offsetTop ?? 0;
  return { left, top, right: left + (visual?.width ?? document.documentElement.clientWidth),
    bottom: top + (visual?.height ?? window.innerHeight) };
}

const clamp = (number, low, high) => Math.max(low, Math.min(high, number));

function box(node, left, top, width, height) {
  Object.assign(node.style, {
    left: left + 'px', top: top + 'px', width: Math.max(0, width) + 'px',
    height: Math.max(0, height) + 'px',
  });
}

export function createWorkspaceTour({ onPanel } = {}) {
  const dialog = document.createElement('dialog');
  dialog.className = 'workspace-tour';
  dialog.setAttribute('aria-labelledby', 'workspace-tour-title');
  dialog.setAttribute('aria-describedby', 'workspace-tour-description');
  dialog.innerHTML = `
    <div class="workspace-tour-scene">
      <div class="workspace-tour-shade" aria-hidden="true"></div>
      <div class="workspace-tour-shade" aria-hidden="true"></div>
      <div class="workspace-tour-shade" aria-hidden="true"></div>
      <div class="workspace-tour-shade" aria-hidden="true"></div>
      <div class="workspace-tour-outline" aria-hidden="true"></div>
      <section class="workspace-tour-card">
        <p class="workspace-tour-count"></p>
        <div class="workspace-tour-copy" aria-live="polite" aria-atomic="true">
          <h2 id="workspace-tour-title"></h2>
          <p id="workspace-tour-description"></p>
        </div>
        <button class="workspace-tour-action button secondary" type="button" hidden></button>
        <div class="workspace-tour-controls">
          <button class="button tertiary" data-tour="back" type="button">Back</button>
          <button class="button tertiary" data-tour="skip" type="button">Skip tour</button>
          <button class="button primary" data-tour="next" type="button">Next</button>
        </div>
      </section>
    </div>`;
  document.body.append(dialog);

  const find = selector => dialog.querySelector(selector);
  const scene = find('.workspace-tour-scene');
  const shades = [...dialog.querySelectorAll('.workspace-tour-shade')];
  const outline = find('.workspace-tour-outline');
  const card = find('.workspace-tour-card');
  const next = find('[data-tour="next"]');
  const back = find('[data-tour="back"]');
  const skip = find('[data-tour="skip"]');
  const action = find('.workspace-tour-action');
  const count = find('.workspace-tour-count');
  const replayButton = document.querySelector('#replay-tour');
  const replayText = replayButton?.textContent;
  let starter, steps, index, opener, anchor, paused;
  let animations = [];
  let version = 0;
  let reflow = 0;
  let moving = false;

  function place(target = anchor) {
    const view = viewport();
    const margin = 12;
    card.style.maxWidth = Math.max(0, view.right - view.left - 2 * margin) + 'px';
    card.style.maxHeight = Math.max(0, view.bottom - view.top - 2 * margin) + 'px';
    const { width, height } = card.getBoundingClientRect();
    let x = view.left + (view.right - view.left - width) / 2;
    let y = view.top + (view.bottom - view.top - height) / 2;
    const bounds = target?.getBoundingClientRect();
    let hole = bounds && {
      left: Math.max(view.left + 2, bounds.left - 5), right: Math.min(view.right - 2, bounds.right + 5),
      top: Math.max(view.top + 2, bounds.top - 5), bottom: Math.min(view.bottom - 2, bounds.bottom + 5),
    };
    if (hole && (hole.right <= hole.left || hole.bottom <= hole.top)) hole = null;
    if (hole) {
      const gap = 13;
      if (hole.right + width + gap <= view.right - margin) {
        x = hole.right + gap;
        y = hole.top;
      } else if (hole.left - width - gap >= view.left + margin) {
        x = hole.left - width - gap;
        y = hole.top;
      } else if (hole.bottom + height + gap <= view.bottom - margin) {
        y = hole.bottom + gap;
      } else if (hole.top - height - gap >= view.top + margin) {
        y = hole.top - height - gap;
      } else {
        y = view.bottom - height - margin;
        hole.bottom = Math.min(hole.bottom, y - gap);
        if (hole.bottom <= hole.top) hole = null;
      }
    }
    card.style.left = clamp(x, view.left + margin, view.right - width - margin) + 'px';
    card.style.top = clamp(y, view.top + margin, view.bottom - height - margin) + 'px';
    outline.hidden = !hole;
    if (hole) {
      const height = hole.bottom - hole.top;
      box(outline, hole.left, hole.top, hole.right - hole.left, height);
      box(shades[0], view.left, view.top, view.right - view.left, hole.top - view.top);
      box(shades[1], view.left, hole.top, hole.left - view.left, height);
      box(shades[2], hole.right, hole.top, view.right - hole.right, height);
      box(shades[3], view.left, hole.bottom, view.right - view.left, view.bottom - hole.bottom);
    } else {
      box(shades[0], view.left, view.top, view.right - view.left, view.bottom - view.top);
      for (const shield of shades.slice(1)) box(shield, 0, 0, 0, 0);
    }
  }

  function queuePlace() {
    if (moving || reflow || !dialog.open) return;
    reflow = requestAnimationFrame(() => { reflow = 0; place(); });
  }

  const observer = new ResizeObserver(queuePlace);
  const viewportEvents = [['resize', window], ['scroll', window], ['resize', window.visualViewport], ['scroll', window.visualViewport]];

  function stopMotion() {
    for (const running of animations) running.cancel();
    animations = [];
  }

  function fade(from, to, duration) {
    if (to === 0) from = Number(getComputedStyle(scene).opacity);
    stopMotion();
    const timing = { duration, easing: 'cubic-bezier(.2,.75,.25,1)' };
    const fade = scene.animate([{ opacity: from }, { opacity: to }], { ...timing, fill: 'both' });
    animations.push(fade);
    if (to === 1) {
      const surface = card.getBoundingClientRect();
      const focus = outline.hidden ? null : outline.getBoundingClientRect();
      const x = focus ? Math.sign(focus.left + focus.width / 2 - surface.left - surface.width / 2) * 8 : 0;
      const y = focus ? Math.sign(focus.top + focus.height / 2 - surface.top - surface.height / 2) * 8 : 9;
      animations.push(card.animate([
        { transform: `translate(${x}px, ${y}px) scale(.975)` }, { transform: 'none' },
      ], timing));
      if (focus) animations.push(outline.animate([
        { transform: 'scale(.94,.89)', opacity: .62 }, { transform: 'scale(1)', opacity: 1 },
      ], timing));
    }
    return fade.finished.catch(() => {});
  }

  function targetSettled(target, visit) {
    if (!target) return Promise.resolve();
    const first = target.getBoundingClientRect();
    const view = viewport();
    if (first.top >= view.top + 10 && first.bottom <= view.bottom - 10) return Promise.resolve();
    target.dispatchEvent(new CustomEvent('bagged:scroll-to', { bubbles: true, detail: { block: 'center', focus: false } }));
    return new Promise(resolve => {
      const started = performance.now();
      let previous = first.top;
      let stable = 0;
      let changed = false;
      function frame(now) {
        const top = target.getBoundingClientRect().top;
        const still = Math.abs(previous - top) < .5;
        changed ||= !still;
        stable = still ? stable + 1 : 0;
        previous = top;
        if (visit !== version || now - started >= 850 || (stable >= 4 && (changed || now - started >= 120))) resolve();
        else requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }

  async function stepTo(stepIndex, first = false) {
    if (moving) return;
    const visit = ++version;
    moving = true;
    back.disabled = next.disabled = action.disabled = true;
    if (!first) await fade(1, 0, 140);
    if (visit !== version) return;

    index = stepIndex;
    const step = steps[index];
    if (step.panel) onPanel?.(step.panel);
    let target = document.querySelector(step.target);
    target?.closest('details')?.setAttribute('open', '');
    if ((!target || !target.getClientRects().length) && step.panel === 'preview') {
      target = document.querySelector('button[data-phone-view="preview"]');
    }
    anchor = target?.getClientRects().length ? target : null;
    dialog.dataset.tourView = 'step';
    count.hidden = back.hidden = false;
    count.textContent = 'Step ' + (index + 1) + ' of ' + steps.length;
    find('#workspace-tour-title').textContent = step.title;
    find('#workspace-tour-description').textContent = step.detail;
    next.textContent = index + 1 === steps.length ? 'Done' : 'Next';
    action.hidden = !step.button || !anchor;
    action.textContent = step.button || '';
    await targetSettled(anchor, visit);
    if (visit !== version) return;
    place();
    await fade(0, 1, 200);
    if (visit !== version) return;
    moving = false;
    back.disabled = index === 0;
    next.disabled = action.disabled = false;
    next.focus({ preventScroll: true });
  }

  function finish(restoreFocus = true) {
    if (!dialog.open) return;
    version++;
    moving = false;
    anchor = null;
    stopMotion();
    scene.style.opacity = '';
    cancelAnimationFrame(reflow);
    reflow = 0;
    observer.disconnect();
    for (const [event, target] of viewportEvents) target?.removeEventListener(event, queuePlace, true);
    dialog.close();
    if (restoreFocus) {
      const editTitle = document.querySelector('#edit-title');
      const visible = target => target && target !== document.body && target.getClientRects().length;
      const target = visible(opener) ? opener : visible(editTitle) ? editTitle : replayButton;
      target?.focus();
    }
  }

  function open(selected, resume = null) {
    if (dialog.open) return;
    starter = selected === 'scratch' ? 'scratch' : 'bakery';
    steps = stepsByStarter[starter];
    index = -1;
    opener = document.activeElement;
    dialog.dataset.tourView = 'welcome';
    count.hidden = back.hidden = action.hidden = true;
    next.disabled = false;
    find('#workspace-tour-title').textContent = starter === 'scratch' ? 'Make it your business' : 'Make the Bakery yours';
    find('#workspace-tour-description').textContent = starter === 'scratch'
      ? 'Name your site, build a page and apply a design in your own WordPress copy.'
      : 'Choose a design and try a real WordPress edit to see what changes on the customer site.';
    next.textContent = 'Start tour';
    dialog.showModal();
    observer.observe(card);
    for (const [event, target] of viewportEvents) target?.addEventListener(event, queuePlace, { capture: true, passive: true });
    place(null);
    if (resume !== null) {
      scene.style.opacity = '0';
      stepTo(resume, true);
    }
    else { fade(0, 1, 200); next.focus({ preventScroll: true }); }
  }

  function clearPause() {
    paused = null;
    if (replayButton && replayText) replayButton.textContent = replayText;
  }

  next.addEventListener('click', () => index + 1 === steps.length ? finish() : stepTo(index + 1));
  back.addEventListener('click', () => { if (index > 0) stepTo(index - 1); });
  skip.addEventListener('click', () => finish());
  dialog.addEventListener('cancel', event => { event.preventDefault(); finish(); });
  action.addEventListener('click', () => {
    const step = steps[index];
    const target = document.querySelector(step.action || step.focus);
    if (!target || target.disabled) return;
    paused = { starter, index: Math.min(index + 1, steps.length - 1) };
    if (replayButton) replayButton.textContent = 'Resume tour';
    finish(false);
    target.closest('details')?.setAttribute('open', '');
    target.focus();
    if (step.action) target.click();
  });

  return {
    welcome(selected) { clearPause(); open(selected); },
    replay(selected) {
      const resume = paused?.starter === selected ? paused.index : null;
      clearPause();
      open(selected, resume);
    },
    reset() { clearPause(); finish(false); },
  };
}
