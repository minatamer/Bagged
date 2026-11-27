(() => {
  'use strict';

  const scope = window.baggedEditorTourScope;
  if (!scope?.origin || !Array.isArray(scope.shortcuts) || window.top === window) return;

  const nativeDialog = '.edit-post-welcome-guide, .editor-start-page-options__modal, .editor-start-template-options__modal';
  const blockTitle = '.wp-block-post-title[contenteditable], [aria-label="Add title"], #title';
  const canvasSwitch = '.bagged-editor-view-switch button:nth-of-type(2)';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const focusable = 'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [contenteditable="true"], [tabindex]';
  const safeVisit = value => typeof value === 'string' && /^[a-z\d-]{12,80}$/i.test(value);
  const wordPressPath = path => path.replace(/^\/scope:[^/]+(?=\/)/, '');

  function matchesScreen(path) {
    if (typeof path !== 'string' || !path.startsWith('/wp-admin/') || path.length > 1000) return false;
    const expected = URL.parse(path, location.origin);
    const current = new URL(location.href);
    if (expected?.origin !== current.origin || expected.pathname !== wordPressPath(current.pathname)) return false;
    const keys = ['post', 'post_type', 'action', 'page', 'section', 'menu', 'bagged_focus', 'autofocus[section]'];
    return keys.every(key => {
      const selected = expected.searchParams.get(key);
      if (selected === null) return true;
      const actual = current.searchParams.get(key);
      // The block editor accepts both /post.php?post=N and action=edit.
      return actual === selected || key === 'action' && selected === 'edit' && !actual;
    });
  }

  function visible(node) {
    return Boolean(node?.getClientRects().length && !node.closest('[hidden], [inert]') &&
      node.ownerDocument.defaultView.getComputedStyle(node).visibility === 'visible');
  }

  function find(root, selector) {
    return selector ? Array.from(root?.querySelectorAll(selector) || []).find(visible) : undefined;
  }

  function inFrame(selector, target) {
    const frame = find(document, selector);
    try {
      return find(frame?.contentDocument, target);
    } catch {
      return undefined;
    }
  }

  function customizerControl(...ids) {
    const customizer = window.wp?.customize;
    if (customizer?.previewer?.deferred?.active?.state?.() !== 'resolved') return undefined;
    for (const id of ids) {
      const node = customizer.control?.(id)?.container?.[0];
      if (visible(node)) return node;
    }
  }

  const step = (title, detail, target) => ({ title, detail, target });
  const native = (title, detail, ...selectors) => step(title, detail, () => {
    for (const selector of selectors) {
      const node = find(document, selector);
      if (node) return node;
    }
  });
  const canvasStep = step('Open the editing canvas',
    'Site preview shows what guests see. Select Editing canvas to work on individual headings, photos and other widgets.',
    () => find(document, canvasSwitch));
  const elementor = (title, detail, target) => [canvasStep, step(title, detail,
    () => inFrame('#elementor-preview-iframe', target))];

  function tourSteps(key) {
    const query = new URLSearchParams(location.search);
    const focus = query.get('bagged_focus');
    switch (key) {
      case 'settings':
        return [native('Name your business', 'Change Site Title to update the business name in your site header.', '#blogname')];
      case 'branding':
        return [step('Set your site identity', 'Choose a logo and add your tagline. Set a site icon for the browser tab.',
          () => customizerControl('custom_logo', 'blogdescription', 'site_icon'))];
      case 'new-page':
        return [step('Build a page', 'Choose a starting pattern if offered, or start blank. Add a title and content, then publish when guests should see the page.',
          () => inFrame('iframe[name="editor-canvas"]', blockTitle) || find(document, blockTitle))];
      case 'restaurant-kit':
        return [native('Add restaurant pages', 'Choose ready-made pages such as Catering or Visit. Open them from Manage pages to make them yours.',
          '#food-site-starter-pages + form input[name="restaurant_pages[]"]:not(:disabled), [aria-labelledby="food-site-starter-pages"] a[href*="post.php"]')];
      case 'seasonal-templates':
        return [native('Add seasonal pages', 'Choose a campaign or seasonal collection. Open the added pages in WordPress to update the copy and offers.',
          '#food-site-starter-pages + form input[name="restaurant_pages[]"]:not(:disabled), [aria-labelledby="food-site-starter-pages"] a[href*="post.php"]')];
      case 'pages':
        return [native('Find pages you can edit', 'Open a page title to edit it. The page list shows which pages are published and which are still drafts.',
          '.wp-list-table .row-title', 'a.page-title-action')];
      case 'media':
        return [native('Upload and manage media', 'Use Add Media File to upload photos. Select a file in the library to review its details or update its alt text.',
          'a.page-title-action', '#wp-media-grid .attachment')];
      case 'specials':
        return [native('Update your specials', 'Open an existing special to update the offer, or add a new one. Published specials appear on the storefront.',
          '.wp-list-table .row-title', 'a.page-title-action')];
      case 'reading':
        if (focus === 'homepage-setup') {
          return [native('Publish a page first', 'Create or publish a page here, then return to Set your homepage to use it at the storefront address.',
            '#bagged-setup-guidance a', '#bagged-setup-guidance')];
        }
        return [step('Set the storefront homepage', 'Choose A static page. Under Homepage, select the published page guests should see at your main site address.',
          () => find(document, '#page_on_front:not(:disabled)') || find(document, 'input[name="show_on_front"][value="page"]'))];
      case 'design':
        return [step('Style your storefront', 'Choose a homepage layout, color palette, fonts and header layout. The Customizer preview shows how they look together.',
          () => customizerControl('bagged_storefront_design[layout]'))];
      case 'navigation':
        if (focus === 'header-location') {
          return [native('Assign Primary navigation', 'Select the menu guests should see in the header, then save the location.', '#locations-primary')];
        }
        if (focus === 'header-create') {
          return [native('Create a header menu', 'Name your menu and assign it to Primary navigation. Publish pages to add them here, or use Custom Links.',
            '#menu-name', '#bagged-setup-guidance a')];
        }
        return [native('Edit the links in your header', 'Add published pages from the left. Move or rename menu items to change what guests see in the header.',
          '#menu-to-edit .menu-item', '#add-post-type-page', '#bagged-setup-guidance')];
      case 'home':
        return elementor('Edit the Bakery home page', 'Select the main heading in the canvas. Its Elementor controls let you change the headline, and you can select the photo to replace it.',
          '.elementor-widget-heading:has(h1)');
      case 'menu':
        return elementor('Update the food menu', 'Select a dish name or price in the canvas to update it in Elementor. Header links are edited separately in WordPress.',
          '.bagged-menu-item .elementor-widget-heading, .bagged-menu-item .bagged-price');
      case 'visit':
        return elementor('Update location and hours', 'Select the location or opening hours in the canvas. Edit the text in Elementor to keep these details current.',
          '.bagged-card .elementor-widget-text-editor');
      case 'about':
        return [step('Edit the Bakery story', 'Select the title or any text block in the WordPress editor to update the About page.',
          () => inFrame('iframe[name="editor-canvas"]', blockTitle) || find(document, blockTitle))];
      default:
        return [];
    }
  }

  function bounds(node) {
    if (!visible(node)) return null;
    const rect = node.getBoundingClientRect();
    const frame = node.ownerDocument.defaultView.frameElement;
    const offset = frame?.getBoundingClientRect();
    let { left, top, right, bottom } = rect;
    if (offset) {
      const scaleX = frame.clientWidth ? offset.width / frame.clientWidth : 1;
      const scaleY = frame.clientHeight ? offset.height / frame.clientHeight : 1;
      left = offset.left + left * scaleX;
      right = offset.left + right * scaleX;
      top = offset.top + top * scaleY;
      bottom = offset.top + bottom * scaleY;
      left = Math.max(left, offset.left);
      right = Math.min(right, offset.right);
      top = Math.max(top, offset.top);
      bottom = Math.min(bottom, offset.bottom);
    }
    return { left, top, right, bottom };
  }

  function help(steps, onReady, current, onNavigation) {
    const controller = new AbortController();
    const { signal } = controller;
    const card = document.createElement('section');
    card.className = 'bagged-editor-tour';
    card.setAttribute('aria-labelledby', 'bagged-editor-tour-title');
    card.innerHTML = `<h2 id="bagged-editor-tour-title"></h2><p id="bagged-editor-tour-detail"></p>
      <div class="bagged-editor-tour-actions">
        <button type="button" data-guide="back">Back</button>
        <button type="button" data-guide="dismiss" aria-describedby="bagged-editor-tour-detail">Dismiss</button>
        <button type="button" data-guide="next" aria-describedby="bagged-editor-tour-detail">Done</button>
      </div>`;
    const [heading, detail, actions] = card.children;
    const [back, dismiss, next] = actions.children;
    const outline = document.createElement('div');
    outline.className = 'bagged-editor-tour-outline';
    outline.setAttribute('aria-hidden', 'true');
    let index = 0;
    let target;
    let frame;
    let wait;
    let queued;
    let deadline;
    let opener;
    let announced = false;

    function place() {
      if (!current()) return onNavigation();
      if (card.hidden) return;
      const view = window.visualViewport;
      const margin = 12;
      const left = (view?.offsetLeft ?? 0) + margin;
      const top = (view?.offsetTop ?? 0) + margin;
      const right = left + (view?.width ?? document.documentElement.clientWidth) - margin * 2;
      const bottom = top + (view?.height ?? window.innerHeight) - margin * 2;
      const box = bounds(target);
      const anchor = box && box.right > left && box.left < right && box.bottom > top && box.top < bottom ? box : null;
      outline.hidden = !anchor;
      if (anchor) {
        const targetLeft = Math.max(anchor.left - 3, left - margin);
        const targetTop = Math.max(anchor.top - 3, top - margin);
        Object.assign(outline.style, { left: `${targetLeft}px`, top: `${targetTop}px`,
          width: `${Math.min(anchor.right + 3, right + margin) - targetLeft}px`,
          height: `${Math.min(anchor.bottom + 3, bottom + margin) - targetTop}px` });
      }
      card.style.maxHeight = `${Math.max(0, bottom - top)}px`;
      const { width, height } = card.getBoundingClientRect();
      let x = right - width;
      let y = bottom - height;
      if (anchor) {
        const gap = 10;
        if (anchor.right + width + gap <= right) {
          x = anchor.right + gap;
          y = anchor.top;
        } else if (anchor.left - width - gap >= left) {
          x = anchor.left - width - gap;
          y = anchor.top;
        } else if (anchor.bottom + height + gap <= bottom) {
          y = anchor.bottom + gap;
        } else if (anchor.top - height - gap >= top || anchor.top + anchor.bottom > top + bottom) {
          y = top;
        }
      }
      card.style.left = `${Math.max(left, Math.min(x, right - width))}px`;
      card.style.top = `${Math.max(top, Math.min(y, bottom - height))}px`;
      next.disabled = steps.length > 1 && index === 0 && find(document, canvasSwitch)?.getAttribute('aria-pressed') !== 'true';
    }

    function queuePlace() {
      if (!queued && !signal.aborted) queued = requestAnimationFrame(() => { queued = 0; place(); });
    }

    function showTarget(node) {
      target = node;
      card.hidden = false;
      heading.textContent = steps[index].title;
      detail.textContent = steps[index].detail + (target ? '' : ' The editor control isn’t ready. You can dismiss this guide and keep editing.');
      back.hidden = index === 0;
      next.textContent = index + 1 === steps.length ? 'Done' : 'Next';
      dismiss.hidden = index + 1 === steps.length;
      target?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
      frame = target?.ownerDocument.defaultView;
      if (frame && frame !== window) frame.addEventListener('scroll', queuePlace, { capture: true, passive: true, signal });
      place();
      if (signal.aborted) return;
      for (const running of card.getAnimations()) running.cancel();
      if (!reducedMotion.matches) {
        card.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
          { duration: 190, easing: 'cubic-bezier(.2,.75,.25,1)' });
      }
      (next.disabled ? dismiss : next).focus({ preventScroll: true });
      if (!announced) {
        announced = true;
        onReady(Boolean(target));
      }
    }

    function findTarget() {
      window.clearTimeout(wait);
      if (!current()) return onNavigation();
      if (find(document, nativeDialog)) {
        // The editor owns this modal. Wait for it before bringing focus to a guide.
        deadline = performance.now() + 8000;
        wait = window.setTimeout(findTarget, 125);
        return;
      }
      const node = steps[index].target();
      if (node || performance.now() >= deadline) showTarget(node);
      else wait = window.setTimeout(findTarget, 125);
    }

    function goTo(indexToShow) {
      frame?.removeEventListener('scroll', queuePlace, true);
      index = indexToShow;
      deadline = performance.now() + 8000;
      findTarget();
    }

    function close(focus) {
      if (signal.aborted) return;
      controller.abort();
      window.clearTimeout(wait);
      cancelAnimationFrame(queued);
      card.remove();
      outline.remove();
      if (focus) {
        const action = target?.matches(focusable) ? target : find(target, focusable);
        const returnTo = opener !== document.body && opener !== document.documentElement && visible(opener) ? opener : action;
        returnTo?.focus({ preventScroll: true });
      }
    }

    function start() {
      opener = document.activeElement;
      card.hidden = outline.hidden = true;
      document.body.append(card, outline);
      window.addEventListener('scroll', queuePlace, { capture: true, passive: true, signal });
      window.addEventListener('resize', queuePlace, { passive: true, signal });
      window.visualViewport?.addEventListener('resize', queuePlace, { passive: true, signal });
      window.visualViewport?.addEventListener('scroll', queuePlace, { passive: true, signal });
      document.addEventListener('click', queuePlace, { signal });
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && card.contains(document.activeElement)) {
          event.preventDefault();
          event.stopPropagation();
          dismiss.click();
        }
      }, { capture: true, signal });
      back.addEventListener('click', () => goTo(index - 1), { signal });
      next.addEventListener('click', () => index + 1 === steps.length ? dismiss.click() : goTo(index + 1), { signal });
      goTo(0);
    }

    return { start, close, dismiss };
  }

  let visit;
  function closeVisit() {
    if (!visit) return;
    visit.tour?.close(false);
    visit.replay.remove();
    visit = null;
  }

  window.addEventListener('pagehide', closeVisit);
  window.addEventListener('message', event => {
    if (event.source !== window.top || event.origin !== scope.origin) return;
    const { type, shortcut, path, visitId, auto } = event.data ?? {};
    if (!safeVisit(visitId)) return;
    if (type === 'bagged:editor-tour:close' && visit?.id === visitId) return closeVisit();
    const reply = event.ports[0];
    if (type !== 'bagged:editor-tour:open' || !reply) return;
    const steps = typeof auto === 'boolean' && scope.shortcuts.includes(shortcut) && matchesScreen(path) ? tourSteps(shortcut) : [];
    if (!steps.length) return reply.postMessage('unavailable');
    if (visit?.id === visitId) {
      reply.postMessage(visit.status);
      if (visit.status === 'accepted') visit.replies.add(reply);
      return;
    }
    closeVisit();
    reply.postMessage('accepted');
    const replay = document.createElement('button');
    replay.type = 'button';
    replay.className = 'bagged-editor-tour-replay';
    replay.textContent = 'Replay guidance';
    replay.hidden = auto;
    document.body.append(replay);
    const session = { id: visitId, replay, status: 'accepted', replies: new Set([reply]) };
    visit = session;
    const acknowledge = status => {
      session.status = status;
      for (const channel of session.replies) channel.postMessage(status);
      session.replies.clear();
    };
    function show() {
      if (!matchesScreen(path)) return closeVisit();
      replay.hidden = true;
      const tour = help(steps, hasTarget => acknowledge(hasTarget ? 'shown' : 'unavailable'), () => matchesScreen(path), closeVisit);
      session.tour = tour;
      tour.dismiss.addEventListener('click', () => {
        replay.hidden = false;
        tour.close(true);
        session.tour = null;
      }, { once: true });
      tour.start();
    }
    replay.addEventListener('click', show);
    if (auto) show();
    else acknowledge('available');
  });
})();
