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
  const link = event.target.closest?.("a[href]");
  if (!link) return;
  const url = new URL(link.href);
  const starter = url.searchParams.get("starter");
  if (url.origin !== location.origin || url.pathname !== "/demo/" || url.searchParams.get("new") !== "1" ||
      !["bakery", "scratch"].includes(starter)) return;
  try { sessionStorage.setItem("bagged-new-starter", starter); } catch { /* The chooser can still start a new copy. */ }
});
