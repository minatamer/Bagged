(() => {
  const rail = document.querySelector('.bagged-menu-rail');
  const categories = rail?.querySelector('nav');
  if (!categories || document.body.classList.contains('elementor-editor-active')) return;

  const entries = [];
  for (const section of document.querySelectorAll('.bagged-menu-group[id]')) {
    const label = section.querySelector('h2')?.textContent.trim();
    if (!label) continue;

    const control = document.createElement('button');
    control.type = 'button';
    control.textContent = label;
    control.dataset.scrollTo = section.id;
    control.setAttribute('aria-controls', section.id);
    entries.push({ section, control });
  }
  if (!entries.length) return;
  categories.replaceChildren(...entries.map(({ control }) => control));

  let current;
  let pending = false;
  function followReadingPosition() {
    pending = false;
    const anchorOffset = Number.parseFloat(getComputedStyle(entries[0].section).scrollMarginTop) || 0;
    const railEdge = Math.max(rail.getBoundingClientRect().bottom + 42, anchorOffset + 2);
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    const visible = entries.filter(({ section }) => section.getBoundingClientRect().top <= railEdge);
    const active = atEnd ? entries.at(-1) : visible.at(-1) || entries[0];
    if (active === current) return;

    current?.control.removeAttribute('aria-current');
    active.control.setAttribute('aria-current', 'location');
    current = active;
  }

  function trackPosition() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(followReadingPosition);
  }

  addEventListener('scroll', trackPosition, { passive: true });
  addEventListener('resize', trackPosition);
  addEventListener('pageshow', trackPosition);
  followReadingPosition();
})();
