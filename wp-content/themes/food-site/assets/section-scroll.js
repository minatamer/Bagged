(() => {
  const triggers = '[data-scroll-to], a[href^="#"]';
  const scrollKeys = ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ', 'Tab', 'Escape'];
  const root = document.scrollingElement || document.documentElement;
  let frame;

  function cancelScroll() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
  }

  function sectionId(control) {
    if (control.dataset.scrollTo) return control.dataset.scrollTo;
    try { return decodeURIComponent(control.getAttribute('href').slice(1)); }
    catch { return ''; }
  }

  function pixels(value) {
    return Number.parseFloat(value) || 0;
  }

  function destination(target, block) {
    const bounds = target.getBoundingClientRect();
    const targetStyle = getComputedStyle(target);
    const rootStyle = getComputedStyle(root);
    const top = pixels(targetStyle.scrollMarginTop) + pixels(rootStyle.scrollPaddingTop);
    const bottom = innerHeight - pixels(targetStyle.scrollMarginBottom) - pixels(rootStyle.scrollPaddingBottom);
    let delta = bounds.top - top;
    if (block === 'center') delta = (bounds.top + bounds.bottom - top - bottom) / 2;
    if (block === 'nearest' && bounds.top >= top) delta = Math.max(0, bounds.bottom - bottom);
    return Math.max(0, Math.min(scrollY + delta, root.scrollHeight - innerHeight));
  }

  function scrollToSection(target, { block = 'start', focus = true } = {}) {
    cancelScroll();
    const from = scrollY;
    const distance = Math.abs(destination(target, block) - from);
    function finish() {
      frame = undefined;
      if (focus) {
        if (target.tabIndex < 0 && !target.hasAttribute('tabindex')) target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
      target.dispatchEvent(new Event('bagged:scroll-complete', { bubbles: true }));
    }
    if (distance < 2) {
      finish();
      return;
    }

    const duration = Math.min(660, Math.max(360, distance * .45));
    const started = performance.now();
    function advance(now) {
      if (!target.getClientRects().length) return cancelScroll();
      const progress = Math.max(0, Math.min(1, (now - started) / duration));
      const eased = progress < .5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2;
      window.scrollTo({ top: from + (destination(target, block) - from) * eased, behavior: 'instant' });
      if (progress < 1) frame = requestAnimationFrame(advance);
      else finish();
    }
    frame = requestAnimationFrame(advance);
  }

  document.addEventListener('click', event => {
    const control = event.target.closest(triggers);
    if (!control || event.defaultPrevented || event.button !== 0) return;
    const target = document.getElementById(sectionId(control));
    if (!target) return;
    event.preventDefault();
    scrollToSection(target);
  });
  document.addEventListener('bagged:scroll-to', event => scrollToSection(event.target, event.detail));
  for (const input of ['wheel', 'touchstart', 'pointerdown']) addEventListener(input, cancelScroll, { passive: true });
  addEventListener('keydown', event => { if (scrollKeys.includes(event.key)) cancelScroll(); });
  addEventListener('pagehide', cancelScroll);

  if (location.hash) {
    const control = [...document.querySelectorAll(triggers)].find(trigger =>
      `#${encodeURIComponent(sectionId(trigger))}` === location.hash);
    const target = control && document.getElementById(sectionId(control));
    if (target) {
      history.replaceState(history.state, '', location.pathname + location.search);
      requestAnimationFrame(() => scrollToSection(target));
    }
  }
})();
