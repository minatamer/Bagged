const switcherStep = { panel: 'navigation', target: '#workspace-switcher', title: 'Edit and preview your site',
  detail: 'Use the editor to make changes. Switch to Preview my site to check published pages and saved drafts at different widths.' };

const designStep = { panel: 'navigation', target: '[data-native="design"]', title: 'Choose your storefront design',
  detail: 'Choose a layout, colors and type in the Customizer. Publish there to keep your design.' };

const pageStep = { panel: 'navigation', target: '[data-native="new-page"]', title: 'Create a page',
  detail: 'Add a page in the block editor, or use Restaurant page templates for ready-made pages. Seasonal templates has holiday menus, offers and seasonal collections.' };

const bakeryElementorStep = { panel: 'navigation', target: '[data-native="home"]', fallback: '[data-native="pages"]',
  title: 'Edit a Bakery heading in Elementor',
  detail: 'Open Edit Home page, switch to Editing canvas and select the large heading. Change its Title under Content. Bagged autosaves the edit and shows it in Site preview.' };

const scratchElementorStep = { panel: 'navigation', target: '[data-native="pages"]',
  title: 'Build a page in Elementor',
  detail: 'In Add a page, close Choose a pattern and choose Edit with Elementor. Switch to Editing canvas, add a Heading and replace its Title. Bagged saves the draft. Check it in Site preview or under Draft pages in Preview my site.' };

const assistantStep = { panel: 'assistant', target: '#assistant-launcher', title: 'Meet your AI assistant',
  detail: 'Ask Bagged to help with anything from menu prices to a storefront redesign. It can prepare edits for you to review, point you to the right control, or check what needs attention before launch.' };

const saveStep = { panel: 'navigation', target: '#save-copy', title: 'Keep your work',
  detail: 'Bagged autosaves supported edits as you work. Use Save to manually save your current copy to this browser. You can resume it here later.' };

const stepsByStarter = {
  bakery: [
    switcherStep, pageStep, bakeryElementorStep, designStep, assistantStep, saveStep,
    { title: 'Make the Bakery your own',
      detail: 'Start with your business name and branding, then update the sample menu, photos and details. Ask Bagged can guide you to the right controls or prepare edits for you to review.' },
  ],
  scratch: [
    switcherStep,
    { panel: 'navigation', target: '[data-native="settings"]', title: 'Name your business',
      detail: 'Change the Site Title in Settings.' },
    pageStep, scratchElementorStep,
    { panel: 'navigation', target: '[data-native="reading"]', title: 'Set your homepage',
      detail: 'Publish your Home page, then select it with Set your homepage. Use Edit header links to add pages to your navigation.' },
    designStep, assistantStep, saveStep,
    { title: 'Start with your business',
      detail: 'Give your site a name, add a logo for the storefront and choose an icon for the browser tab. Ask Bagged can help you set up each part of your site, one step at a time.' },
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

export function createWorkspaceTour({ onPanel, onComplete } = {}) {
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
        <div class="workspace-tour-controls">
          <button class="button secondary" data-tour="back" type="button">Back</button>
          <button class="button secondary" data-tour="skip" type="button">Skip tour</button>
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
  const count = find('.workspace-tour-count');
  let starter, steps, index, opener, anchor;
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
    const rail = target.closest('.workspace-nav-content');
    const bounds = rail?.getBoundingClientRect() || view;
    if (first.top >= bounds.top + 10 && first.bottom <= bounds.bottom - 10) return Promise.resolve();
    if (rail) {
      rail.scrollTo({
        top: rail.scrollTop + first.top + first.height / 2 - (bounds.top + bounds.bottom) / 2,
        behavior: 'smooth',
      });
    } else {
      target.dispatchEvent(new CustomEvent('bagged:scroll-to', { bubbles: true, detail: { block: 'center', focus: false } }));
    }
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

  async function stepTo(stepIndex) {
    if (moving) return;
    const visit = ++version;
    moving = true;
    back.disabled = next.disabled = true;
    await fade(1, 0, 140);
    if (visit !== version) return;

    index = stepIndex;
    const step = steps[index];
    const isFinal = index + 1 === steps.length;
    dialog.dataset.tourView = isFinal ? 'finish' : step.panel === 'assistant' ? 'assistant' : 'step';
    onPanel?.(step.panel);
    const primary = step.target && document.querySelector(step.target);
    const target = primary?.getClientRects().length ? primary : step.fallback && document.querySelector(step.fallback);
    anchor = target?.getClientRects().length ? target : null;
    count.hidden = back.hidden = false;
    count.textContent = 'Step ' + (index + 1) + ' of ' + steps.length;
    find('#workspace-tour-title').textContent = step.title;
    find('#workspace-tour-description').textContent = step.detail;
    next.textContent = isFinal ? 'Finish tour' : 'Next';
    await targetSettled(anchor, visit);
    if (visit !== version) return;
    place();
    await fade(0, 1, 200);
    if (visit !== version) return;
    moving = false;
    back.disabled = index === 0;
    next.disabled = false;
    next.focus({ preventScroll: true });
  }

  function finish(reason) {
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
    if (reason === 'done' && onComplete?.(starter)) return;
    if (reason !== 'reset') {
      const editTitle = document.querySelector('#edit-title');
      const visible = target => target && target !== document.body && target.getClientRects().length;
      const target = visible(opener) ? opener : visible(editTitle) ? editTitle : document.querySelector('#preview-title');
      target?.focus();
    }
  }

  function open(selected) {
    if (dialog.open) return;
    starter = selected === 'scratch' ? 'scratch' : 'bakery';
    steps = stepsByStarter[starter];
    index = -1;
    opener = document.activeElement;
    dialog.dataset.tourView = 'welcome';
    count.hidden = back.hidden = true;
    next.disabled = false;
    find('#workspace-tour-title').textContent = starter === 'scratch' ? 'Make it your business' : 'Make the Bakery yours';
    find('#workspace-tour-description').textContent = starter === 'scratch'
      ? 'Name your site, build a page and apply a design in your private copy.'
      : 'Edit the Bakery and see your changes on the customer site.';
    next.textContent = 'Start tour';
    dialog.showModal();
    observer.observe(card);
    for (const [event, target] of viewportEvents) target?.addEventListener(event, queuePlace, { capture: true, passive: true });
    place(null);
    fade(0, 1, 200);
    next.focus({ preventScroll: true });
  }

  next.addEventListener('click', () => index + 1 === steps.length ? finish('done') : stepTo(index + 1));
  back.addEventListener('click', () => { if (index > 0) stepTo(index - 1); });
  skip.addEventListener('click', () => finish('skip'));
  dialog.addEventListener('cancel', event => { event.preventDefault(); finish('escape'); });
  return {
    open,
    reset() { finish('reset'); },
  };
}
