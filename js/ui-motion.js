/* Motion manager: every JS-driven animation on the site runs through Motion
   (motion.dev), bundled with esbuild into js/vendor/motion.js as a classic
   script that exposes window.Motion — no ES modules, no third-party requests,
   works over file://. Reduced motion skips every animation and jumps straight
   to the end state; Motion-written inline styles are cleared once an animation
   settles so CSS end states stay the single source of truth. */
"use strict";

var Motion = window.Motion || null;

/* Same curve as the CSS --ease token (css/01-tokens.css). */
var MOTION_EASE = [0.22, 0.61, 0.36, 1];
/* Scroll reveals breathe on a gentler ease-out curve. */
var MOTION_REVEAL_EASE = [0.25, 0.46, 0.45, 0.94];
/* Hero copy leads the reveal; section entries keep the longer cadence. */
var MOTION_HERO_REVEAL_DURATION = 0.9;
var MOTION_REVEAL_DURATION = 1.15;
/* Anchor scrolling eases in and out for a calm, even glide. */
var MOTION_SCROLL_EASE = [0.45, 0, 0.55, 1];
/* Page, menu, and theme transitions glide on a soft expo-out curve. */
var MOTION_VIEW_EASE = [0.22, 1, 0.36, 1];
/* Ledger stage curve, kept from the previous keyframe animation. */
var MOTION_STAGE_EASE = [0.2, 0.7, 0.2, 1];
/* Loader bar curve, kept from the previous keyframe animation. */
var MOTION_BAR_EASE = [0.4, 0, 0.2, 1];

function motionAvailable() {
  return !!Motion && typeof Motion.animate === "function";
}

/* Cancels a queued post-animation cleanup so a new animation is not cleared. */
function motionCancelClear(el) {
  if (el && el.__motionClearRaf) {
    window.cancelAnimationFrame(el.__motionClearRaf);
    el.__motionClearRaf = 0;
  }
}

/* Animates element keyframes. Returns Motion controls or null. */
function motionAnimate(el, keyframes, options) {
  if (!motionAvailable() || !el) return null;
  motionCancelClear(el);
  var opts = {
    duration: (options && options.duration) || 0.2,
    ease: (options && options.ease) || MOTION_EASE,
  };
  if (options && options.delay) opts.delay = options.delay;
  if (options && typeof options.repeat === "number")
    opts.repeat = options.repeat;
  return Motion.animate(el, keyframes, opts);
}

/* Clears the inline leftovers Motion commits when an animation stops. */
function motionClear(el) {
  if (!el || !el.style) return;
  motionCancelClear(el);
  el.style.opacity = "";
  el.style.transform = "";
}

/* Motion can commit the final value one frame after an animation settles,
   so clear again on the next frame to win that race. */
function motionClearSoon(el) {
  if (!el || !el.style) return;
  motionClear(el);
  el.__motionClearRaf = window.requestAnimationFrame(function () {
    el.__motionClearRaf = 0;
    el.style.opacity = "";
    el.style.transform = "";
  });
}

/* Animates and clears the inline leftovers once the animation settles. */
function motionRun(el, keyframes, options) {
  var controls = motionAnimate(el, keyframes, options);
  if (!controls) return null;
  if (controls && controls.finished) {
    controls.finished.then(
      function () {
        motionClearSoon(el);
      },
      function () {
        motionClearSoon(el);
      },
    );
  }
  return controls;
}

/* Animates a single number (smooth scrolling). onUpdate gets every value. */
function motionNumber(from, to, duration, onUpdate) {
  if (!motionAvailable()) return null;
  return Motion.animate(from, to, {
    duration: duration,
    ease: MOTION_SCROLL_EASE,
    onUpdate: onUpdate,
  });
}

/* Animates a single number on a chosen curve (loader progress, counters). */
function motionTween(from, to, duration, ease, onUpdate) {
  if (!motionAvailable()) return null;
  return Motion.animate(from, to, {
    duration: duration,
    ease: ease || MOTION_EASE,
    onUpdate: onUpdate,
  });
}

