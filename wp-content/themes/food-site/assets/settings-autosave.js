(function () {
  'use strict';

  const delay = 2200;
  const requestTimeout = 15_000;
  const ignored = ['_wpnonce', '_wp_http_referer', 'nav-menu-data', 'closedpostboxesnonce',
    'meta-box-order-nonce', 'update-nav-menu-nonce'];

  function formSource(screen) {
    const menu = screen === 'nav-menus.php';
    const form = document.querySelector(menu ? '#update-nav-menu, #menu-locations-wrap form' : 'form[action="options.php"]');
    if (!form || form.method !== 'post') return null;
    const url = new URL(form.getAttribute('action') || window.location.href, window.location.href);
    if (url.origin !== window.location.origin || !url.pathname.endsWith(menu ? '/wp-admin/nav-menus.php' : '/wp-admin/options.php')) return null;
    const allowed = new Set(window.baggedAutosaveFields);
    const locations = menu && form.id !== 'update-nav-menu';
    if (menu) url.search = locations ? '?action=locations' : '';
    const snapshot = () => {
      const data = new URLSearchParams(new FormData(form));
      for (const field of ignored) data.delete(field);
      if (menu && !locations) {
        // WordPress fills these UI-only selects after the form has already rendered.
        for (const field of [...data.keys()]) {
          if (/^menu-item-(?:parent|order)\[\d+\]$/.test(field)) data.delete(field);
        }
      }
      // Core ignores the custom textbox until its corresponding radio is selected.
      for (const field of ['date_format', 'time_format']) {
        if (data.get(field) !== '\\c\\u\\s\\t\\o\\m') data.delete(`${field}_custom`);
      }
      return data;
    };
    let baseline = snapshot();
    const suggestedFirstMenu = baseline.get('zero-menu-state') === 'true';
    const menuItem = ([field]) => field.startsWith('menu-item-');
    const signatureOf = data => suggestedFirstMenu
      ? new URLSearchParams([...data].filter(entry => !menuItem(entry)).concat([...data].filter(menuItem))).toString()
      : data.toString();
    if (suggestedFirstMenu) {
      window.jQuery?.(document).one('menu-item-added', () => {
        // Core seeds this menu asynchronously. Keep any changes to its name or settings pending.
        if (window.wpNavMenu?.menusChanged !== false) return;
        const settings = [...baseline].filter(entry => !menuItem(entry));
        baseline = new URLSearchParams(settings.concat([...snapshot()].filter(menuItem)));
      });
    }

    function read() {
      const data = snapshot();
      const signature = signatureOf(data);
      const fields = menu ? [] : [...new Set([...data.keys(), ...baseline.keys()])]
        .filter(key => data.get(key) !== baseline.get(key))
        .map(key => key === 'date_format_custom' || key === 'time_format_custom' ? key.slice(0, -7) : key);
      const dirty = menu ? signature !== signatureOf(baseline) : fields.length > 0;
      const manual = menu
        ? !locations && Number(data.get('menu')) <= 0
        : fields.some(key => !allowed.has(key));
      const incomplete = data.get('show_on_front') === 'page' && !Number(data.get('page_on_front'));
      return { signature, dirty, blocked: manual ? 'manual' : incomplete ? 'incomplete' : null, data, fields };
    }

    async function write(state) {
      if (!form.checkValidity()) return 'incomplete';
      let data = new URLSearchParams(new FormData(form));
      if (menu && !locations) {
        // Match the native Menu editor's submit handler and its input-limit workaround.
        let position = 0;
        for (const field of [...data.keys()]) {
          if (/^menu-item-position\[\d+\]$/.test(field)) data.set(field, String(++position));
        }
        data.delete('nav-menu-data');
        data.set('nav-menu-data', JSON.stringify([...data].map(([name, value]) => ({ name, value }))));
      } else if (!menu) {
        const fields = [...new Set(state.fields)];
        const names = new Set([...fields, ...fields.map(name => `${name}_custom`), 'option_page', 'action', '_wpnonce', '_wp_http_referer']);
        data = new URLSearchParams([...data].filter(([name]) => names.has(name)));
        data.set('bagged_autosave_fields', fields.join(','));
      }
      const response = await fetch(url, { method: 'POST', body: data, signal: AbortSignal.timeout(requestTimeout) });
      if (!response.ok) return 'retry';
      if (menu) {
        const result = new DOMParser().parseFromString(await response.text(), 'text/html');
        if (result.querySelector('#message.error, #message.notice-error') || !result.querySelector('#message.updated')) return 'retry';
      } else if (!(await response.json()).success) return 'retry';
      baseline = state.data;
      if (menu && window.wpNavMenu && !read().dirty) window.wpNavMenu.menusChanged = false;
      return 'saved';
    }

    return { form, read, write };
  }

  function customizerSource() {
    function read() {
      const api = window.wp?.customize;
      const saved = api?.state?.('saved');
      if (!saved || !api.previewer?.save) return null;
      return {
        dirty: !saved.get(),
        busy: api.state('saving').get(),
        blocked: !api.settings.theme.active || api.state('selectedChangesetStatus').get() !== 'publish' ? 'manual' : null,
        signature: JSON.stringify(api.dirtyValues({ unsaved: true })),
      };
    }

    async function write() {
      await window.wp.customize.previewer.save({ status: 'publish' });
      return 'saved';
    }

    return { read, write };
  }

  window.createBaggedSettingsAutosave = (screen) => {
    const source = screen === 'customize.php' ? customizerSource() : formSource(screen);
    if (!source) return null;
    let saving;
    let observed;
    let idleSince;
    let attempted;
    let error;
    let revision = 0;

    function read() {
      const state = source.read();
      return state && { ...state, busy: !!saving || !!state.busy, error, revision };
    }

    function start(state) {
      attempted = state.signature;
      error = undefined;
      saving = source.write(state).catch(() => 'retry').then(outcome => {
        if (outcome === 'saved') revision++;
        else error = outcome;
        return outcome;
      }).finally(() => { saving = undefined; });
      return saving;
    }

    const next = () => new Promise(resolve => window.setTimeout(resolve, 125));
    async function flush() {
      const deadline = Date.now() + requestTimeout;
      const initial = revision;
      while (Date.now() < deadline) {
        const state = read();
        if (!state) return { outcome: 'retry' };
        if (saving) {
          const result = await saving;
          if (result !== 'saved') return { outcome: result };
        } else if (state.busy) {
          await next();
        } else if (!state.dirty) {
          return { outcome: initial === revision ? 'clean' : 'saved' };
        } else if (state.blocked) {
          return { outcome: state.blocked };
        } else {
          const result = await start(state);
          if (result !== 'saved') return { outcome: result };
        }
      }
      return { outcome: 'retry' };
    }

    function autosave() {
      const state = read();
      if (!state) return;
      if (state.signature !== observed) {
        observed = state.signature;
        idleSince = Date.now();
        error = undefined;
        attempted = undefined;
      }
      if (!state.dirty || state.busy || state.blocked || attempted === observed || document.hidden) return;
      if (Date.now() - idleSince >= delay) void start(state);
    }

    source.form?.addEventListener('submit', event => {
      const state = read();
      if (!state?.dirty || state.blocked) return;
      event.preventDefault();
      void flush();
    });
    return { read, flush, autosave };
  };
})();
