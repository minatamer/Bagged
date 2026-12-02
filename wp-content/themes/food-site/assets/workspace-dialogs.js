(() => {
  'use strict';

  const origin = window.baggedWorkspaceDialogOrigin;
  if (!origin || window.top === window) return;

  // WordPress media views use role=dialog without aria-modal.
  const dialogs = '.media-modal, [role="dialog"][aria-modal="true"], dialog:modal';
  let previous;

  function report(force = false) {
    const open = Array.from(document.querySelectorAll(dialogs)).some(dialog =>
      !dialog.closest('[hidden], [aria-hidden="true"], .bagged-editor-tour-scene') &&
      dialog.getClientRects().length && window.getComputedStyle(dialog).visibility === 'visible');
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
