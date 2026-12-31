/* Smooth scrolling: Lenis (vendored at js/vendor/lenis.js as window.Lenis)
   smooths wheel input and programmatic scrolls over native scroll, so
   position: sticky, scrollspy, reveals, and scrollbars keep working. Wheel
   momentum runs on a fixed duration and smooth ease-out curve instead of an
   exponential lerp, so it glides without a stiff stop or a slow subpixel tail.
   Reduced motion skips Lenis entirely and jumps to endpoints; a live
   preference change tears the engine down or starts it again. */
"use strict";

var smoothScroll = null;
var smoothScrollPrefsBound = false;
var SMOOTH_SCROLL_WHEEL_DURATION = 0.7;
var SMOOTH_SCROLL_WHEEL_EASE = motionCubicBezier(MOTION_WHEEL_EASE);
var SMOOTH_SCROLL_EASE = motionCubicBezier(MOTION_SCROLL_EASE);

function smoothScrollAvailable() {
  return !!smoothScroll;
}

function createSmoothScroll() {
  if (smoothScroll || prefersReduced() || typeof window.Lenis !== "function")
    return;
  try {
    smoothScroll = new window.Lenis({
      autoRaf: true,
      duration: SMOOTH_SCROLL_WHEEL_DURATION,
      easing: SMOOTH_SCROLL_WHEEL_EASE,
      smoothWheel: true,
      syncTouch: false,
      anchors: false,
      autoResize: true,
      respectReducedMotion: true,
      smoothKeyboard: false,
    });
    window.__lenis = smoothScroll;
  } catch (error) {
    smoothScroll = null;
    window.__lenis = null;
  }
}

function destroySmoothScroll() {
  if (!smoothScroll) return;
  try {
    smoothScroll.destroy();
  } catch (error) {}
  smoothScroll = null;
  window.__lenis = null;
}

function initSmoothScroll() {
  if (!smoothScrollPrefsBound) {
    smoothScrollPrefsBound = true;
    if (reduceMotion) {
      var syncPreference = function () {
        if (prefersReduced()) destroySmoothScroll();
        else createSmoothScroll();
      };
      if (reduceMotion.addEventListener)
        reduceMotion.addEventListener("change", syncPreference);
      else if (reduceMotion.addListener)
        reduceMotion.addListener(syncPreference);
    }
  }
  if (!prefersReduced()) createSmoothScroll();
}

/* Jump without easing, syncing Lenis so it cannot carry on toward an old
   target after a route change or restored scroll position. */
function scrollInstant(top) {
  var y = Math.max(0, Number(top) || 0);
  if (smoothScroll) {
    /* Layout may have just changed (route swap, details, disclosure); Lenis
       clamps targets to its cached limit, so refresh dimensions first. */
    smoothScroll.resize();
    smoothScroll.reset();
    smoothScroll.scrollTo(y, { immediate: true, force: true });
    return;
  }
  window.scrollTo({ top: y, left: 0, behavior: "instant" });
}

/* Scroll offset for an element, honoring its CSS scroll-margin-top. */
function scrollTopForElement(target) {
  if (!target) return 0;
  var margin = parseFloat(window.getComputedStyle(target).scrollMarginTop) || 0;
  return Math.max(
    0,
    target.getBoundingClientRect().top + (window.scrollY || 0) - margin,
  );
}

function scrollToElementInstant(target) {
  if (!target) return;
  scrollInstant(scrollTopForElement(target));
}

/* Eased scroll to a y offset. options: duration in ms, easing, immediate,
   onComplete. Falls back to native smooth scrolling if Lenis is unavailable
   and jumps instantly for reduced motion. */
function scrollToY(top, options) {
  options = options || {};
  var y = Math.max(0, Number(top) || 0);
  if (options.immediate || prefersReduced()) {
    scrollInstant(y);
    if (options.onComplete) options.onComplete();
    return false;
  }
  if (!smoothScroll) {
    window.scrollTo({ top: y, left: 0, behavior: "smooth" });
    if (options.onComplete) options.onComplete();
    return false;
  }
  smoothScroll.resize();
  smoothScroll.scrollTo(y, {
    duration:
      typeof options.duration === "number" ? options.duration / 1000 : 0.78,
    easing: options.easing || SMOOTH_SCROLL_EASE,
    force: !!options.force,
    onComplete: options.onComplete,
  });
  return true;
}

/* Stop an in-flight eased glide where it is (keyboard/touch/history input,
   route changes). Wheel input is retargeted by Lenis itself. */
function cancelSmoothScroll() {
  if (smoothScroll && smoothScroll.isScrolling === "smooth")
    smoothScroll.reset();
}
