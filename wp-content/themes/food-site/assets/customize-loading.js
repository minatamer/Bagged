(() => {
  const label = document.querySelector('.bagged-preview-refresh__label');
  if (!label) return;

  function announceRefresh() {
    const message = document.body.classList.contains('wp-customizer-unloading') ? label.dataset.message : '';
    if (label.textContent !== message) label.textContent = message;
  }

  new MutationObserver(announceRefresh).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  announceRefresh();
})();
