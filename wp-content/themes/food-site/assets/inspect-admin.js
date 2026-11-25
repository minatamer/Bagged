(function () {
  'use strict';

  const params = new URLSearchParams(window.location.search);
  const param = (name) => params.getAll(name).at(-1) || '';
  const target = param('bagged_focus');
  const screen = window.location.pathname.split('/').pop();
  const newPage = screen === 'post-new.php';
  const isPostEditor = screen === 'post.php' || newPage;
  const isElementor = screen === 'post.php' && param('action') === 'elementor';
  const pageChooser = '.editor-start-page-options__modal, .editor-start-template-options__modal';
  const welcomeGuide = '.edit-post-welcome-guide';
  const highlight = 'data-bagged-focus-highlight';
  const stylesheet = 'food-site-inspect-admin-css';
  const focusable = '[contenteditable="true"], input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled), a[href], [tabindex]';
  const validId = (value) => /^[1-9][0-9]{0,9}$/.test(value);

  if (isPostEditor && window.top && window.top !== window) {
    window.addEventListener('message', (event) => {
      const reply = event.ports[0];
      if (event.source !== window.top || event.data !== 'bagged:editor:pending-changes' || !reply) return;
      let changed;
      if (isElementor) {
        changed = window.elementor?.saver?.isEditorChanged?.();
      } else {
        const data = window.wp?.data;
        const dirtyRecords = data?.select?.('core')?.__experimentalGetDirtyEntityRecords?.();
        changed = Array.isArray(dirtyRecords) ? dirtyRecords.length > 0 : data?.select?.('core/editor')?.isEditedPostDirty?.();
      }
      if (typeof changed === 'boolean') reply.postMessage(changed);
    });
  }
  if (!target) return;

  function find(root, ...selectors) {
    for (const selector of selectors) {
      if (!selector) continue;
      const match = Array.from(root?.querySelectorAll(selector) || []).find((node) => node.getClientRects().length);
      if (match) return match;
    }
    return null;
  }

  function frameDocument(frame) {
    return frame?.contentDocument || null;
  }

  function mark(node, field = node) {
    if (!node || !field) return false;

    const owner = node.ownerDocument;
    const source = document.getElementById(stylesheet);
    if (owner !== document && source && !owner.getElementById(stylesheet)) {
      owner.head.append(source.cloneNode(true));
    }

    node.setAttribute(highlight, '');
    node.scrollIntoView({ block: 'center', inline: 'nearest' });
    const temporary = !field.matches(focusable) && !field.hasAttribute('tabindex');
    if (temporary) field.setAttribute('tabindex', '-1');
    field.focus({ preventScroll: true });
    window.setTimeout(() => {
      node.removeAttribute(highlight);
      if (temporary) field.removeAttribute('tabindex');
    }, 9500);
    return true;
  }

  function editorCanvas() {
    return frameDocument(document.querySelector('iframe[name="editor-canvas"]')) || document;
  }

  function blockAt(blocks, path) {
    let selected;
    for (const index of path) {
      selected = blocks?.[index];
      if (!selected) return null;
      blocks = selected.innerBlocks;
    }
    return selected;
  }

  let blockSelectionStarted;
  function postFocus() {
    const legacy = {
      title: '#title', content: '#content', 'featured-image': '#set-post-thumbnail', excerpt: '#excerpt', date: '.edit-timestamp',
    };
    const classic = find(document, legacy[target]);
    if (classic) return mark(classic);

    const data = window.wp?.data;
    const editor = data?.select('core/editor');
    const blocks = data?.select('core/block-editor');
    if (!editor?.getCurrentPostId?.() || !blocks) return false;

    if (['title', 'block', 'content'].includes(target) && editor.getEditorMode?.() === 'text') {
      data.dispatch('core/editor')?.switchEditorMode?.('visual');
      return false;
    }

    if (newPage && data.select('core/preferences')?.get('core', 'enableChoosePatternModal') && editor.isEditedPostEmpty?.()) {
      const core = data.select('core');
      if (core?.hasFinishedResolution && !core.hasFinishedResolution('getBlockPatterns', [])) return false;
    }

    if (target === 'title') return mark(find(editorCanvas(), '.editor-post-title__input[contenteditable="true"]', '.editor-post-title__input'));

    if (target === 'block' || target === 'content') {
      const rawPath = param('bagged_block');
      if (target === 'block' && !/^[0-9]{1,4}(\.[0-9]{1,4}){0,15}$/.test(rawPath)) return false;
      const block = blockAt(blocks.getBlocks(), target === 'block' ? rawPath.split('.').map(Number) : [0]);
      if (!block && target === 'content') {
        return mark(find(editorCanvas(), '.block-editor-default-block-appender [contenteditable="true"]', '.block-editor-writing-flow'));
      }
      if (!block) return false;
      if (!blockSelectionStarted) {
        data.dispatch('core/block-editor').selectBlock(block.clientId);
        blockSelectionStarted = Date.now();
      }
      const node = find(editorCanvas(), `[data-block="${CSS.escape(block.clientId)}"]`);
      if (node) return mark(node, find(node, '[contenteditable="true"]', focusable) || node);
      if (Date.now() - blockSelectionStarted < 1500) return false;
      const overview = find(document, '.editor-document-tools__document-overview-toggle');
      if (overview?.getAttribute('aria-expanded') === 'false') overview.click();
      return mark(find(document, `.editor-list-view-sidebar [data-block="${CSS.escape(block.clientId)}"] .block-editor-list-view-block-select-button`));
    }

    const settings = data.select('core/interface');
    if (settings?.getActiveComplementaryArea?.('core') !== 'edit-post/document') {
      data.dispatch('core/interface')?.enableComplementaryArea?.('core', 'edit-post/document');
      return false;
    }
    if (target === 'featured-image') {
      return mark(find(document, '.editor-post-featured-image__toggle', '.editor-post-featured-image__preview'));
    }
    if (target === 'date') return mark(find(document, '.editor-post-schedule__dialog-toggle'));
    if (target === 'excerpt') {
      const excerpt = find(document, '.editor-post-excerpt__textarea');
      if (excerpt) return mark(excerpt);
      const toggle = find(document, '.editor-post-excerpt__dropdown button[aria-expanded="false"]');
      if (toggle) toggle.click();
      const native = data.dispatch('core/editor');
      if (!toggle && editor.isEditorPanelEnabled?.('post-excerpt') && !editor.isEditorPanelOpened?.('post-excerpt')) {
        native?.toggleEditorPanelOpened?.('post-excerpt');
      }
    }
    return false;
  }

  function customizerFocus() {
    const controls = {
      title: 'blogname', 'site-title': 'blogname', tagline: 'blogdescription', 'site-tagline': 'blogdescription', logo: 'custom_logo', 'site-logo': 'custom_logo',
      layout: 'bagged_storefront_design[layout]', palette: 'bagged_storefront_design[palette]',
      fonts: 'bagged_storefront_design[type]', type: 'bagged_storefront_design[type]', header: 'bagged_storefront_design[header]',
    };
    const api = window.wp?.customize;
    const control = api?.control?.(controls[target]);
    const node = control?.container?.[0];
    if (!node || !api.previewer?.deferred?.active?.state || api.previewer.deferred.active.state() !== 'resolved') return false;
    control.focus({ completeCallback() {
      const field = find(node, 'input:checked', focusable);
      return mark(node, field || node);
    } });
    return true;
  }

  function imagePickerAction(control) {
    const action = find(control, '.elementor-control-media__replace', '.elementor-control-media__content__upload-button');
    if (!action || action.matches('button, a[href]')) return action;
    action.setAttribute('role', 'button');
    action.tabIndex = 0;
    action.addEventListener('keydown', event => {
      if (event.target !== action || event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return;
      event.preventDefault();
      action.click();
    });
    return action;
  }

  function elementorFocus() {
    const id = param('bagged_widget');
    const controls = {
      content: ['editor', 'title', 'text'],
      price: ['editor', 'price'],
      title: ['title', 'text'],
      image: ['image'],
      button: ['text'],
      link: ['link'],
    };
    let activatedAt;
    return function () {
      if (!/^[0-9a-f]{3,32}$/i.test(id)) return false;
      const application = window.elementor;
      const frame = frameDocument(document.getElementById('elementor-preview-iframe'));
      const canvas = find(frame, `.elementor-element[data-id="${id}"]`);
      if (!application?.loaded || !canvas) return false;

      if (!activatedAt) {
        if (!application.getPreviewView?.()?.children) return false;
        const utilities = window.$e?.components?.get('document')?.utils;
        const view = utilities?.findViewById(id);
        if (!view?.onEditRequest) return false;
        view.onEditRequest({ scrollIntoView: true });
        activatedAt = Date.now();
        return false;
      }

      const activeModel = application.getPanelView?.()?.getCurrentPageView?.()?.model;
      const panel = activeModel?.id === id ? find(document, '#elementor-panel-page-editor') : null;
      if (!panel) return false;
      for (const setting of controls[target] || []) {
        const control = find(panel, `.elementor-control-${setting}`);
        if (!control) continue;
        const richText = find(frameDocument(control.querySelector('iframe')), 'body[contenteditable="true"]');
        const field = richText || (setting === 'image' ? imagePickerAction(control) : null) || find(control,
          setting === 'image' ? '.elementor-control-media__content' : '',
          `[data-setting="${setting}"]:not([type="hidden"])`, '[data-setting="url"]', focusable);
        if (field) return mark(control, field);
        if (Date.now() - activatedAt > 1600) return mark(control);
      }
      if (Date.now() - activatedAt > 1800) return mark(canvas, find(canvas, '.elementor-editor-element-edit') || canvas);
      return false;
    };
  }

  let menuOpenedAt;
  function menusFocus() {
    const id = param('bagged_menu_item');
    if (validId(id)) {
      const item = document.getElementById(`menu-item-${id}`);
      const field = find(item, '.edit-menu-item-title');
      if (field) return mark(field);
      const disclosure = find(item, '.item-edit');
      if (disclosure && !menuOpenedAt && item.classList.contains('menu-item-edit-inactive') && window.wpNavMenu?.menuList) {
        disclosure.click();
        menuOpenedAt = Date.now();
      }
      if (disclosure && menuOpenedAt && Date.now() - menuOpenedAt > 1000) return mark(item, disclosure);
      return false;
    }
    const first = target === 'primary-location' ? '#locations-primary' : '#menu-name';
    return mark(find(document, first, '#menu-name', '#locations-primary', '#menu-settings-column'));
  }

  function settingsFocus() {
    if (screen === 'options-general.php') {
      return mark(find(document, target.endsWith('tagline') ? '#blogdescription' : '#blogname'));
    }
    if (screen === 'options-reading.php') {
      return mark(find(document, '#page_on_front:not(:disabled)', 'input[name="show_on_front"][value="page"]', '.wrap h1'));
    }
    const id = param('bagged_post');
    return mark(validId(id) ? find(document, `#post-${id} .row-title`) : find(document, '.page-title-action', '#post-search-input', '.wrap h1'));
  }

  function start() {
    const choose = screen === 'customize.php' ? customizerFocus
      : isElementor ? elementorFocus()
      : isPostEditor ? postFocus
      : screen === 'nav-menus.php' ? menusFocus : settingsFocus;
    let until = Date.now() + (isElementor ? 60000 : 22000);
    const listeners = new AbortController();
    const observed = new WeakSet();
    let finished = false;
    const onboardingOpen = () => (newPage || screen === 'post.php' && !isElementor) &&
      Boolean(find(document, welcomeGuide, newPage ? pageChooser : ''));
    function stop() {
      finished = true;
      listeners.abort();
    }
    function observe(owner) {
      if (!owner || observed.has(owner)) return;
      observed.add(owner);
      for (const type of ['pointerdown', 'keydown']) {
        owner.addEventListener(type, (event) => {
          if (event.isTrusted && !onboardingOpen()) stop();
        }, { capture: true, signal: listeners.signal });
      }
    }
    function attempt() {
      if (finished) return;
      observe(document);
      observe(editorCanvas());
      observe(frameDocument(document.getElementById('elementor-preview-iframe')));
      if (onboardingOpen()) {
        until = Date.now() + 22000;
        window.setTimeout(attempt, 250);
        return;
      }
      if (choose()) {
        stop();
        return;
      }
      if (Date.now() < until) {
        window.setTimeout(attempt, 125);
        return;
      }
      stop();
      const message = document.createElement('p');
      message.className = 'food-site-inspect-status';
      message.setAttribute('role', 'status');
      document.body.append(message);
      window.setTimeout(() => {
        message.textContent = 'The requested field could not be selected automatically. You can continue editing here.';
      }, 0);
      window.setTimeout(() => message.remove(), 9000);
    }
    attempt();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
}());
