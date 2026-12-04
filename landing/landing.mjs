import { rememberStarterIntent } from './starter-intent.mjs';

const video = document.querySelector("#hero-film");
let visible = false;

function syncPlayback() {
  if (visible && !document.hidden) {
    video.play().catch(() => {});
  } else {
    video.pause();
  }
}

if (video) {
  video.addEventListener("error", () => {
    video.hidden = true;
  });
  document.addEventListener("visibilitychange", syncPlayback);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  }, { threshold: 0 }).observe(video);
}

document.addEventListener("click", event => {
  if (!event.isTrusted || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest?.("a[data-demo-starter][href='/demo']");
  if (!link) return;
  if (link.target && link.target.toLowerCase() !== '_self') return;
  rememberStarterIntent(link.dataset.demoStarter);
});
