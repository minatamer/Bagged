const tour = document.querySelector('[data-feature-tour]');
if (tour) {
  const navLinks = [...tour.querySelectorAll('.tour-nav a')];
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
    for (const [position, link] of navLinks.entries()) {
      if (position === index) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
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
    if (window.innerWidth === viewportWidth && window.innerHeight === viewportHeight) {
      anchoredChapter = null;
      const chapter = chapters[index];
      if (location.hash === `#${chapter.id}`) {
        const margin = Number.parseFloat(window.getComputedStyle(chapter).scrollMarginTop);
        if (Math.abs(chapter.getBoundingClientRect().top - margin) < 2) anchoredChapter = chapter;
      }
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
    if ((resized || modeChanged) && anchoredChapter && location.hash === `#${anchoredChapter.id}`) {
      anchoredChapter.scrollIntoView({ block: 'start' });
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
  window.addEventListener('hashchange', scheduleUpdate);
  placeScenes();

  if ('ResizeObserver' in window) {
    const sizes = new ResizeObserver(() => updateLayout());
    for (const element of [dock, layout, ...chapters]) sizes.observe(element);
  }
}
