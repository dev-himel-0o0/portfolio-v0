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
/* Scroll reveals rise on a smooth ease-out curve. */
var MOTION_REVEAL_EASE = [0.22, 0.61, 0.36, 1];
/* Hero copy leads the reveal; section entries keep the longer cadence. */
var MOTION_HERO_REVEAL_DURATION = 0.65;
var MOTION_REVEAL_DURATION = 0.8;
/* Anchor scrolling eases in and out for a calm, even glide. */
var MOTION_SCROLL_EASE = [0.45, 0, 0.55, 1];
/* Wheel momentum glides on a gentle ease-out that does not linger. */
var MOTION_WHEEL_EASE = [0.25, 0.46, 0.45, 0.92];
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

/* Converts a cubic-bezier control-point array into a progress function for
   APIs that take a custom easing callback (Lenis smooth scrolling). */
function motionCubicBezier(curve) {
  var cx = 3 * curve[0];
  var bx = 3 * (curve[2] - curve[0]) - cx;
  var ax = 1 - cx - bx;
  var cy = 3 * curve[1];
  var by = 3 * (curve[3] - curve[1]) - cy;
  var ay = 1 - cy - by;
  function sampleX(t) {
    return ((ax * t + bx) * t + cx) * t;
  }
  function sampleY(t) {
    return ((ay * t + by) * t + cy) * t;
  }
  function slopeX(t) {
    return (3 * ax * t + 2 * bx) * t + cx;
  }
  function solveX(x) {
    var t = x;
    var i;
    var dx;
    var slope;
    for (i = 0; i < 4; i++) {
      dx = sampleX(t) - x;
      if (Math.abs(dx) < 1e-5) return t;
      slope = slopeX(t);
      if (Math.abs(slope) < 1e-6) break;
      t -= dx / slope;
    }
    var low = 0;
    var high = 1;
    t = x;
    for (i = 0; i < 20; i++) {
      var value = sampleX(t);
      if (Math.abs(value - x) < 1e-5) return t;
      if (value < x) low = t;
      else high = t;
      t = (low + high) / 2;
    }
    return t;
  }
  return function (progress) {
    if (progress <= 0) return 0;
    if (progress >= 1) return 1;
    return sampleY(solveX(progress));
  };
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
    /* Hold the expanded ink while hovered; clicks reverse it and pointer
       leave plays the exit forward from the current ink state. */
  }

  function waitForReversed(host, state, forward) {
    function tick() {
      if (state.cancelled) return;
      var c = state.controls;
      if (!c || (c.state === "finished" && (forward || c.time <= 0.001))) {
        removeState(host, state);
        return;
      }
      state.raf = window.requestAnimationFrame(tick);
    }
    state.raf = window.requestAnimationFrame(tick);
  }

  function releaseRipple(host) {
    if (!motionAvailable() || prefersReduced()) return;
    if (!host || host.disabled) return;
    var state = ripples.get(host);
    if (!state || state.phase === "out") return;
    state.phase = "out";
    var ink = state.ink;
    var computed = window.getComputedStyle(ink);
    var scale = 1;
    var transform = computed.transform;
    if (transform && transform !== "none") {
      var matrix = transform.match(/^matrix\(([^)]+)\)$/);
      if (matrix) {
        var sx = parseFloat(matrix[1].split(",")[0]);
        if (isFinite(sx)) scale = sx;
      } else if (typeof DOMMatrixReadOnly === "function") {
        try {
          scale = new DOMMatrixReadOnly(transform).a;
        } catch (error) {}
      }
    }
    if (state.controls) {
      try {
        state.controls.stop();
      } catch (error) {}
    }
    ink.setAttribute("data-ripple", "out");
    /* Play the exit forward on the same ease-out curve and duration as the
       hover-in animation instead of rewinding it. Rewinding a cubic-bezier
       ease-out keeps the ink nearly frozen at first and then snaps it away,
       which reads as no hover-out animation. Hold full opacity so the
       difference-blended colors stay pure black/white instead of fading
       through gray, and contract the ink to a point so it clears smoothly. */
    ink.style.opacity = String(RIPPLE_OPACITY);
    var controls = motionAnimate(
      ink,
      { scale: [scale, 0] },
      { duration: RIPPLE_IN_DURATION, ease: MOTION_EASE },
    );
    if (!controls) {
      removeState(host, state);
      return;
    }
    state.controls = controls;
    waitForReversed(host, state, true);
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
    /* Only release an ink ripple the hover phase actually started. */
    if (!ripples.get(host)) return;
    releaseRipple(host);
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
  var tiltRaf = 0;
  var pendingTilt = null;
  var settleId = 0;

  var IN_DURATION = 0.72;
  var OUT_DURATION = 0.52;
  var BASE_IN_DURATION = 0.56;
  var BASE_OUT_DURATION = 0.52;
  var MAX_SHIFT = 5;
  var IRIS_CLOSED_SCALE = 0.45;
  var ALT_OVERSCAN = 8;

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function pointerOrigin(event) {
    var rect = frame.getBoundingClientRect();
    if (!rect.width || !rect.height || event.clientX == null) {
      return { x: 50, y: 50 };
    }
    return {
      x: Math.round(
        clamp(((event.clientX - rect.left) / rect.width) * 100, 15, 85),
      ),
      y: Math.round(
        clamp(((event.clientY - rect.top) / rect.height) * 100, 15, 85),
      ),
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

  function cancelTiltFrame() {
    if (tiltRaf) {
      window.cancelAnimationFrame(tiltRaf);
      tiltRaf = 0;
    }
    pendingTilt = null;
  }

  function clearInline(el) {
    motionClear(el);
    el.style.clipPath = "";
    el.style.filter = "";
    el.style.left = "";
    el.style.top = "";
    el.style.width = "";
    el.style.height = "";
    el.style.transformOrigin = "";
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
    cancelTiltFrame();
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

  /* Sizes the circular iris so its transform origin sits on the pointer and
     its diameter reaches the farthest frame corner; the collage stays
     aligned to the frame inside it. */
  function layoutIris(point) {
    var rect = frame.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    var width = rect.width;
    var height = rect.height;
    var x = (point.x / 100) * width;
    var y = (point.y / 100) * height;
    var radius =
      Math.max(
        Math.hypot(x, y),
        Math.hypot(width - x, y),
        Math.hypot(x, height - y),
        Math.hypot(width - x, height - y),
      ) * 1.03;
    altWrap.style.left = x - radius + "px";
    altWrap.style.top = y - radius + "px";
    altWrap.style.width = radius * 2 + "px";
    altWrap.style.height = radius * 2 + "px";
    // Overscan the collage so the small pointer parallax never exposes an edge.
    alt.style.left = radius - x - ALT_OVERSCAN + "px";
    alt.style.top = radius - y - ALT_OVERSCAN + "px";
    alt.style.width = width + ALT_OVERSCAN * 2 + "px";
    alt.style.height = height + ALT_OVERSCAN * 2 + "px";
    return true;
  }

  function showCollage(nextOrigin) {
    if (active) return;
    if (!motionAvailable() || prefersReduced()) {
      applyInstant(true);
      return;
    }

    origin = nextOrigin || origin;
    var wasHidden =
      parseFloat(window.getComputedStyle(altWrap).opacity || "0") <= 0.02;
    if (wasHidden) layoutIris(origin);
    var baseRotFrom = wasHidden ? 0 : currentRotate(base);
    var altRotFrom = wasHidden ? -2 : currentRotate(altWrap);
    active = true;
    frame.classList.add("is-swapped");
    stopList(swapControls);
    stopTilt();
    cancelTiltFrame();

    var baseControls = motionAnimate(
      base,
      {
        opacity: wasHidden ? [1, 0] : 0,
        scale: wasHidden ? [1, 0.92] : 0.92,
        y: wasHidden ? [0, -10] : -10,
        rotate: [baseRotFrom, 1.2],
      },
      { duration: BASE_IN_DURATION, ease: MOTION_VIEW_EASE },
    );
    var altControls = motionAnimate(
      altWrap,
      {
        opacity: wasHidden ? [0, 1] : 1,
        scale: wasHidden ? [IRIS_CLOSED_SCALE, 1] : 1,
        y: wasHidden ? [12, 0] : 0,
        rotate: [altRotFrom, 0],
      },
      { duration: IN_DURATION, ease: MOTION_VIEW_EASE },
    );
    if (baseControls) swapControls.push(baseControls);
    if (altControls) swapControls.push(altControls);
  }

  function showPortrait() {
    if (!active) return;
    if (!motionAvailable() || prefersReduced()) {
      applyInstant(false);
      return;
    }

    var token = ++settleId;
    var baseRotFrom = currentRotate(base);
    var altRotFrom = currentRotate(altWrap);
    active = false;
    frame.classList.remove("is-swapped");
    stopList(swapControls);
    stopTilt();
    cancelTiltFrame();

    var baseControls = motionAnimate(
      base,
      {
        opacity: 1,
        scale: 1,
        y: 0,
        rotate: [baseRotFrom, 0],
      },
      { duration: BASE_OUT_DURATION, ease: MOTION_VIEW_EASE },
    );
    var altControls = motionAnimate(
      altWrap,
      {
        opacity: 0,
        scale: IRIS_CLOSED_SCALE,
        y: 12,
        rotate: [altRotFrom, -2],
      },
      { duration: OUT_DURATION, ease: MOTION_VIEW_EASE },
    );
    var resetTilt = motionAnimate(
      alt,
      { x: 0, y: 0 },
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
      },
      { duration: 0.28, ease: MOTION_VIEW_EASE },
    );
  }

  function scheduleTilt(event) {
    pendingTilt = { clientX: event.clientX, clientY: event.clientY };
    if (tiltRaf) return;
    tiltRaf = window.requestAnimationFrame(function () {
      tiltRaf = 0;
      if (!active || !pendingTilt) return;
      var point = pendingTilt;
      pendingTilt = null;
      nudgeTilt(point);
    });
  }

  frame.addEventListener("pointerenter", function (event) {
    lastPointerType = event.pointerType || "";
    if (event.pointerType === "touch") return;
    showCollage(pointerOrigin(event));
  });

  frame.addEventListener("pointermove", function (event) {
    if (event.pointerType === "touch") return;
    if (!active) return;
    scheduleTilt(event);
  });

  frame.addEventListener("pointerleave", function (event) {
    if (event.pointerType === "touch") return;
    showPortrait();
  });

  frame.addEventListener("pointerdown", function (event) {
    lastPointerType = event.pointerType || "";
  });

  frame.addEventListener("click", function (event) {
    if (lastPointerType !== "touch") return;
    if (active) showPortrait();
    else showCollage(pointerOrigin(event));
  });
}
