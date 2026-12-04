(() => {
  if (document.body.classList.contains('elementor-editor-active')) return;
  const capture = window.baggedPortfolioCapture;

  const coverHeader = document.querySelector('body.home.bagged-layout-fullscreen > .site-header');
  if (coverHeader && 'ResizeObserver' in window) {
    const sizeHeader = () => document.body.style.setProperty('--cover-header-height', `${coverHeader.offsetHeight}px`);
    sizeHeader();
    new ResizeObserver(sizeHeader).observe(coverHeader);
  }

  const submenu = '.bagged-reference-submenu';
  const closeSubmenus = menu => {
    for (const group of menu.querySelectorAll(`${submenu}[open]`)) group.open = false;
  };

  for (const menu of document.querySelectorAll('details.site-nav-disclosure')) {
    const summary = menu.querySelector(':scope > summary');
    if (!summary) continue;
    const compact = menu.classList.contains('site-nav-disclosure-responsive') ? window.matchMedia('(max-width: 860px)') : null;
    if (capture && !compact) continue;
    if (compact) {
      const sync = () => {
        const active = document.activeElement;
        closeSubmenus(menu);
        menu.toggleAttribute('data-reference-menu-inline', !compact.matches);
        menu.open = !compact.matches;
        if (compact.matches && menu.contains(active)) summary.focus({ preventScroll: true });
        if (!compact.matches && active === summary) {
          menu.querySelector('.site-nav > li > a, .site-nav > li > details > summary')?.focus({ preventScroll: true });
        }
      };
      sync();
      if (!capture) compact.addEventListener('change', sync);
    }
    if (capture) continue;
    menu.addEventListener('toggle', () => { if (!menu.open) closeSubmenus(menu); });
    menu.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !menu.open || (compact && !compact.matches)) return;
      event.preventDefault();
      menu.open = false;
      summary.focus({ preventScroll: true });
    });
  }

  if (capture) return;

  const groups = [...document.querySelectorAll(submenu)];
  if (groups.length) {
    const fitDropdown = group => {
      group.style.removeProperty('--reference-submenu-shift');
      if (!group.open || !group.matches('[data-reference-menu-inline] .site-nav-reference > li > details')) return;
      const panel = group.querySelector(':scope > .sub-menu');
      if (!panel) return;
      const { left, right } = panel.getBoundingClientRect();
      const shift = Math.max(12 - left, Math.min(0, document.documentElement.clientWidth - 12 - right));
      if (shift) group.style.setProperty('--reference-submenu-shift', `${shift}px`);
    };

    for (const group of groups) {
      const summary = group.querySelector(':scope > summary');
      group.addEventListener('toggle', () => {
        if (!group.open) closeSubmenus(group);
        fitDropdown(group);
      });
      group.addEventListener('keydown', event => {
        if (event.key !== 'Escape' || !group.open) return;
        event.preventDefault();
        event.stopPropagation();
        group.open = false;
        summary.focus({ preventScroll: true });
      });
    }

    const closeOutside = event => {
      for (const group of groups) if (group.open && !group.contains(event.target)) group.open = false;
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    window.addEventListener('resize', () => groups.filter(group => group.open).forEach(fitDropdown), { passive: true });
  }

  const content = document.querySelector('#content');
  if (!content) return;
  const fixtureSource = /\/wp-content\/uploads\/(?:\d{4}\/\d{2}\/)?(country-sourdough|pear-and-almond|rosemary-focaccia|seeded-loaves)(?:-\d+x\d+)?\.jpg$/;
  const fixturePhotos = JSON.parse(document.querySelector('#bagged-fixture-photos')?.textContent || '{}');

  for (const frame of content.querySelectorAll('.bagged-photo, .story-page .wp-block-image, .special-photo')) {
    const image = frame.querySelector('img');
    if (!image || !(image.currentSrc || image.getAttribute('src')?.trim() || image.getAttribute('srcset')?.trim())) continue;

    let fallback;
    let retried = false;
    const photoIsReady = () => image.complete && image.naturalWidth > 0;
    function showLoadedPhoto() {
      delete frame.dataset.bakeryPhoto;
      fallback?.remove();
      fallback = undefined;
    }

    function showUnavailablePhoto() {
      if (photoIsReady()) {
        showLoadedPhoto();
        return;
      }
      const source = image.getAttribute('src')?.trim();
      const fixture = source?.match(fixtureSource)?.[1];
      if (!retried && fixture && fixturePhotos[fixture]) {
        retried = true;
        image.removeAttribute('srcset');
        image.removeAttribute('sizes');
        frame.dataset.bakeryPhoto = 'pending';
        image.src = fixturePhotos[fixture];
        return;
      }
      frame.dataset.bakeryPhoto = 'error';
      if (fallback) return;

      const description = (image.getAttribute('aria-label') || image.alt).trim();
      fallback = document.createElement('span');
      fallback.className = 'bakery-photo-fallback';
      fallback.textContent = 'Photo unavailable';
      fallback.setAttribute('role', 'img');
      fallback.setAttribute('aria-label', description ? `Photo unavailable. ${description}` : 'Photo unavailable');
      const link = image.closest('a');
      (link && frame.contains(link) ? link : frame).append(fallback);
      // A responsive source can finish decoding after a failed candidate reports an error.
      if (typeof image.decode === 'function') {
        const reconcile = () => { if (photoIsReady()) showLoadedPhoto(); };
        void image.decode().then(reconcile, reconcile);
      }
    }

    image.addEventListener('load', showLoadedPhoto);
    image.addEventListener('error', showUnavailablePhoto);
    if (!image.complete) frame.dataset.bakeryPhoto = 'pending';
    else if (image.naturalWidth === 0) showUnavailablePhoto();
  }

  if (!('IntersectionObserver' in window)) return;

  const photos = [
    '.bagged-favourite .bagged-photo img',
    '.bagged-visit .bagged-photo img',
    '.bagged-menu-category .bagged-photo img',
    '.prose .wp-block-image img',
    '.special-photo img',
  ].join(', ');
  const text = [
    '.bagged-favourites > :is(.bagged-eyebrow, .bagged-heading)',
    '.bagged-favourite > :is(.bagged-heading, .elementor-widget-text-editor)',
    '.bagged-callout-copy > :is(.bagged-eyebrow, .bagged-heading, .elementor-widget-text-editor)',
    '.bagged-stack:not(.bagged-menu-group, .bagged-favourites) > :is(.bagged-heading, .elementor-widget-text-editor)',
    '.bagged-visit-grid .bagged-card > :is(.bagged-heading, .elementor-widget-text-editor)',
    '.bagged-visit-grid > .bagged-note',
    '.bagged-menu-category > .bagged-heading',
    '.bagged-menu-item > :is(.bagged-heading, .bagged-description)',
    '.site-width.prose > :is(h2, h3, p:not(:first-of-type))',
    '.special-card .card-copy > p',
    '.special-detail .prose > :is(h2, h3, p)',
  ].join(', ');

  // Observe the text or image rather than a grid, focus target or menu anchor.
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const surface = entry.target;
      surface.dataset.bakeryReveal = surface.matches(photos) ? 'image' : 'text';
      observer.unobserve(surface);
    }
  }, { rootMargin: '0px 0px 12px' });

  for (const surface of content.querySelectorAll(`${photos}, ${text}`)) {
    observer.observe(surface);
  }
})();
