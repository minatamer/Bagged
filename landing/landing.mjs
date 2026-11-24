const video = document.querySelector("#hero-film");
let visible = false;

function syncPlayback() {
  if (visible && !document.hidden) {
    video.play().catch(() => {});
  } else {
    video.pause();
  }
}

video.addEventListener("error", () => {
  video.hidden = true;
});
document.addEventListener("visibilitychange", syncPlayback);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  syncPlayback();
}, { threshold: 0 }).observe(video);
