(() => {
  'use strict';

  window.createBaggedElementorPreview = () => {
    const preview = document.getElementById('elementor-preview');
    const canvas = document.getElementById('elementor-preview-responsive-wrapper');
    if (!preview || !canvas) return null;
    const scope = window.location.pathname.split('/wp-admin/')[0] + '/';
    const controls = document.createElement('div');
    controls.className = 'bagged-editor-view-switch';
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', 'Elementor workspace view');
    controls.innerHTML = '<button type="button">Site preview</button><button type="button">Editing canvas</button>';
    const [siteButton, canvasButton] = controls.children;
    const pane = document.createElement('section');
    pane.className = 'bagged-editor-customer-view';
    pane.setAttribute('aria-label', 'Bagged site preview');
    pane.innerHTML = '<iframe title="Bagged site preview"></iframe><p class="bagged-editor-view-status" role="status" hidden></p><button type="button" class="bagged-editor-view-retry" hidden>Retry preview</button>';
    const [frame, status, retry] = pane.children;
    let customer = true;
    let address;
    let rendered;
    let currentId;
    let wasDirty = false;
    let timer;

    function showStatus(kind, label) {
      status.hidden = !label;
      status.dataset.state = kind;
      status.textContent = label;
      retry.hidden = kind !== 'error';
      pane.setAttribute('aria-busy', String(kind === 'loading'));
    }

    function load() {
      if (!customer || !address || address === rendered) return;
      rendered = address;
      clearTimeout(timer);
      showStatus('loading', 'Opening site preview…');
      frame.src = address;
      timer = window.setTimeout(() => {
        showStatus('error', 'The site preview is taking longer than expected.');
      }, 12_000);
    }

    function showView() {
      const visible = customer && Boolean(address);
      preview.toggleAttribute('data-bagged-customer-active', visible);
      preview.toggleAttribute('data-bagged-view-switch', Boolean(address));
      controls.hidden = !address;
      pane.hidden = !visible;
      canvas.inert = visible;
      siteButton.setAttribute('aria-pressed', String(visible));
      canvasButton.setAttribute('aria-pressed', String(!visible));
      load();
    }

    frame.addEventListener('load', () => {
      if (!rendered) return;
      clearTimeout(timer);
      showStatus('ready', '');
    });
    retry.addEventListener('click', () => { rendered = undefined; load(); });
    siteButton.addEventListener('click', () => { customer = true; showView(); });
    canvasButton.addEventListener('click', () => { customer = false; showView(); });
    controls.hidden = true;
    pane.hidden = true;
    preview.prepend(controls);
    preview.append(pane);

    return state => {
      const config = state.builder?.config;
      const raw = config?.baggedCustomerPreview && (state.status === 'publish'
        ? config.urls?.permalink || config.baggedCustomerPreview : config.baggedCustomerPreview);
      const url = raw && URL.canParse(raw) ? new URL(raw) : null;
      const next = url?.origin === window.location.origin && url.pathname.startsWith(scope) &&
        !url.pathname.slice(scope.length).startsWith('wp-admin/') ? url.href : undefined;
      const sameDocument = currentId === state.id;
      const saved = sameDocument && wasDirty && !state.dirty && !state.busy;
      wasDirty = sameDocument && state.busy ? wasDirty : state.dirty;
      currentId = state.id;
      if (next === address && !saved) return;
      address = next;
      rendered = undefined;
      showView();
    };
  };
})();
