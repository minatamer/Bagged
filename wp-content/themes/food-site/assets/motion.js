(() => {
  if (document.body.classList.contains('elementor-editor-active')) return;

  for (const menu of document.querySelectorAll('details.site-nav-disclosure')) {
    const summary = menu.querySelector('summary');
    if (!summary) continue;
    menu.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !menu.open) return;
      event.preventDefault();
      menu.open = false;
      summary.focus({ preventScroll: true });
    });
  }

  const content = document.querySelector('#content');
  if (!content) return;

  for (const frame of content.querySelectorAll('.bagged-photo, .story-page .wp-block-image, .special-photo')) {
    const image = frame.querySelector('img');
    if (!image || !(image.currentSrc || image.getAttribute('src')?.trim() || image.getAttribute('srcset')?.trim())) continue;

    let fallback;
    function showLoadedPhoto() {
      delete frame.dataset.bakeryPhoto;
      fallback?.remove();
      fallback = undefined;
    }

    function showUnavailablePhoto() {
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
