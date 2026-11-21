const tour = document.querySelector('[data-feature-tour]');
if (tour) {
  const navButtons = [...tour.querySelectorAll('.tour-nav button')];
  const chapters = [...tour.querySelectorAll('.tour-chapter')];
  const scenes = chapters.map(chapter => chapter.querySelector('[data-tour-scene]'));
  const layout = tour.querySelector('.tour-layout');
  const dock = tour.querySelector('.tour-dock');
  const stage = tour.querySelector('[data-tour-stage]');
  const stageContent = tour.querySelector('[data-tour-stage-content]');
  const desktop = window.matchMedia('(min-width: 940px) and (min-height: 580px)');
  let current = -1;
  let scrollProgress = -1;
  let pendingFrame = false;
  let anchoredChapter;
  let viewportWidth = window.innerWidth;
  let viewportHeight = window.innerHeight;

  const illustrations = 'IntersectionObserver' in window && new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting || desktop.matches) continue;
      entry.target.classList.add('is-illustrated');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.18 });

  function showChapter(index) {
    if (current === index) return;

    stage.dataset.direction = index < current ? 'back' : 'forward';
    for (const [position, button] of navButtons.entries()) {
      if (position === index) button.setAttribute('aria-current', 'location');
      else button.removeAttribute('aria-current');
    }
    if (desktop.matches) {
      for (const [position, scene] of scenes.entries()) {
        scene.hidden = position !== index;
        scene.classList.toggle('is-current', position === index);
      }
    }
    current = index;
  }

  function dockInset() {
    return Number.parseFloat(window.getComputedStyle(dock).top) || 0;
  }

  function updateAnchorOffsets() {
    const dockEnd = dockInset() + dock.offsetHeight;
    const layoutEnd = layout.getBoundingClientRect().bottom;
    for (const chapter of chapters) {
      const remaining = layoutEnd - chapter.getBoundingClientRect().top;
      // Stop the desktop jump before the preview reaches the end of its sticky track.
      const offset = desktop.matches ? Math.max(0, dockEnd - remaining + 1) : dockEnd + 10;
      chapter.style.setProperty('--tour-anchor-space', `${offset}px`);
    }
  }

  function updateFromScroll() {
    pendingFrame = false;
    const inset = dockInset();
    const dockHeight = dock.offsetHeight;
    const readingLine = Math.min(window.innerHeight * 0.47, inset + (desktop.matches ? dockHeight / 2 : dockHeight + 240));
    let index = 0;
    for (const [position, chapter] of chapters.entries()) {
      if (chapter.getBoundingClientRect().top <= readingLine) index = position;
    }
    showChapter(index);
    if (anchoredChapter && window.innerWidth === viewportWidth && window.innerHeight === viewportHeight) {
      const margin = Number.parseFloat(window.getComputedStyle(anchoredChapter).scrollMarginTop);
      if (Math.abs(anchoredChapter.getBoundingClientRect().top - margin) >= 2) anchoredChapter = null;
    }
    if (desktop.matches) {
      const bounds = layout.getBoundingClientRect();
      const travel = bounds.height - dockHeight;
      const progress = travel > 0 ? Math.max(0, Math.min(1, (inset - bounds.top) / travel)) : 0;
      if (scrollProgress !== progress) {
        scrollProgress = progress;
        dock.style.setProperty('--tour-scroll', String(progress));
      }
    }
  }

  function scheduleUpdate() {
    if (pendingFrame) return;
    pendingFrame = true;
    window.requestAnimationFrame(updateFromScroll);
  }

  function updateLayout(modeChanged = false) {
    const resized = window.innerWidth !== viewportWidth || window.innerHeight !== viewportHeight;
    viewportWidth = window.innerWidth;
    viewportHeight = window.innerHeight;
    updateAnchorOffsets();
    // Preserve an anchor across reflows while the visitor is still at that jump.
    if ((resized || modeChanged) && anchoredChapter) {
      anchoredChapter.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    scheduleUpdate();
  }

  function placeScenes() {
    illustrations?.disconnect?.();
    tour.classList.toggle('tour-enhanced', desktop.matches);
    stage.hidden = !desktop.matches;
    current = -1;

    for (const [index, scene] of scenes.entries()) {
      scene.classList.remove('is-current', 'is-illustrated');
      scene.hidden = desktop.matches;
      if (desktop.matches) stageContent.append(scene);
      else {
        chapters[index].append(scene);
        illustrations?.observe?.(scene);
      }
    }
    updateLayout(true);
  }

  desktop.addEventListener('change', placeScenes);
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', () => updateLayout());
  layout.addEventListener('bagged:scroll-complete', event => {
    if (chapters.includes(event.target)) anchoredChapter = event.target;
    scheduleUpdate();
  });
  placeScenes();

  if ('ResizeObserver' in window) {
    const sizes = new ResizeObserver(() => updateLayout());
    for (const element of [dock, layout, ...chapters]) sizes.observe(element);
  }

  const photoPicker = tour.querySelector('.tour-photo-picker');
  const photoOptions = [...photoPicker.querySelectorAll('button')];
  const previewImages = tour.querySelectorAll('[data-preview-image]');
  const feedback = photoPicker.querySelector('.tour-photo-feedback');
  let photoRequest = 0;

  async function choosePhoto(option) {
    if (option.hasAttribute('data-loading')) return;
    const request = ++photoRequest;
    for (const button of photoOptions) button.removeAttribute('data-loading');
    feedback.removeAttribute('data-error');
    feedback.textContent = '';
    if (option.getAttribute('aria-pressed') === 'true') return;

    option.setAttribute('data-loading', '');
    feedback.textContent = `Loading ${option.textContent}…`;
    const photo = new Image();
    photo.src = option.dataset.previewPhoto;
    try {
      await photo.decode();
      if (request !== photoRequest) return;
      for (const image of previewImages) {
        for (const animation of image.getAnimations?.() ?? []) animation.cancel();
        image.src = photo.src;
        image.animate?.([
          { opacity: .58, transform: 'scale(1.08)' },
          { opacity: 1, transform: 'none' },
        ], { duration: 360, easing: 'cubic-bezier(.19,.8,.3,1)' });
      }
      for (const button of photoOptions) button.setAttribute('aria-pressed', String(button === option));
      feedback.textContent = `${option.textContent} shown in both previews.`;
    } catch {
      if (request !== photoRequest) return;
      feedback.setAttribute('data-error', '');
      feedback.textContent = 'The photo could not load. Try again.';
    } finally {
      if (request === photoRequest) option.removeAttribute('data-loading');
    }
  }

  for (const option of photoOptions) option.addEventListener('click', () => choosePhoto(option));
  photoPicker.hidden = false;
}