/* Fires once when the element scrolls into view (reveal trigger). */
function motionInView(el, amount, onEnter) {
  if (!motionAvailable() || !el) return false;
  Motion.inView(
    el,
    function () {
      onEnter(el);
    },
    { amount: amount || 0.12 },
  );
  return true;
}

/* ---------- Ripple feedback (hover expands, click reverses) ---------- */
/* Buttons, links, disclosure summaries, and role=button controls have no CSS
   hover styles and never move, scale, or shift. Hovering starts an opaque
   white ripple clipped inside the host that uses difference blending to invert
   the colors beneath it (white ripple/black text on black controls, black
   ripple/white text on white controls and links); clicking or activating
   reverses the same animation so the ink contracts and fades away. Leaving the
   control reverses it too. The host only gains a temporary positioning/clipping
   class while ink exists. */
var RIPPLE_SELECTOR = 'button, a[href], summary, [role="button"]';
var RIPPLE_IN_DURATION = 0.52;
var RIPPLE_OUT_DURATION = 0.36;
var RIPPLE_OPACITY = 1;

function initRipples() {
  if (!motionAvailable() || prefersReduced()) return;

  var ripples = new WeakMap();

  function hostFor(target) {
    return target && target.closest ? target.closest(RIPPLE_SELECTOR) : null;
  }

  function removeState(host, state) {
    if (state.raf) {
      window.cancelAnimationFrame(state.raf);
      state.raf = 0;
    }
    if (state.ink && state.ink.parentNode)
      state.ink.parentNode.removeChild(state.ink);
    if (!host.querySelector(".ripple-ink"))
      host.classList.remove("ripple-host");
    if (ripples.get(host) === state) ripples.delete(host);
  }

  function cancelState(host, state) {
    state.cancelled = true;
    if (state.raf) {
      window.cancelAnimationFrame(state.raf);
      state.raf = 0;
    }
    if (state.controls) {
      try {
        state.controls.stop();
      } catch (error) {}
    }
    removeState(host, state);
  }

  function createInk(host, clientX, clientY) {
    var rect = host.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    var x = clientX == null ? rect.width / 2 : clientX - rect.left;
    var y = clientY == null ? rect.height / 2 : clientY - rect.top;
    x = Math.max(0, Math.min(rect.width, x));
    y = Math.max(0, Math.min(rect.height, y));
    var radius = Math.max(
      Math.hypot(x, y),
      Math.hypot(rect.width - x, y),
      Math.hypot(x, rect.height - y),
      Math.hypot(rect.width - x, rect.height - y),
    );
    var ink = document.createElement("span");
    ink.className = "ripple-ink";
    ink.setAttribute("aria-hidden", "true");
    ink.setAttribute("data-ripple", "in");
    ink.style.width = radius * 2 + "px";
    ink.style.height = radius * 2 + "px";
    ink.style.left = x - radius + "px";
    ink.style.top = y - radius + "px";
    host.classList.add("ripple-host");
    host.appendChild(ink);
    return ink;
  }

  function startRipple(host, clientX, clientY) {
    if (!motionAvailable() || prefersReduced()) return;
    if (!host || host.disabled) return;
    var existing = ripples.get(host);
    if (existing) {
      if (existing.phase === "in") return;
      cancelState(host, existing);
    }
    var ink = createInk(host, clientX, clientY);
    if (!ink) return;
    var state = {
      ink: ink,
      phase: "in",
      controls: null,
      raf: 0,
      cancelled: false,
    };
    ripples.set(host, state);
    var controls = motionAnimate(
      ink,
      { opacity: [0, RIPPLE_OPACITY], scale: [0.2, 1] },
      { duration: RIPPLE_IN_DURATION, ease: MOTION_EASE },
    );
    if (!controls) {
      removeState(host, state);
      return;
    }
    state.controls = controls;
    /* Hold the expanded ink while hovered; click or pointerleave reverses it. */
  }

  function waitForReversed(host, state) {
    function tick() {
      if (state.cancelled) return;
      var c = state.controls;
      if (!c || (c.state === "finished" && c.time <= 0.001)) {
        removeState(host, state);
        return;
      }
      state.raf = window.requestAnimationFrame(tick);
    }
    state.raf = window.requestAnimationFrame(tick);
  }

  function reverseRipple(host, clientX, clientY) {
    if (!motionAvailable() || prefersReduced()) return;
    if (!host || host.disabled) return;
    var state = ripples.get(host);
    if (!state) {
      /* Keyboard or programmatic activation with no hover phase: play a
         reverse (contracting) ripple centered on the control. */
      var ink = createInk(host, clientX, clientY);
      if (!ink) return;
      ink.setAttribute("data-ripple", "out");
      var outState = {
        ink: ink,
        phase: "out",
        controls: null,
        raf: 0,
        cancelled: false,
      };
      ripples.set(host, outState);
      var controls = motionAnimate(
        ink,
        { opacity: [RIPPLE_OPACITY, 0], scale: [1, 0.2] },
        { duration: RIPPLE_OUT_DURATION, ease: MOTION_EASE },
      );
      if (!controls) {
        removeState(host, outState);
        return;
      }
      outState.controls = controls;
      if (controls.finished) {
        controls.finished.then(
          function () {
            removeState(host, outState);
          },
          function () {
            removeState(host, outState);
          },
        );
      } else {
        waitForReversed(host, outState);
      }
      return;
    }
    if (state.phase === "out") return;
    state.phase = "out";
    state.ink.setAttribute("data-ripple", "out");
    if (state.controls) {
      state.controls.speed = -1;
      state.controls.play();
    }
    waitForReversed(host, state);
  }

  document.addEventListener("pointerover", function (event) {
    if (!motionAvailable() || prefersReduced()) return;
    if (event.pointerType === "touch") return;
    var host = hostFor(event.target);
    if (!host || host.disabled) return;
    if (event.relatedTarget && host.contains(event.relatedTarget)) return;
    startRipple(host, event.clientX, event.clientY);
  });

  document.addEventListener("pointerout", function (event) {
    if (!motionAvailable() || prefersReduced()) return;
    if (event.pointerType === "touch") return;
    var host = hostFor(event.target);
    if (!host || host.disabled) return;
    if (event.relatedTarget && host.contains(event.relatedTarget)) return;
    /* Only reverse an ink ripple the hover phase actually started. */
    if (!ripples.get(host)) return;
    reverseRipple(host, null, null);
  });

  document.addEventListener("pointerdown", function (event) {
    if (!motionAvailable() || prefersReduced()) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    var host = hostFor(event.target);
    if (!host || host.disabled) return;
    /* Mouse and pen already started their hover ripple; touch has no hover
       phase, so its press starts the outward ripple that click reverses. */
    if (!ripples.get(host)) startRipple(host, event.clientX, event.clientY);
  });

  document.addEventListener("pointercancel", function (event) {
    if (!motionAvailable() || prefersReduced()) return;
    var host = hostFor(event.target);
    if (!host) return;
    if (ripples.get(host)) reverseRipple(host, null, null);
  });

  document.addEventListener("click", function (event) {
    if (!motionAvailable() || prefersReduced()) return;
    var host = hostFor(event.target);
    if (!host || host.disabled) return;
    reverseRipple(host, null, null);
  });
}

