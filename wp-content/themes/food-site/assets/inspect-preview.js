(() => {
  const token = document.querySelector('meta[name="bagged-inspect-token"]')?.content;
  const parentOrigin = document.querySelector('meta[name="bagged-inspect-parent"]')?.content;
  if (!/^[0-9a-f]{32}$/.test(token ?? '') || !parentOrigin || window.top === window) return;
  try {
    if (new URL(parentOrigin).origin !== parentOrigin) return;
  } catch {
    return;
  }

  const targetSelector = '[data-bagged-target]';
  const nativeFocusSelector = 'a[href], button, input, select, textarea, summary, [tabindex]';
  const editorKinds = {
    identity: { title: 'site title', tagline: 'tagline', logo: 'logo' },
    design: { header: 'header', layout: 'layout', palette: 'colors', fonts: 'fonts' },
    settings: { homepage: 'homepage settings' },
    post: {
      title: 'title', content: 'content', 'featured-image': 'featured image', excerpt: 'excerpt',
      date: 'date', image: 'image', price: 'price', link: 'link', button: 'button',
    },
  };
  const editorLabels = { navigation: 'Edit navigation', 'new-page': 'Add a page', specials: 'Edit specials' };
  const widgetIdPattern = /^[a-f0-9]{3,32}$/i;
  const validId = id => Number.isSafeInteger(id) && id > 0;
  const ownValue = (object, key) => Object.hasOwn(object, key) ? object[key] : undefined;

  function getTarget(element) {
    try {
      const target = JSON.parse(element.getAttribute('data-bagged-target'));
      const { kind, field, id, block, widget } = target;
      const label = ownValue(editorLabels, kind);
      if (label && (kind !== 'navigation' || id === undefined || validId(id))) {
        return { target, label: kind === 'navigation' && id ? 'Edit menu link' : label };
      }
      const fields = ownValue(editorKinds, kind);
      const fieldLabel = fields && ownValue(fields, field);
      if (!fieldLabel) return null;
      if (kind === 'post' && (!validId(id)
        || (block !== undefined && (typeof block !== 'string' || block.length > 160 || !/^\d+(?:\.\d+){0,15}$/.test(block)))
        || (widget !== undefined && (typeof widget !== 'string' || !widgetIdPattern.test(widget))))) return null;
      return { target, label: `Edit ${kind === 'post' && field === 'title' && widget ? 'heading' : fieldLabel}` };
    } catch {
      return null;
    }
  }

  function nativePostField(element, widget) {
    if (widget === 'theme-post-title') return 'title';
    if (widget === 'theme-post-excerpt') return 'excerpt';
    if (widget === 'theme-post-featured-image') return 'featured-image';
    if (widget === 'post-info' && element.querySelector('time, .elementor-post-info__item--type-date')) return 'date';
    return null;
  }

  function elementorField(element, widget) {
    if (widget === 'heading') return 'title';
    if (element.matches('.bagged-price')) return 'price';
    if (element.matches('.bagged-photo.elementor-widget') || ['image', 'image-box'].includes(widget)) return 'image';
    if (widget === 'button' || element.matches('.bagged-action')) return 'button';
    if (element.matches('.bagged-jump-links') || element.querySelector(':scope > .elementor-widget-container > .bagged-jump-links')) return 'link';
    return 'content';
  }

  function owningPost(element, elementorDocument) {
    const loopItem = element.closest('.e-loop-item');
    if (loopItem) {
      for (const value of loopItem.classList) {
        const id = /^e-loop-item-(\d+)$/.exec(value);
        if (id) return Number(id[1]);
      }
    }
    for (let ancestor = element.parentElement?.closest(targetSelector); ancestor; ancestor = ancestor.parentElement?.closest(targetSelector)) {
      const target = getTarget(ancestor)?.target;
      if (target?.kind === 'post' && !target.widget) return target.id;
    }
    const documentType = elementorDocument?.dataset.elementorType;
    if (documentType === 'wp-page' || documentType === 'wp-post') return Number(elementorDocument.dataset.elementorId);
    for (const value of document.body.classList) {
      const id = /^(?:postid|page-id)-(\d+)$/.exec(value);
      if (id) return Number(id[1]);
    }
    return null;
  }

  for (const element of document.querySelectorAll('.elementor-element[data-id]')) {
    if (element.hasAttribute('data-bagged-target')) continue;
    const elementorDocument = element.closest('[data-elementor-id]');
    const widgetType = element.dataset.widget_type?.split('.')[0];
    const nativeField = nativePostField(element, widgetType);
    if (nativeField) {
      const nativePost = owningPost(element, elementorDocument);
      if (validId(nativePost)) {
        element.dataset.baggedTarget = JSON.stringify({ kind: 'post', id: nativePost, field: nativeField });
      }
      continue;
    }
    const id = Number(elementorDocument?.dataset.elementorId);
    const widget = element.dataset.id;
    if (!validId(id) || !widgetIdPattern.test(widget ?? '')) continue;
    element.dataset.baggedTarget = JSON.stringify({ kind: 'post', id, field: elementorField(element, widgetType), widget });
  }

  function prepareTarget(element) {
    const entry = getTarget(element);
    if (!entry || element.closest('[hidden], [inert], [aria-hidden="true"]')) return;
    const hasNestedTarget = element.querySelector(targetSelector);
    if (!hasNestedTarget) element.classList.add('bagged-inspect-leaf');
    if (!element.matches(nativeFocusSelector)) {
      // Interactive children and more specific nested targets already give this area a keyboard entry.
      if (hasNestedTarget || element.querySelector(nativeFocusSelector)) return;
      element.tabIndex = 0;
    }
    element.setAttribute('aria-keyshortcuts', 'Enter Space');
    if (!element.hasAttribute('aria-description') && !element.hasAttribute('aria-describedby')) {
      element.setAttribute('aria-description', entry.label);
    }
  }
  for (const element of document.querySelectorAll(targetSelector)) prepareTarget(element);

  const dishDialog = 'dialog.bagged-dish[open]';
  const dishTrigger = '.bagged-menu-open';
  const dishControls = `${dishTrigger}, .bagged-dish-close`;
  const previewControls = `${dishControls}, .site-nav-disclosure > summary, .bagged-reference-submenu > summary`;
  const openDisclosures = 'details.bagged-reference-submenu[open], details.site-nav-disclosure[open]:not([data-reference-menu-inline])';

  document.addEventListener('click', event => {
    const trigger = event.target instanceof Element && event.target.closest(dishTrigger);
    const row = trigger && trigger.closest('.bagged-menu-item');
    const dialog = row && document.querySelector(dishDialog);
    if (!dialog) return;
    const fields = [
      ['.bagged-dish-category', row.closest('.bagged-menu-group')?.querySelector('h2')],
      ['#bagged-dish-name', row.querySelector('h3')],
      ['.bagged-dish-price', row.querySelector('.bagged-price')],
      ['.bagged-dish-description', row.querySelector('.bagged-description')],
      ['.bagged-dish-details', row.querySelector('.bagged-menu-description')],
      ['.bagged-dish-photo img', row.querySelector('.bagged-menu-details img')],
    ];
    for (const [selector, source] of fields) {
      const field = dialog.querySelector(selector);
      if (!field) continue;
      const target = source?.closest(targetSelector);
      if (target && getTarget(target)) {
        field.setAttribute('data-bagged-target', target.getAttribute('data-bagged-target'));
        field.removeAttribute('aria-description');
        prepareTarget(field);
      } else if (field.hasAttribute('data-bagged-target')) {
        for (const name of ['data-bagged-target', 'tabindex', 'aria-description', 'aria-keyshortcuts']) field.removeAttribute(name);
        field.classList.remove('bagged-inspect-leaf');
      }
    }
  });

  function inspectAt(node) {
    if (node instanceof Element && node.closest(previewControls)) return null;
    const element = node instanceof Element && node.closest(targetSelector);
    if (!element || element.closest('[hidden], [inert], [aria-hidden="true"]')) return null;
    const entry = getTarget(element);
    return entry && { element, ...entry };
  }

  function send(type, extra = {}) {
    window.top.postMessage({ type, token, ...extra }, parentOrigin);
  }

  const outline = document.createElement('div');
  outline.className = 'bagged-inspect-outline';
  outline.setAttribute('aria-hidden', 'true');
  outline.hidden = true;
  const label = document.createElement('span');
  outline.append(label);
  document.body.append(outline);

  let hovered;
  let focused;
  let useFocus = false;
  let scheduled = false;
  const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null;
  let outlinedElement;

  function draw() {
    scheduled = false;
    const entry = (useFocus && focused) || hovered || focused;
    const element = entry?.element;
    if (element !== outlinedElement) {
      resizeObserver?.disconnect();
      if (element) resizeObserver?.observe(element);
      outlinedElement = element;
    }
    if (!element?.isConnected) {
      outline.hidden = true;
      return;
    }

    const layer = element.closest('dialog[open]') || document.body;
    if (outline.parentElement !== layer) layer.append(outline);

    const rect = element.getBoundingClientRect();
    const left = Math.max(2, rect.left);
    const top = Math.max(2, rect.top);
    const right = Math.min(document.documentElement.clientWidth - 2, rect.right);
    const bottom = Math.min(window.innerHeight - 2, rect.bottom);
    outline.hidden = right <= left || bottom <= top;
    if (outline.hidden) return;
    outline.style.left = `${left}px`;
    outline.style.top = `${top}px`;
    outline.style.width = `${right - left}px`;
    outline.style.height = `${bottom - top}px`;
    outline.classList.toggle('is-inside', top < 32);
    outline.classList.toggle('is-end', document.documentElement.clientWidth - left < 180 && right > 180);
    label.textContent = entry.label;
  }

  function update() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(draw);
  }

  document.addEventListener('pointerover', event => {
    if (event.pointerType === 'touch') return;
    hovered = inspectAt(event.target);
    useFocus = false;
    update();
  });
  document.addEventListener('pointerout', event => {
    if (event.pointerType === 'touch') return;
    hovered = inspectAt(event.relatedTarget);
    update();
  });
  document.addEventListener('focusin', event => {
    focused = inspectAt(event.target);
    useFocus = true;
    update();
  });
  document.addEventListener('focusout', event => {
    focused = inspectAt(event.relatedTarget);
    update();
  });
  window.addEventListener('resize', update, { passive: true });
  document.addEventListener('scroll', update, { capture: true, passive: true });

  function edit(event, entry) {
    event.preventDefault();
    event.stopImmediatePropagation();
    send('bagged:inspect', { target: entry.target });
  }

  document.addEventListener('click', event => {
    if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const entry = inspectAt(event.target);
    if (entry) edit(event, entry);
  }, true);
  document.addEventListener('keydown', event => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'Escape') {
      if (document.querySelector(dishDialog) || event.target.closest?.(openDisclosures)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      send('bagged:inspect:exit');
      return;
    }
    if (event.key !== 'Enter' && event.key !== ' ') return;
    const entry = inspectAt(event.target);
    if (entry) edit(event, entry);
  }, true);
  send('bagged:inspect:ready');
})();
