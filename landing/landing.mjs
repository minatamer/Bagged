const video = document.querySelector("#hero-film");
const control = document.querySelector(".film-control");
let visible = false;
let pausedByVisitor = false;

function reflectPlayback() {
  const playing = !video.paused;
  control.toggleAttribute("data-playing", playing);
  control.setAttribute("aria-label", playing ? "Pause demo video" : "Play demo video");
}

function syncPlayback() {
  if (visible && !document.hidden && !pausedByVisitor) {
    video.play().catch(reflectPlayback);
  } else {
    video.pause();
  }
}

control.addEventListener("click", () => {
  pausedByVisitor = !video.paused;
  syncPlayback();
});

video.addEventListener("play", reflectPlayback);
video.addEventListener("pause", reflectPlayback);
video.addEventListener("error", () => {
  video.hidden = true;
  control.hidden = true;
});
document.addEventListener("visibilitychange", syncPlayback);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  syncPlayback();
}, { threshold: 0 }).observe(video);
control.hidden = false;