/* ---------- Hero portrait hover transform (optical iris + depth) ---------- */
function initHeroPhoto() {
  var frame = $(".hero-media");
  if (!frame) return;
  var base = frame.querySelector(".hero-photo");
  var altWrap = frame.querySelector(".hero-photo-alt-wrap");
  var alt = frame.querySelector(".hero-photo-alt");
  if (!base || !altWrap || !alt) return;

  var active = false;
  var lastPointerType = "";
  var origin = { x: 50, y: 50 };
  var swapControls = [];
  var tiltControls = null;
  var settleId = 0;

  var IN_DURATION = 0.72;
  var OUT_DURATION = 0.52;
  var BASE_IN_DURATION = 0.56;
  var BASE_OUT_DURATION = 0.52;
  var MAX_TILT = 3.5;
  var MAX_SHIFT = 5;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function pointerOrigin(event) {
    var rect = frame.getBoundingClientRect();
    if (!rect.width || !rect.height || event.clientX == null) {
      return { x: 50, y: 50 };
    }
    return {
      x: Math.round(clamp(((event.clientX - rect.left) / rect.width) * 100, 15, 85)),
      y: Math.round(clamp(((event.clientY - rect.top) / rect.height) * 100, 15, 85)),
    };
  }

  function stopList(list) {
    list.forEach(function (controls) {
      if (controls && controls.stop) {
        try {
          controls.stop();
        } catch (error) {}
      }
    });
    list.length = 0;
  }

  function stopTilt() {
    if (tiltControls && tiltControls.stop) {
      try {
        tiltControls.stop();
      } catch (error) {}
    }
    tiltControls = null;
  }

  function clearInline(el) {
    motionClear(el);
    el.style.clipPath = "";
    el.style.filter = "";
  }

  function clearInlineSoon(el) {
    clearInline(el);
    window.requestAnimationFrame(function () {
      if (active) return;
      clearInline(el);
    });
  }

  function applyInstant(next) {
    active = next;
    frame.classList.toggle("is-swapped", next);
    stopList(swapControls);
    stopTilt();
    clearInline(base);
    clearInline(altWrap);
    clearInline(alt);
  }

  function currentRotate(el) {
    var t = window.getComputedStyle(el).transform;
    var m = t && t.match(/^matrix\(([^)]+)\)$/);
    if (!m) return 0;
    var parts = m[1].split(",");
    var deg =
      (Math.atan2(parseFloat(parts[1]), parseFloat(parts[0])) * 180) / Math.PI;
    return Number(deg.toFixed(2));
  }

  function showCollage(nextOrigin) {
    if (active) return;
    if (!motionAvailable() || prefersReduced()) {
      applyInstant(true);
      return;
    }

    var token = ++settleId;
    var wasHidden =
      parseFloat(window.getComputedStyle(altWrap).opacity || "0") <= 0.02;
    var baseRotFrom = wasHidden ? 0 : currentRotate(base);
    var altRotFrom = wasHidden ? -2 : currentRotate(altWrap);
    active = true;
    origin = nextOrigin || origin;
    frame.classList.add("is-swapped");
    stopList(swapControls);

    var openClip = "circle(145% at " + origin.x + "% " + origin.y + "%)";
    var baseControls = motionAnimate(
      base,
      {
        opacity: wasHidden ? [1, 0] : 0,
        scale: wasHidden ? [1, 0.92] : 0.92,
        y: wasHidden ? [0, -10] : -10,
        rotate: [baseRotFrom, 1.2],
        filter: wasHidden ? ["blur(0px)", "blur(6px)"] : "blur(6px)",
      },
      { duration: BASE_IN_DURATION, ease: MOTION_VIEW_EASE },
    );
    var altControls = motionAnimate(
      altWrap,
      {
        opacity: wasHidden ? [0, 1] : 1,
        scale: wasHidden ? [1.03, 1] : 1,
        y: wasHidden ? [10, 0] : 0,
        rotate: [altRotFrom, 0],
        filter: wasHidden ? ["blur(6px)", "blur(0px)"] : "blur(0px)",
        clipPath: wasHidden
          ? ["circle(0% at " + origin.x + "% " + origin.y + "%)", openClip]
          : openClip,
      },
      { duration: IN_DURATION, ease: MOTION_VIEW_EASE },
    );
    if (baseControls) swapControls.push(baseControls);
    if (altControls) swapControls.push(altControls);

    if (altControls && altControls.finished) {
      altControls.finished.then(
        function () {
          if (token !== settleId || !active) return;
          altWrap.style.clipPath = "circle(145% at 50% 50%)";
          altWrap.style.filter = "none";
        },
        function () {},
      );
    }
  }

  function showPortrait(exitOrigin) {
    if (!active) return;
    if (!motionAvailable() || prefersReduced()) {
      applyInstant(false);
      return;
    }

    var token = ++settleId;
    var baseRotFrom = currentRotate(base);
    var altRotFrom = currentRotate(altWrap);
    active = false;
    origin = exitOrigin || origin;
    frame.classList.remove("is-swapped");
    stopList(swapControls);
    stopTilt();

    var closeClip = "circle(0% at " + origin.x + "% " + origin.y + "%)";
    var baseControls = motionAnimate(
      base,
      {
        opacity: 1,
        scale: 1,
        y: 0,
        rotate: [baseRotFrom, 0],
        filter: "blur(0px)",
      },
      { duration: BASE_OUT_DURATION, ease: MOTION_VIEW_EASE },
    );
    var altControls = motionAnimate(
      altWrap,
      {
        opacity: 0,
        scale: 1.03,
        y: 10,
        rotate: [altRotFrom, -2],
        filter: "blur(6px)",
        clipPath: closeClip,
      },
      { duration: OUT_DURATION, ease: MOTION_VIEW_EASE },
    );
    var resetTilt = motionAnimate(
      alt,
      { x: 0, y: 0, rotateX: 0, rotateY: 0 },
      { duration: OUT_DURATION, ease: MOTION_VIEW_EASE },
    );
    if (baseControls) swapControls.push(baseControls);
    if (altControls) swapControls.push(altControls);
    if (resetTilt) tiltControls = resetTilt;

    if (altControls && altControls.finished) {
      altControls.finished.then(
        function () {
          if (token !== settleId || active) return;
          clearInlineSoon(base);
          clearInlineSoon(altWrap);
          clearInlineSoon(alt);
        },
        function () {},
      );
    }
  }

  function nudgeTilt(event) {
    if (!active || !motionAvailable() || prefersReduced()) return;
    var rect = frame.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    var nx = clamp((event.clientX - rect.left) / rect.width, 0, 1) * 2 - 1;
    var ny = clamp((event.clientY - rect.top) / rect.height, 0, 1) * 2 - 1;
    stopTilt();
    tiltControls = motionAnimate(
      alt,
      {
        x: Number((nx * MAX_SHIFT).toFixed(2)),
        y: Number((ny * MAX_SHIFT).toFixed(2)),
        rotateY: Number((nx * MAX_TILT).toFixed(2)),
        rotateX: Number((-ny * MAX_TILT).toFixed(2)),
      },
      { duration: 0.28, ease: MOTION_VIEW_EASE },
    );
  }

  frame.addEventListener("pointerenter", function (event) {
    lastPointerType = event.pointerType || "";
    if (event.pointerType === "touch") return;
    showCollage(pointerOrigin(event));
  });

  frame.addEventListener("pointermove", function (event) {
    if (event.pointerType === "touch") return;
    if (!active) return;
    nudgeTilt(event);
  });

  frame.addEventListener("pointerleave", function (event) {
    if (event.pointerType === "touch") return;
    showPortrait(pointerOrigin(event));
  });

  frame.addEventListener("pointerdown", function (event) {
    lastPointerType = event.pointerType || "";
  });

  frame.addEventListener("click", function (event) {
    if (lastPointerType !== "touch") return;
    if (active) showPortrait(pointerOrigin(event));
    else showCollage(pointerOrigin(event));
  });
}
