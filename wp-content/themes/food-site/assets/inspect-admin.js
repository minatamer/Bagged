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
  const settings = window.createBaggedSettingsAutosave?.(screen);
  let saving;
  let postSaveRevision = 0;

  function blockEditorChanged() {
    const data = window.wp?.data;
    const dirtyRecords = data?.select?.('core')?.__experimentalGetDirtyEntityRecords?.();
    return Array.isArray(dirtyRecords) ? dirtyRecords.length > 0 : data?.select?.('core/editor')?.isEditedPostDirty?.();
  }

  function nativeEditorState() {
    if (settings) return settings.read();
    if (isElementor) {
      const post = window.elementor?.documents?.getCurrent?.();
      if (!validId(post?.id) || !post.editor || !post.config?.status?.value) return null;
      const status = post.config.status.value;
      return {
        id: Number(post.id), dirty: Boolean(post.editor.isChanged), busy: Boolean(post.editor.isSaving),
        status, editedStatus: post.container?.settings?.get('post_status'), builder: post,
      };
    }
    const editor = window.wp?.data?.select?.('core/editor');
    const post = editor?.getCurrentPost?.();
    if (!validId(post?.id) || !post.status) return null;
    return {
      id: Number(post.id), dirty: blockEditorChanged(), busy: Boolean(editor.isSavingPost()),
      status: post.status, editedStatus: editor.getEditedPostAttribute('status'), editor,
      publicationChanged: ['date', 'date_gmt', 'password'].some(field =>
        (editor.getEditedPostAttribute(field) ?? '') !== (post[field] ?? '')),
    };
  }

  async function saveNativeEditor() {
    if (settings) return settings.flush();
    let state = nativeEditorState();
    const until = Date.now() + 12_000;
    while (state?.busy && Date.now() < until) {
      await new Promise(resolve => window.setTimeout(resolve, 125));
      state = nativeEditorState();
    }
    if (!state || state.busy) return { outcome: 'retry' };
    const { id, dirty, status, editedStatus, builder, editor, publicationChanged } = state;
    if (!dirty) return { outcome: 'clean', id };
    const draft = status === 'auto-draft';
    if (publicationChanged || (editedStatus !== status && !(draft && editedStatus === 'draft'))) return { outcome: 'visibility' };
    if (!['publish', 'draft', 'pending', 'auto-draft'].includes(status)) return { outcome: 'visibility' };
    if (builder) {
      // Elementor's default command publishes drafts. Update accepts the original status.
      await window.$e.run('document/save/update', { document: builder, status: draft ? 'draft' : status });
    } else {
      if (!editor.isEditedPostDirty() || !editor.isEditedPostSaveable() || editor.isPostSavingLocked?.()) {
        return { outcome: 'retry' };
      }
      const actions = window.wp.data.dispatch('core/editor');
      if (draft) actions.editPost({ status: 'draft' });
      await actions.savePost();
      if (editor.didPostSaveRequestFail()) return { outcome: 'retry' };
    }
    state = nativeEditorState();
    return state?.id === id && !state.dirty && !state.busy
      ? { outcome: 'saved', id } : { outcome: 'retry' };
  }

  function flushNativeEditor() {
    saving ??= Promise.resolve().then(saveNativeEditor)
      .catch(() => ({ outcome: 'retry' })).then(result => {
        if (!settings && result.outcome === 'saved') postSaveRevision++;
        return result;
      }).finally(() => { saving = undefined; });
    return saving;
  }

  function connectWorkspaceEditor(origin) {
    const syncPreview = isElementor ? window.createBaggedElementorPreview?.() : null;
    let previous;
    let revision = 0;
    let editorId;
    let quietUntil;
    let autoResult;
    let editCount = 0;
    const pause = 2200;

    function editorInput() {
      quietUntil = Date.now() + pause;
      autoResult = undefined;
      editCount++;
    }
    if (!settings) {
      document.addEventListener('input', editorInput, true);
      document.addEventListener('change', editorInput, true);
    }

    function autosavePost(state) {
      if (editorId !== state.id || !state.dirty) {
        editorId = state.id;
        quietUntil = undefined;
        autoResult = undefined;
      }
      if (!state.dirty || state.busy || saving) return;
      quietUntil ??= Date.now() + pause;
      if (Date.now() < quietUntil || autoResult) return;
      const edited = editCount;
      void flushNativeEditor().then(({ outcome }) => {
        if (editorId !== state.id || editCount !== edited || outcome === 'saved' || outcome === 'clean') return;
        const latest = nativeEditorState();
        if (latest?.id === state.id && latest.dirty) {
          autoResult = outcome;
          // Elementor leaves the modified flag set if a widget changes during save.
          // A new input gets its own quiet period and can be saved normally.
          if (latest.builder?.editor.isChangedDuringSave && outcome === 'retry') {
            autoResult = undefined;
            quietUntil = Date.now() + pause;
          }
        }
      });
    }

    const sendState = () => {
      settings?.autosave();
      const state = nativeEditorState();
      if (!state) return;
      syncPreview?.(state);
      if (!settings) autosavePost(state);
      const editorSaving = state.busy || Boolean(!settings && saving);
      const signature = `${state.id}:${state.dirty}:${editorSaving}:${state.error}:${state.blocked}:${state.revision}:${postSaveRevision}:${autoResult}`;
      if (signature === previous) return;
      previous = signature;
      const message = { type: 'bagged:editor:state', pending: Boolean(state.dirty || editorSaving) };
      if (settings) {
        message.settings = state.busy ? 'saving' : state.error || state.blocked || 'dirty';
        message.saved = state.revision > revision;
        revision = state.revision;
      } else {
        message.editor = editorSaving ? 'saving' : autoResult;
        message.saved = postSaveRevision > revision;
        revision = postSaveRevision;
      }
      window.top.postMessage(message, origin);
    };
    window.setInterval(sendState, 400);
  }

  function hideElementorActions() {
    const appBar = window.elementorV2?.editorAppBar;
    if (!appBar) return false;
    const hidden = { overwrite: true, props: { visible: false } };
    appBar.toolsMenu.registerToggleAction({ ...hidden, id: 'toggle-angie', priority: 2 });
    appBar.utilitiesMenu.registerAction({ ...hidden, id: 'document-preview-button', priority: 30 });
    appBar.documentOptionsMenu.registerAction({ ...hidden, id: 'document-view-page', priority: 50 });
    return true;
  }

  if (isElementor && window.baggedElementorWorkspace) {
    document.documentElement.setAttribute('data-bagged-elementor-workspace', '');
    if (!hideElementorActions()) window.addEventListener('load', hideElementorActions, { once: true });
  }

  if ((isPostEditor || settings) && window.top && window.top !== window) {
    const origin = window.baggedWorkspaceOrigin;
    window.addEventListener('message', (event) => {
      const reply = event.ports[0];
      if (event.source !== window.top || !reply) return;
      if (event.data === 'bagged:editor:pending-changes') {
        const state = settings?.read();
        const changed = settings ? Boolean(state?.dirty || state?.busy)
          : isElementor ? window.elementor?.saver?.isEditorChanged?.() : blockEditorChanged();
        if (typeof changed === 'boolean') reply.postMessage(changed);
      } else if (event.data === 'bagged:editor:save' && origin && event.origin === origin) {
        reply.postMessage('accepted');
        void flushNativeEditor().then(result => reply.postMessage(result));
      }
    });
    if (origin) connectWorkspaceEditor(origin);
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

  let linkEditorOpened;
  let linkSettingsOpened;
  function buttonLinkFocus(canvas, control) {
    const popover = find(document, '.block-editor-link-control') || find(canvas, '.block-editor-link-control');
    if (!popover) return false;
    const label = control === 'button-link-new-tab' ? 'Open in new tab' : 'Mark as nofollow';
    const translated = window.wp.i18n?.__(label) || label;
    const setting = [...popover.querySelectorAll('.block-editor-link-control__setting label')]
      .find(option => option.textContent.trim() === translated && option.control?.getClientRects().length);
    if (setting) return mark(setting, setting.control);
    const drawer = find(popover, '.block-editor-link-control__drawer-toggle[aria-expanded="false"]');
    if (drawer && !linkSettingsOpened) {
      linkSettingsOpened = true;
      drawer.click();
    } else if (!linkEditorOpened) {
      const edit = window.wp.i18n?.__('Edit link') || 'Edit link';
      const pencil = find(popover, `.block-editor-link-control__preview button[aria-label="${CSS.escape(edit)}"]`);
      if (pencil) {
        linkEditorOpened = true;
        pencil.click();
      }
    }
    return false;
  }

  let imageLinkOpened;
  let imageLinkSettingsOpened;
  const imageLinkSettings = {
    'image-link-new-tab': 'Open in new tab',
    'image-link-rel': 'Link relation',
    'image-link-class': 'Link CSS class',
  };
  function imageLinkFocus(canvas, control) {
    const label = window.wp.i18n?.__('Link') || 'Link';
    const selector = `.block-editor-block-toolbar button[aria-label="${CSS.escape(label)}"][aria-expanded]`;
    const toolbar = find(document, selector) || find(canvas, selector);
    if (!toolbar || control === 'image-link') return mark(toolbar);
    if (toolbar.getAttribute('aria-expanded') === 'true') {
      const popover = find(document, '.block-editor-url-popover') || find(canvas, '.block-editor-url-popover');
      if (!popover) return false;
      if (control === 'image-link-remove') return mark(findNamedControl(popover, 'button', 'Remove link'));
      const name = imageLinkSettings[control];
      const field = findNamedControl(popover, '.block-editor-url-popover__settings label', name);
      if (field?.control?.getClientRects().length) return mark(field, field.control);
      const settings = find(popover, '.block-editor-url-popover__settings-toggle[aria-expanded="false"]');
      if (settings && !imageLinkSettingsOpened) {
        imageLinkSettingsOpened = true;
        settings.click();
      }
      return false;
    }
    if (!imageLinkOpened) {
      imageLinkOpened = true;
      toolbar.click();
    }
    return false;
  }

  function findNamedControl(root, selector, name) {
    const label = window.wp.i18n?.__(name) || name;
    return Array.from(root?.querySelectorAll(selector) || []).find(control => control.getClientRects().length &&
      (control.getAttribute('aria-label') || control.textContent.trim()) === label);
  }

  function imageReplaceFocus(canvas, node) {
    const toolbar = '.block-editor-block-toolbar button[aria-haspopup="true"]:not(:disabled)';
    const replace = findNamedControl(document, toolbar, 'Replace') || findNamedControl(canvas, toolbar, 'Replace');
    const placeholder = find(node, '.block-editor-media-placeholder');
    return mark(replace || findNamedControl(placeholder, 'button:not(:disabled)', 'Media Library'));
  }

  let blockInspectorTabOpened;
  function blockInspectorFieldFocus(data, tabName, selector, label) {
    const settings = data.select('core/interface');
    if (settings?.getActiveComplementaryArea?.('core') !== 'edit-post/block') {
      data.dispatch('core/interface')?.enableComplementaryArea?.('core', 'edit-post/block');
      return false;
    }
    const inspector = find(document, '.block-editor-block-inspector');
    const field = findNamedControl(inspector, selector, label)?.control;
    if (field?.getClientRects().length) return !field.readOnly && !field.disabled && mark(field);
    const tab = findNamedControl(inspector, '.block-editor-block-inspector__tabs [role="tab"][aria-selected="false"]', tabName);
    if (tab && !blockInspectorTabOpened) {
      blockInspectorTabOpened = true;
      tab.click();
    }
    return false;
  }

  const listSettings = {
    'list-style': ['.components-select-control label', 'List style'],
    'list-start': ['.components-text-control label', 'Start value'],
    'list-reversed': ['.components-toggle-control label', 'Reverse order'],
  };

  function listFocus(data, canvas, control, ordered) {
    if (control !== 'list-mode' && ordered) return blockInspectorFieldFocus(data, 'Settings', ...listSettings[control]);
    const selector = '.block-editor-block-toolbar button[aria-label]:not(:disabled):not([aria-disabled="true"])';
    const label = control === 'list-mode' && !ordered ? 'Unordered' : 'Ordered';
    return mark(findNamedControl(document, selector, label) || findNamedControl(canvas, selector, label));
  }

  let publicationDisclosureOpened;
  function publicationFocus() {
    const date = target === 'date';
    const toggle = find(document, date ? '.editor-post-schedule__dialog-toggle' : '.editor-post-status__toggle');
    const expanded = toggle?.getAttribute('aria-expanded');
    if (expanded === 'true') {
      const field = date
        ? '.editor-post-schedule__dialog .block-editor-publish-date-time-picker .components-datetime__time-field-month select:not(:disabled)'
        : '.editor-change-status__content .editor-change-status__options input[type="radio"]:checked:not(:disabled)';
      return mark(find(document, field));
    }
    if (expanded === 'false' && !publicationDisclosureOpened) {
      publicationDisclosureOpened = true;
      toggle.click();
    }
    return false;
  }

  let blockSelectionStarted;
  let captionOpened;
  function postFocus() {
    const media = { 'media-title': '#title', 'media-alt': '#attachment_alt', 'media-caption': '#attachment_caption',
      'media-description': '#attachment_content' };
    if (Object.hasOwn(media, target)) {
      const richText = target === 'media-description'
        ? find(frameDocument(document.getElementById('attachment_content_ifr')), '#tinymce[contenteditable="true"]') : null;
      return mark(richText || find(document, media[target]));
    }
    const legacy = {
      title: '#title', content: '#content', 'featured-image': '#set-post-thumbnail', excerpt: '#excerpt', date: '.edit-timestamp',
      parent: '#parent_id', template: '#page_template',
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
      const canvas = editorCanvas();
      const control = target === 'block' ? param('bagged_control') : '';
      if (control === 'heading-level') {
        if (block.name !== 'core/heading' || blocks.getSelectedBlockClientId?.() !== block.clientId) return false;
        const label = window.wp.i18n?.__('Change level') || 'Change level';
        const selector = `.block-editor-block-toolbar button[aria-label="${CSS.escape(label)}"]`;
        return mark(find(document, selector) || find(canvas, selector));
      }
      if (control === 'button-link-new-tab' || control === 'button-link-nofollow') {
        return block.name === 'core/button' && blocks.getSelectedBlockClientId?.() === block.clientId && buttonLinkFocus(canvas, control);
      }
      if (control === 'image-link' || control === 'image-link-remove' || Object.hasOwn(imageLinkSettings, control)) {
        return block.name === 'core/image' && blocks.getSelectedBlockClientId?.() === block.clientId &&
          imageLinkFocus(canvas, control);
      }
      if (control === 'list-mode' || Object.hasOwn(listSettings, control)) {
        return block.name === 'core/list' && blocks.getSelectedBlockClientId?.() === block.clientId &&
          listFocus(data, canvas, control, block.attributes?.ordered === true);
      }
      const node = find(canvas, `[data-block="${CSS.escape(block.clientId)}"]`);
      if (control === 'image-replace' || control === 'image-alt') {
        if (block.name !== 'core/image' || blocks.getSelectedBlockClientId?.() !== block.clientId) return false;
        if (control === 'image-replace') return imageReplaceFocus(canvas, node);
        return blockInspectorFieldFocus(data, 'Content', '.components-textarea-control label', 'Alternative text');
      }
      if (control === 'image-caption' || control === 'image-caption-remove') {
        if (block.name !== 'core/image' || blocks.getSelectedBlockClientId?.() !== block.clientId) return false;
        const removing = control === 'image-caption-remove';
        const caption = find(node, 'figcaption[contenteditable="true"]');
        if (caption && !removing) return mark(caption);
        const label = removing ? window.wp.i18n?.__('Remove caption') || 'Remove caption' : window.wp.i18n?.__('Add caption') || 'Add caption';
        const selector = `.block-editor-block-toolbar button[aria-label="${CSS.escape(label)}"]`;
        const button = find(document, selector) || find(canvas, selector);
        if (removing) return mark(button);
        if (button && !captionOpened) {
          captionOpened = true;
          button.click();
        }
        return false;
      }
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
    if (target === 'date' || target === 'status') return publicationFocus();
    if (target === 'slug') return mark(find(document, '.editor-post-url__panel-toggle', '.editor-post-url__front-page-link'));
    if (target === 'parent' || target === 'template') {
      const parent = target === 'parent';
      const field = find(document, parent ? '.editor-page-attributes__parent input[role="combobox"]' : '.editor-post-template__dropdown select');
      if (field) return mark(field);
      const templateLabel = window.wp.i18n?.__('Template options') || 'Template options';
      const toggle = find(document, parent ? '.editor-post-parent__panel-toggle' : `button[aria-label="${CSS.escape(templateLabel)}"]`);
      if (toggle?.getAttribute('aria-expanded') === 'false') toggle.click();
      return false;
    }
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
      'site-icon': 'site_icon',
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

  function keyboardAccessibleAction(action) {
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

  function elementorStyleFocus(setting, option = '') {
    const match = /^(?:(align|width|space|height|object-fit|object-position|flex_(?:direction|justify_content|align_items)|_?(?:margin|padding)|typography_(?:font_size|line_height|letter_spacing|word_spacing))(?:_(tablet|mobile))?|title_color|header_size|text_color|button_text_color|opacity|caption_source|caption|typography_(?:font_family|font_weight|font_style|text_transform|text_decoration))$/.exec(setting);
    const linkOption = setting === 'link' && /^(?:is_external|nofollow)$/.test(option);
    if (!match && !linkOption) return () => false;
    const [, base, breakpoint] = match || [];
    const device = base ? breakpoint || 'desktop' : null;
    const typography = setting.startsWith('typography_');
    let requestedDevice = false;
    let typographyOpened = false;
    const opened = new WeakSet();

    function open(node) {
      if (node && !opened.has(node)) {
        opened.add(node);
        node.click();
      }
      return false;
    }

    return function (application, view, panel) {
      if (device) {
        const current = application.channels?.deviceMode?.request('currentMode');
        if (current !== device) {
          if (!requestedDevice && current && application.changeDeviceMode) {
            requestedDevice = true;
            application.changeDeviceMode(device);
          }
          return false;
        }
      }

      // Elementor registers each control under its actual tab and section.
      const definition = view.getControlModel?.(setting) || (base && view.getControlModel?.(base));
      const tab = definition?.get('tab');
      if (!['content', 'style', 'advanced', 'layout'].includes(tab)) return false;
      if (view.activeTab !== tab) return open(find(panel, `.elementor-panel-navigation-tab[data-tab="${tab}"]`));
      const section = definition.get('section');
      if (section && view.activeSection !== section) {
        return open(find(panel, `.elementor-control-${CSS.escape(section)} .elementor-panel-heading`));
      }

      const control = find(panel, `.elementor-control-${setting}`);
      if (typography) {
        const model = view.getControlModel?.('typography_typography');
        const popover = model && view.getControlViewByModel?.(model);
        if (!popover) return false;
        if (popover.getControlValue?.() !== 'custom' || popover.getGlobalKey?.()) {
          // Elementor's pencil can detach an inherited font. Leave that change to the owner.
          const group = find(panel, '.elementor-control-typography_typography');
          const pencil = find(group, '.elementor-control-popover-toggle-toggle-label');
          return pencil ? mark(group, keyboardAccessibleAction(pencil)) : false;
        }
        if (!control) {
          if (!typographyOpened && popover.reRoute) {
            typographyOpened = true;
            popover.reRoute(true);
          }
          return false;
        }
        const field = base ? find(control, '.elementor-slider-input input[data-setting="size"]:not(:disabled)')
          : find(control, '.select2-selection[tabindex]', `select[data-setting="${setting}"]:not(:disabled)`);
        return field ? mark(control, field) : false;
      }
      if (!control) {
        const inner = definition.get('inner_tab');
        return inner ? open(find(panel, `.elementor-control-${CSS.escape(inner)}:not(.e-tab-active) .elementor-panel-tab-heading`)) : false;
      }
      if (linkOption) {
        const field = find(control, `input[data-setting="${option}"]:not(:disabled)`);
        return field ? mark(control, field) : open(find(control, '.elementor-control-url-more'));
      }
      const field = find(control, `[data-setting="${setting}"]:not([type="hidden"]):not(:disabled)`,
        '.elementor-control-dimension input[data-setting="top"]:not(:disabled)',
        '.elementor-slider-input input:not(:disabled)', 'button.pcr-button, button.wp-color-result',
        '.elementor-choices [role="radio"][tabindex]');
      return mark(control, field || control);
    };
  }

  function elementorFocus() {
    const id = param('bagged_widget');
    const control = param('bagged_control');
    const imageCaption = target === 'image' && /^(?:caption_source|caption)$/.test(control);
    let controlFocus;
    if (target === 'elementor-style' || imageCaption) controlFocus = elementorStyleFocus(control);
    if (target === 'link' && control) controlFocus = elementorStyleFocus('link', control);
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

      const view = application.getPanelView?.()?.getCurrentPageView?.();
      const panel = view?.model?.id === id ? find(document, '#elementor-panel-page-editor') : null;
      if (!panel) return false;
      if (controlFocus) return controlFocus(application, view, panel);
      for (const setting of controls[target] || []) {
        const control = find(panel, `.elementor-control-${setting}`);
        if (!control) continue;
        const richText = find(frameDocument(control.querySelector('iframe')), 'body[contenteditable="true"]');
        const mediaAction = setting === 'image' && keyboardAccessibleAction(find(control,
          '.elementor-control-media__replace', '.elementor-control-media__content__upload-button'));
        const field = richText || mediaAction || find(control,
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
    const headerTargets = {
      'header-links': ['#menu-to-edit .menu-item .item-edit', '#add-post-type-page .accordion-section-title', '#menu-name'],
      'header-location': ['#locations-primary', '#menu-locations-wrap'],
      'header-create': ['#menu-name'],
    };
    if (Object.hasOwn(headerTargets, target)) return mark(find(document, ...headerTargets[target], '#bagged-setup-guidance'));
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
      const fields = {
        'date-format': ['input[name="date_format"]:checked:not(#date_format_custom_radio)', '#date_format_custom'],
        'time-format': ['input[name="time_format"]:checked:not(#time_format_custom_radio)', '#time_format_custom'],
        'week-start': ['#start_of_week'], timezone: ['#timezone_string'],
      };
      if (Object.hasOwn(fields, target)) return mark(find(document, ...fields[target]));
      return mark(find(document, target.endsWith('tagline') ? '#blogdescription' : '#blogname'));
    }
    if (screen === 'options-media.php') {
      const fields = {
        'thumbnail-width': '#thumbnail_size_w', 'thumbnail-height': '#thumbnail_size_h', 'thumbnail-crop': '#thumbnail_crop',
        'medium-width': '#medium_size_w', 'medium-height': '#medium_size_h', 'large-width': '#large_size_w', 'large-height': '#large_size_h',
        'upload-folders': '#uploads_use_yearmonth_folders',
      };
      return Object.hasOwn(fields, target) && mark(find(document, fields[target]));
    }
    if (screen === 'options-reading.php') {
      const fields = {
        'posts-per-page': ['#posts_per_page'], 'feed-items': ['#posts_per_rss'],
        'feed-content': ['input[name="rss_use_excerpt"]:checked', 'input[name="rss_use_excerpt"]'],
      };
      if (Object.hasOwn(fields, target)) return mark(find(document, ...fields[target]));
      return mark(find(document, '#page_on_front:not(:disabled)', 'input[name="show_on_front"][value="page"]', '#bagged-setup-guidance', '.wrap h1'));
    }
    if (target === 'homepage-setup') {
      const guidance = find(document, '#bagged-setup-guidance');
      const next = find(guidance, 'a[href]') || find(document, '#the-list .status-draft .row-title', '#the-list .status-pending .row-title');
      return mark(guidance, next || guidance);
    }
    const id = param('bagged_post');
    if (screen === 'edit.php' && target === 'page-order' && validId(id)) {
      const editor = window.inlineEditPost;
      if (editor?.type === 'page' && find(document, `#post-${id}`)) editor.edit(id);
      return mark(find(document, `#edit-${id} .inline-edit-menu-order-input`));
    }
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
