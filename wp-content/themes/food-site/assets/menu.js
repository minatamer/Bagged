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

(() => {
  if (document.body.classList.contains('elementor-editor-active') || typeof window.HTMLDialogElement?.prototype.showModal !== 'function') return;
  const rows = [...document.querySelectorAll('#content .bagged-menu-item')];
  if (!rows.length) return;

  const dialog = document.createElement('dialog');
  dialog.className = 'bagged-dish';
  dialog.setAttribute('aria-labelledby', 'bagged-dish-name');
  dialog.innerHTML = `
    <article class="bagged-dish-card">
      <div class="bagged-dish-photo" hidden></div>
      <div class="bagged-dish-copy">
        <p class="bagged-dish-category"></p>
        <h2 id="bagged-dish-name"></h2>
        <p class="bagged-dish-price"></p>
        <p class="bagged-dish-description"></p>
        <p class="bagged-dish-details"></p>
      </div>
    </article>
    <form method="dialog"><button class="bagged-dish-close" aria-label="Close item details" autofocus><span aria-hidden="true"></span></button></form>`;
  const find = selector => dialog.querySelector(selector);
  const photo = find('.bagged-dish-photo');
  const fixturePhotos = JSON.parse(document.querySelector('#bagged-fixture-photos')?.textContent || '{}');
  let opener;

  function copyText(selector, text) {
    const element = find(selector);
    element.textContent = text;
    element.hidden = !text;
  }

  function showPhoto(original) {
    photo.replaceChildren();
    const source = original?.getAttribute('src') || original?.currentSrc;
    photo.hidden = !source;
    if (!source) return;

    const image = new Image();
    const storedKey = source.match(/\/wp-content\/uploads\/(?:\d{4}\/\d{2}\/)?([a-z0-9-]+?)(?:-\d+x\d+)?\.jpg(?:[?#]|$)/i)?.[1];
    const fallback = fixturePhotos[storedKey];
    image.alt = original.alt;
    image.decoding = 'async';
    photo.dataset.loading = '';
    image.addEventListener('load', () => {
      if (photo.contains(image)) delete photo.dataset.loading;
    });
    image.addEventListener('error', () => {
      if (!photo.contains(image)) return;
      if (fallback && image.src !== fallback) image.src = fallback;
      else photo.hidden = true;
    });
    photo.append(image);
    image.src = source;
  }

  for (const row of rows) {
    const name = row.querySelector('h3')?.textContent.trim();
    if (!name) continue;
    const details = row.querySelector('.bagged-menu-details');
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'bagged-menu-open';
    trigger.setAttribute('aria-label', `View details for ${name}`);
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.addEventListener('click', () => {
      opener = trigger;
      const text = selector => row.querySelector(selector)?.textContent.trim() ?? '';
      const category = row.closest('.bagged-menu-group')?.querySelector('h2')?.textContent.trim();
      copyText('.bagged-dish-category', category ?? '');
      copyText('#bagged-dish-name', name);
      copyText('.bagged-dish-price', text('.bagged-price'));
      copyText('.bagged-dish-description', text('.bagged-description'));
      copyText('.bagged-dish-details', text('.bagged-menu-description'));
      showPhoto(details?.querySelector('img'));
      dialog.showModal();
      find('.bagged-dish-card').scrollTop = 0;
    });
    row.addEventListener('click', event => {
      if (!event.target.closest('button, a, input, select, textarea, label') && !window.getSelection()?.toString()) trigger.click();
    });
    if (details) details.hidden = true;
    row.append(trigger);
  }

  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    photo.replaceChildren();
    opener?.focus({ preventScroll: true });
  });
  document.body.append(dialog);
})();
