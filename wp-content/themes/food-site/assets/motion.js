(() => {
  const content = document.querySelector('#content');
  if (!content || !('IntersectionObserver' in window) ||
      document.body.classList.contains('elementor-editor-active')) return;

  for (const frame of content.querySelectorAll('.bagged-photo, .story-page .wp-block-image, .special-photo')) {
    const image = frame.querySelector('img');
    if (!image || image.complete) continue;
    frame.dataset.bakeryPhoto = 'pending';
    image.addEventListener('load', () => delete frame.dataset.bakeryPhoto, { once: true });
    image.addEventListener('error', () => { frame.dataset.bakeryPhoto = 'error'; }, { once: true });
  }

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
