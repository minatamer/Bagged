(() => {
  'use strict';

  const origin = window.baggedWorkspaceDialogOrigin;
  if (!origin || window.top === window) return;

  // WordPress media views use role=dialog without aria-modal.
  const dialogs = '.media-modal, [role="dialog"][aria-modal="true"], dialog:modal';
  let previous;
  let mediaTitleCount = 0;

  function report(force = false) {
    let open = false;
    for (const dialog of document.querySelectorAll(dialogs)) {
      if (dialog.closest('[hidden], [aria-hidden="true"], .bagged-editor-tour-scene') ||
          !dialog.getClientRects().length || window.getComputedStyle(dialog).visibility !== 'visible') continue;
      open = true;

      // WordPress keeps old picker frames with the same title ID in the document.
      if (dialog.getAttribute('aria-labelledby') !== 'media-frame-title') continue;
      const title = dialog.querySelector('[id="media-frame-title"]');
      if (!title) continue;
      title.id = `bagged-media-frame-title-${++mediaTitleCount}`;
      dialog.setAttribute('aria-labelledby', title.id);
    }
    if (previous === open && !force) return;
    previous = open;
    window.top.postMessage({ type: 'bagged:editor-dialog:state', open }, origin);
  }

  const observer = new MutationObserver(() => report());
  observer.observe(document.body, { subtree: true, childList: true, attributes: true,
    attributeFilter: ['open', 'hidden', 'aria-hidden', 'aria-modal', 'role', 'style', 'class'] });
  window.addEventListener('message', event => {
    if (event.source === window.top && event.origin === origin && event.data === 'bagged:editor-dialog:read') report(true);
  });
  window.addEventListener('pagehide', () => {
    if (!previous) return;
    previous = false;
    window.top.postMessage({ type: 'bagged:editor-dialog:state', open: false }, origin);
  });
  window.addEventListener('pageshow', () => report(true));
  report();
})();
