/* Video resume: click-to-load privacy YouTube or native MP4, driven by VIDEO in data-site.js. */
"use strict";
/* ---------- Video resume (config-driven) ---------- */
function initVideo() {
  var media = $("#video-media");
  var watch = $("#video-watch");
  if (watch) watch.hidden = true;
  if (!media || typeof VIDEO === "undefined" || !VIDEO.url) return;
  if (VIDEO.type !== "mp4" && VIDEO.type !== "youtube") return;

  if (VIDEO.type === "mp4") {
    media.innerHTML =
      '<video controls preload="metadata" playsinline poster="assets/portrait.webp" aria-label="' +
      esc(VIDEO.title) +
      '"><source src="' +
      esc(VIDEO.url) +
      '" type="video/mp4">Your browser does not support embedded video. <a href="' +
      esc(VIDEO.url) +
      '">Download the video</a>.</video>';
    return;
  }

  if (VIDEO.type === "youtube") {
    var match = String(VIDEO.url).match(
      /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{6,})/,
    );
    var videoId = match ? match[1] : VIDEO.url;
    var watchUrl =
      "https://www.youtube.com/watch?v=" + encodeURIComponent(videoId);
    if (watch) {
      watch.href = watchUrl;
      watch.hidden = false;
    }
    var poster = $("#video-poster");
    if (!poster) return;
    var oldPlay = poster.querySelector(".vp-play");
    if (oldPlay) oldPlay.remove();
    var isFile = window.location.protocol === "file:";
    var control = document.createElement(isFile ? "a" : "button");
    control.className = "video-play-btn";
    var icon =
      '<span class="vp-play" aria-hidden="true"><svg viewBox="0 0 16 16" width="18" height="18" fill="currentColor"><path d="M4.5 2.8v10.4L13 8 4.5 2.8Z"/></svg></span>';
    if (isFile) {
      control.href = watchUrl;
      control.target = "_blank";
      control.rel = "noopener";
      control.setAttribute(
        "aria-label",
        "Watch video resume on YouTube (opens in a new tab)",
      );
      control.innerHTML = icon;
    } else {
      control.type = "button";
      control.setAttribute("aria-label", "Play video resume");
      control.innerHTML = icon;
      control.addEventListener("click", function () {
        media.innerHTML =
          '<iframe src="https://www.youtube-nocookie.com/embed/' +
          encodeURIComponent(videoId) +
          "?autoplay=1&rel=0" +
          '" title="' +
          esc(VIDEO.title) +
          '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>';
        var frame = media.querySelector("iframe");
        if (frame) frame.focus();
      });
    }
    poster.appendChild(control);
  }
}
