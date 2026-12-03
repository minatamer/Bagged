(() => {
  'use strict';

  const scope = window.baggedEditorTourScope;
  if (!scope?.origin || !Array.isArray(scope.shortcuts) || window.top === window) return;

  const nativeDialog = '.edit-post-welcome-guide, .editor-start-page-options__modal, .editor-start-template-options__modal';
  const blockTitle = '.wp-block-post-title[contenteditable], [aria-label="Add title"], #title';
  const blockInserter = '.editor-document-tools__inserter-toggle, .block-editor-inserter__toggle';
  const blockSave = '.editor-post-publish-button, .editor-post-publish-panel__toggle, .editor-post-save-draft';
  const menuSubmit = '#save_menu_header, #save_menu_footer';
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
  const customize = (title, detail, control) => step(title, detail, () => customizerControl(control));
  const block = (title, detail, target) => step(title, detail,
    () => inFrame('iframe[name="editor-canvas"]', target) || find(document, target));
  const siteTitleDetail = 'Enter your business name in Site Title. It appears at the top and bottom of your site.';
  const taglineDetail = 'Enter a short line about your business. It appears at the bottom of your site, below the business name.';
  const siteIconDetail = 'The Site Icon is the small picture in your website’s own browser tab. It also appears in bookmarks.';
  const templates = (title, detail) => [
    native(title, detail, 'input[name="restaurant_pages[]"]:not(:disabled)',
      '[aria-labelledby="food-site-starter-pages"] a[href*="post.php"]', '#food-site-starter-pages'),
    native('Add the selected pages', 'This creates a page for each layout you selected. Open Manage pages to edit them or Preview my site to see the published pages.',
      '[aria-labelledby="food-site-starter-pages"] button[value="selected"]'),
  ];
  const elementor = (title, detail, target) => [
    native('Find the editing canvas', 'Switch to Editing canvas to select and change text, photos, or buttons on this page.', canvasSwitch),
    step(title, detail, () => inFrame('#elementor-preview-iframe', target)
      || find(document, '#elementor-panel-header-title') || find(document, canvasSwitch)),
    native('See how the page looks to guests', 'Save or publish your changes in Elementor, then switch to Site preview to see how the page looks in this copy of your site.',
      '.bagged-editor-view-switch button:first-of-type'),
  ];
  const bakeryBlocks = (page, detail) => [
    block(`Edit the ${page} page`, detail, blockTitle),
    native('Change the page content', 'Select a block to edit it, or use the plus button to add text, a photo, or a button.', blockInserter),
    native('Save and preview the page', `Save your changes, then open ${page} in Preview my site to see the result.`, blockSave),
  ];

  function tourSteps(key) {
    const query = new URLSearchParams(location.search);
    const focus = query.get('bagged_focus');
    const editingWithElementor = query.get('action') === 'elementor';
    switch (key) {
      case 'settings':
        return [
          native('Name your business', siteTitleDetail, '#blogname'),
          native('Add a tagline', taglineDetail, '#blogdescription'),
          native('Choose a browser-tab icon', `${siteIconDetail} For the picture beside your business name on the page, open Logo, tagline and site icon in the sidebar and choose Logo.`, '#choose-from-library-button', '.site-icon-section th'),
          ...(document.getElementById('WPLANG') ? [
            native('Choose the site language', 'Choose the language WordPress uses for buttons and built-in messages when a translation is available.', '#WPLANG'),
          ] : []),
          native('Set your timezone', 'Pick your local time zone so scheduled pages and Specials use the right date and time.', '#timezone_string'),
          native('Choose a date format', 'Pick how dates look on your site. The dates on your Specials use this format.', 'label:has(input[name="date_format"]:checked)', 'label:has(input[name="date_format"])'),
          native('Choose a time format', 'Pick how WordPress displays times, such as 2:30 pm or 14:30.', 'label:has(input[name="time_format"]:checked)', 'label:has(input[name="time_format"])'),
          native('Set the first day of the week', 'Choose the first day in WordPress calendars.', '#start_of_week'),
          native('Save and check your site', 'Save Changes applies these settings to your copy. Open Preview my site to see the business name and tagline on the page.', '#submit'),
        ];
      case 'branding':
        return [
          customize('Add your storefront logo', 'Choose the picture you want beside your business name at the top and bottom of your site.', 'custom_logo'),
          customize('Edit the site title', siteTitleDetail, 'blogname'),
          customize('Add a tagline', taglineDetail, 'blogdescription'),
          customize('Choose a browser-tab icon', `${siteIconDetail} Use Logo for the picture beside your business name on the page.`, 'site_icon'),
          native('Apply your changes', 'Publish applies these changes to your copy. Open Preview my site to check the logo, business name, and tagline on the page.', '#save'),
        ];
      case 'new-page':
        return [
          block('Give your page a title', 'The title is the name you’ll see in the WordPress Pages list and the page picker in Preview.', blockTitle),
          native('Add blocks or a pattern', 'Use the plus button to add text, photos, or buttons. A pattern puts a ready-made layout into the page you’re editing.', blockInserter),
          native('Save a draft or publish', 'Save a draft to keep working on it. Publish moves the page to the published list in Preview, where you can see it as a guest would.', blockSave),
        ];
      case 'restaurant-kit':
        return templates('Choose restaurant pages', 'Select the pages you want to add, such as Catering or Visit. Each comes with a ready-made layout you can edit.');
      case 'seasonal-templates':
        return templates('Choose seasonal pages', 'Select a ready-made page for an event or holiday. To add a single offer to the Specials listing, use Manage Specials.');
      case 'pages':
        return [
          native('Find a page to edit', 'Select a page title to open that page’s editor. The filters let you find published pages or drafts.', '.wp-list-table .row-title', '.subsubsub', 'a.page-title-action'),
          native('Start a new page', 'Add Page opens a new page in the editor. Use Restaurant page templates or Seasonal templates to start with a ready-made layout.', 'a.page-title-action'),
        ];
      case 'media':
        return [
          native('Add a picture to your library', 'Add Media File uploads a picture to the library so you can choose it later for your logo, your pages, or a dish.', 'a.page-title-action'),
          native('Describe an image for screen readers', 'Open an image and enter alternative text describing what it shows. Screen readers can read that description where the page uses it.', '#wp-media-grid .attachment', '.wp-list-table .row-title', '#wp-media-grid .attachments-browser', 'a.page-title-action'),
        ];
      case 'specials':
        return [
          native('Find a special to edit', 'Open an offer by its title. Changes to a published offer appear on its page and in the Specials listing.', '.wp-list-table .row-title', 'a.page-title-action'),
          native('Add a special', 'Give the offer a name and description. The featured image is the picture guests see with it. Publish the offer to add it to Specials in this copy.', 'a.page-title-action'),
        ];
      case 'reading':
        if (focus === 'homepage-setup') {
          return [
            native('Publish a page first', 'Your homepage is the first page guests see at your main site address. WordPress lets you choose from published pages.', '#bagged-setup-guidance a', '#bagged-setup-guidance'),
            native('Choose a draft or start a page', 'Open a draft or use Add Page. After publishing the page, return to Set your homepage to make it the first thing guests see.', '.wp-list-table .row-title', 'a.page-title-action'),
          ];
        }
        return [
          native('Show a page at your main site address', 'Choose A static page to show a page you pick when guests open your main site address.', 'input[name="show_on_front"][value="page"]'),
          native('Choose the homepage', 'Pick the page guests should see first from the Homepage list. Posts page chooses where a list of blog posts goes.', '#page_on_front'),
          native('Save and view Home', 'Use Save Changes, then select Home in Preview my site to see what guests will see.', '#submit'),
        ];
      case 'design':
        return [
          customize('Choose a homepage layout', 'Change how the main heading and photo are arranged. You’ll see the change on the blank Scratch preview and homepages built from the starter layout.', 'bagged_storefront_design[layout]'),
          customize('Choose a color palette', 'Pick a set of colors for the site’s background, text, links, and buttons.', 'bagged_storefront_design[palette]'),
          customize('Choose a font pairing', 'Pick the fonts the site uses for headings and regular text.', 'bagged_storefront_design[type]'),
          customize('Choose a navigation layout', 'Choose how the business name, logo, and links are arranged at the top of the site. Compact menu puts the links behind a Site menu button.', 'bagged_storefront_design[header]'),
          native('Apply the storefront design', 'Publish applies the design to your copy. Open Preview my site to see how the colors, fonts, and layout look together.', '#save'),
        ];
      case 'navigation':
        if (focus === 'reference-header-links' || focus === 'reference-footer-links') {
          return [
            native('Arrange the imported links', 'Change Navigation Label to rename a link. Drag links to reorder them or move them under a parent link.', '#menu-to-edit .menu-item', '#menu-name'),
            native('Save and preview', 'Save Menu updates this menu. Open Preview my site to try the links, including links to imported pages you can edit.', menuSubmit),
          ];
        }
        if (focus === 'header-location') {
          return [
            native('Choose which menu guests see', 'Pick a menu under Primary navigation. Its links appear at the top and bottom of the site.', '#locations-primary'),
            native('Save the menu location', 'Save Changes applies your menu choice. Reopen Edit header links when you want to change the links in that menu.', '#nav-menu-locations'),
          ];
        }
        if (focus === 'header-create') {
          return [
            native('Name your first menu', 'Menu Name helps you find this list of links in WordPress. Guests see the labels you give the individual links.', '#menu-name', '#bagged-setup-guidance a'),
            native('Create the menu', 'Create Menu gives you a list you can fill with links. Assign it to Primary navigation to show those links at the top and bottom of your site.', menuSubmit),
          ];
        }
        return [
          native('Add a link to your menu', 'Choose a published page to take guests there, or use Custom Links to enter a web address.', '#add-post-type-page .accordion-section-title', '#add-post-type-page', '#bagged-setup-guidance'),
          native('Arrange and name the links', 'Drag links into the order guests should see. Change Navigation Label to update the words they’ll click at the top and bottom of the site.', '#menu-to-edit .menu-item', '#menu-name'),
          native('Save and check your links', 'Save Menu applies the new labels and order. Open Preview my site to see the menu and try the links.', menuSubmit),
        ];
      case 'home':
        return editingWithElementor
          ? elementor('Edit the Bakery home page', 'Select the main heading or large opening photo in Editing canvas. Changes appear in the opening section of the Bakery’s Home page.', '.elementor-widget-heading:has(h1)')
          : bakeryBlocks('Home', 'Change the title or select a block to edit what guests see on the Bakery’s Home page.');
      case 'menu':
        return editingWithElementor
          ? elementor('Update the food menu', 'Select a dish name or price in Editing canvas to change what guests see on the food menu page. Use Edit header links for the links at the top of the site.', '.bagged-menu-item .elementor-widget-heading, .bagged-menu-item .bagged-price')
          : bakeryBlocks('Menu', 'Select a block to change the dishes or prices guests see on the Menu page. Use Edit header links to change the links at the top of the site.');
      case 'visit':
        return editingWithElementor
          ? elementor('Update location and hours', 'Select the address or opening hours in Editing canvas to change the information guests see on the Visit page.', '.bagged-card .elementor-widget-text-editor')
          : bakeryBlocks('Visit', 'Select a block to change the address or hours guests see on the Visit page.');
      case 'about':
        return editingWithElementor
          ? elementor('Edit the Bakery story', 'Select a heading or paragraph in Editing canvas to change the story guests read on the About page.', '.elementor-widget-heading, .elementor-widget-text-editor')
          : bakeryBlocks('About', 'Change the title at the top of About, or select a paragraph to change the story guests read below it.');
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

  function revealTourTarget(target) {
    function revealWithin(node, scroller, top, height) {
      const rect = node.getBoundingClientRect();
      if (rect.top < top + 12 || rect.bottom > top + height - 12) {
        const offset = rect.top - top - Math.max(12, (height - rect.height) / 2);
        scroller.scrollBy({ top: offset, behavior: 'instant' });
      }
    }

    for (let node = target; node;) {
      const { defaultView: view, scrollingElement: root } = node.ownerDocument;
      for (let container = node.parentElement; container && container !== root; container = container.parentElement) {
        if (container.scrollHeight > container.clientHeight &&
          /^(auto|scroll|hidden)$/.test(view.getComputedStyle(container).overflowY)) {
          revealWithin(node, container, container.getBoundingClientRect().top + container.clientTop, container.clientHeight);
        }
      }
      // The modal makes the target inert. Scroll its containers directly instead of asking it to scroll into view.
      revealWithin(node, view, 0, view.innerHeight);
      node = view === window ? null : view.frameElement;
    }
  }

  function help(steps, onReady, current, onNavigation, onVisibility) {
    const controller = new AbortController();
    const { signal } = controller;
    const scene = document.createElement('dialog');
    scene.className = 'bagged-editor-tour-scene';
    scene.setAttribute('aria-labelledby', 'bagged-editor-tour-title');
    scene.setAttribute('aria-describedby', 'bagged-editor-tour-detail');
    const card = document.createElement('section');
    card.className = 'bagged-editor-tour';
    card.innerHTML = `<p class="bagged-editor-tour-count"></p><div class="bagged-editor-tour-copy" aria-live="polite" aria-atomic="true">
        <h2 id="bagged-editor-tour-title"></h2><p id="bagged-editor-tour-detail"></p>
      </div>
      <div class="bagged-editor-tour-actions">
        <button type="button" data-guide="back">Back</button>
        <button type="button" data-guide="dismiss">Skip tour</button>
        <button type="button" data-guide="next">Done</button>
      </div>`;
    const [count, copy, actions] = card.children;
    const [heading, detail] = copy.children;
    const [back, dismiss, next] = actions.children;
    const shades = Array.from({ length: 4 }, () => {
      const shade = document.createElement('div');
      shade.className = 'bagged-editor-tour-shade';
      shade.setAttribute('aria-hidden', 'true');
      return shade;
    });
    const outline = document.createElement('div');
    outline.className = 'bagged-editor-tour-outline';
    outline.setAttribute('aria-hidden', 'true');
    scene.append(...shades, outline, card);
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
      if (!scene.open) return;
      const view = window.visualViewport;
      const margin = 12;
      const left = (view?.offsetLeft ?? 0) + margin;
      const top = (view?.offsetTop ?? 0) + margin;
      const right = left + (view?.width ?? document.documentElement.clientWidth) - margin * 2;
      const bottom = top + (view?.height ?? window.innerHeight) - margin * 2;
      const box = bounds(target);
      const anchor = box && box.right > left && box.left < right && box.bottom > top && box.top < bottom ? box : null;
      outline.hidden = !anchor;
      let bands = [[0, 0, scene.clientWidth, scene.clientHeight]];
      if (anchor) {
        const targetLeft = Math.max(0, anchor.left - 3);
        const targetTop = Math.max(0, anchor.top - 3);
        const targetRight = Math.min(scene.clientWidth, anchor.right + 3);
        const targetBottom = Math.min(scene.clientHeight, anchor.bottom + 3);
        Object.assign(outline.style, { left: `${targetLeft}px`, top: `${targetTop}px`,
          width: `${targetRight - targetLeft}px`, height: `${targetBottom - targetTop}px` });
        bands = [[0, 0, scene.clientWidth, targetTop], [0, targetTop, targetLeft, targetBottom],
          [targetRight, targetTop, scene.clientWidth, targetBottom], [0, targetBottom, scene.clientWidth, scene.clientHeight]];
      }
      shades.forEach((shade, index) => {
        const band = bands[index];
        shade.hidden = !band;
        if (!band) return;
        const [x, y, edge, base] = band;
        Object.assign(shade.style, { left: `${x}px`, top: `${y}px`, width: `${edge - x}px`, height: `${base - y}px` });
      });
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
        } else if (anchor.top - height - gap >= top) {
          y = anchor.top - height - gap;
        } else {
          const above = anchor.top - top - gap;
          const below = bottom - anchor.bottom - gap;
          const space = Math.max(above, below);
          if (space >= 132) card.style.maxHeight = `${space}px`;
          y = above >= below ? top : anchor.bottom + gap;
        }
      }
      card.style.left = `${Math.max(left, Math.min(x, right - width))}px`;
      card.style.top = `${Math.max(top, Math.min(y, bottom - card.offsetHeight))}px`;
    }

    function queuePlace() {
      if (!queued && !signal.aborted) queued = requestAnimationFrame(() => { queued = 0; place(); });
    }

    function showTarget(node) {
      target = node;
      count.hidden = steps.length === 1;
      count.textContent = `Step ${index + 1} of ${steps.length}`;
      heading.textContent = steps[index].title;
      detail.textContent = steps[index].detail + (target ? '' : ' This control is unavailable on this screen.');
      copy.scrollTop = 0;
      back.hidden = steps.length === 1;
      back.disabled = index === 0;
      next.disabled = false;
      next.textContent = index + 1 === steps.length ? 'Done' : 'Next';
      revealTourTarget(target);
      if (!scene.open) {
        document.documentElement.classList.add('bagged-editor-tour-open');
        scene.showModal();
        onVisibility(true);
      }
      frame = target?.ownerDocument.defaultView;
      if (frame && frame !== window) frame.addEventListener('scroll', queuePlace, { capture: true, passive: true, signal });
      place();
      if (signal.aborted) return;
      for (const running of card.getAnimations()) running.cancel();
      if (!reducedMotion.matches) {
        card.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
          { duration: 190, easing: 'cubic-bezier(.2,.75,.25,1)' });
      }
      next.focus({ preventScroll: true });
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
      if (scene.open) {
        // Keep Skip reachable while an editor control renders.
        next.disabled = back.disabled = true;
        detail.textContent = 'Finding the control for this step…';
        dismiss.focus({ preventScroll: true });
      }
      deadline = performance.now() + 8000;
      findTarget();
    }

    function close(focus) {
      if (signal.aborted) return;
      controller.abort();
      window.clearTimeout(wait);
      cancelAnimationFrame(queued);
      if (scene.open) {
        scene.close();
        document.documentElement.classList.remove('bagged-editor-tour-open');
        onVisibility(false);
      }
      scene.remove();
      if (focus) {
        const action = target?.matches(focusable) ? target : find(target, focusable);
        const returnTo = opener !== document.body && opener !== document.documentElement && visible(opener) ? opener : action;
        returnTo?.focus({ preventScroll: true });
      }
    }

    function start() {
      opener = document.activeElement;
      document.body.append(scene);
      window.addEventListener('scroll', queuePlace, { capture: true, passive: true, signal });
      window.addEventListener('resize', queuePlace, { passive: true, signal });
      window.visualViewport?.addEventListener('resize', queuePlace, { passive: true, signal });
      window.visualViewport?.addEventListener('scroll', queuePlace, { passive: true, signal });
      scene.addEventListener('cancel', event => {
        event.preventDefault();
        dismiss.click();
      }, { signal });
      for (const eventName of ['wheel', 'touchmove']) {
        scene.addEventListener(eventName, event => {
          if (!copy.contains(event.target)) event.preventDefault();
        }, { passive: false, signal });
      }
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
    visit.report(false, false);
    visit = null;
  }

  window.addEventListener('pagehide', closeVisit);
  window.addEventListener('message', event => {
    if (event.source !== window.top || event.origin !== scope.origin) return;
    const { type, shortcut, path, visitId, auto } = event.data ?? {};
    if (!safeVisit(visitId)) return;
    if (type === 'bagged:editor-tour:close' && visit?.id === visitId) return closeVisit();
    if (type === 'bagged:editor-tour:replay' && visit?.id === visitId) return visit.show();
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
    const report = (open, replayAvailable) => window.top.postMessage({
      type: 'bagged:editor-tour:state', visitId, open, replayAvailable,
    }, scope.origin);
    const session = { id: visitId, show, report, status: 'accepted', replies: new Set([reply]) };
    visit = session;
    const acknowledge = status => {
      session.status = status;
      for (const channel of session.replies) channel.postMessage(status);
      session.replies.clear();
    };
    function show() {
      if (!matchesScreen(path)) return closeVisit();
      if (session.tour) return;
      const tour = help(steps, hasTarget => acknowledge(hasTarget ? 'shown' : 'unavailable'), () => matchesScreen(path), closeVisit,
        open => { if (open) report(true, false); });
      session.tour = tour;
      tour.dismiss.addEventListener('click', () => {
        tour.close(true);
        session.tour = null;
        report(false, true);
      }, { once: true });
      tour.start();
    }
    if (auto) show();
    else {
      report(false, true);
      acknowledge('available');
    }
  });
})();
