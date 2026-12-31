/* Core UI: page loader, scroll reveals, theme toggle, mobile menu, scrollspy, copy email. */
"use strict";
var root = document.documentElement;

/* ---------- Page loader ---------- */
function initLoader() {
  var loader = $("#page-loader");
  if (!loader) return;
  window.__loaderDone = false;
  var started =
    window.performance && performance.now ? performance.now() : Date.now();
  var finished = false;
  var reduced = prefersReduced();
  var animated = motionAvailable() && !reduced;
  var bar = loader.querySelector(".page-loader-bar");
  var count = loader.querySelector(".page-loader-count");
  var inner = loader.querySelector(".page-loader-inner");
  var reveals = $$(".page-loader-reveal", loader);
  var chrome = $$(".page-loader-chrome", loader);
  var progress = 0;
  var progressControls = null;
  var entrance = [];
  var minDisplay = 620;
  var progressRest = 0.92;
  var exitFade = 0.44;

  function now() {
    return window.performance && performance.now
      ? performance.now()
      : Date.now();
  }

  function renderProgress(value) {
    progress = Math.max(0, Math.min(1, value));
    if (bar) bar.style.transform = "scaleX(" + progress.toFixed(4) + ")";
    if (count) {
      var pct = Math.round(progress * 100);
      count.textContent = pct < 10 ? "0" + pct : String(pct);
    }
  }

  function stopEntrance() {
    entrance.forEach(function (controls) {
      if (controls && controls.stop) {
        try {
          controls.stop();
        } catch (error) {}
      }
    });
    entrance = [];
  }

  loader.classList.add("is-ready");
  renderProgress(animated ? 0.04 : 1);

  if (animated) {
    reveals.forEach(function (el, index) {
      var controls = motionRun(
        el,
        { opacity: [0, 1], y: [12, 0] },
        { duration: 0.44, delay: 0.03 * index, ease: MOTION_EASE },
      );
      if (controls) entrance.push(controls);
    });
    progressControls = motionTween(
      0.04,
      progressRest,
      0.92,
      MOTION_BAR_EASE,
      renderProgress,
    );
  }

  function done() {
    loader.classList.remove("is-leaving");
    loader.hidden = true;
    window.__loaderDone = true;
    try {
      window.dispatchEvent(new Event("portfolio:loader-done"));
    } catch (error) {}
  }

  function startLeaving() {
    loader.classList.add("is-leaving");
    if (!animated) {
      done();
      return;
    }
    stopEntrance();
    if (progressControls && progressControls.stop) {
      progressControls.stop();
      progressControls = null;
    }
    var complete = null;
    if (progress < 1) {
      complete = motionTween(progress, 1, 0.22, MOTION_EASE, renderProgress);
    }
    if (inner) {
      motionAnimate(
        inner,
        { opacity: [1, 0], y: [0, -14] },
        { duration: 0.34, ease: MOTION_EASE },
      );
    }
    chrome.forEach(function (el) {
      motionAnimate(
        el,
        { opacity: [1, 0] },
        { duration: 0.28, ease: MOTION_EASE },
      );
    });
    var fade = motionAnimate(
      loader,
      { opacity: [1, 0] },
      { duration: exitFade, ease: MOTION_EASE },
    );
    if (!fade || !fade.finished) {
      if (complete && complete.stop) complete.stop();
      done();
      return;
    }
    var settled = false;
    function finish() {
      if (settled) return;
      settled = true;
      if (complete && complete.stop) {
        try {
          complete.stop();
        } catch (error) {}
      }
      motionClear(loader);
      if (inner) motionClear(inner);
      if (bar) motionClear(bar);
      chrome.forEach(function (el) {
        motionClear(el);
      });
      done();
    }
    fade.finished.then(finish, finish);
    window.setTimeout(finish, 900);
  }

  function hide() {
    if (finished) return;
    finished = true;
    window.clearTimeout(maxTimer);
    var wait = Math.max(0, (reduced ? 0 : minDisplay) - (now() - started));
    window.setTimeout(startLeaving, wait);
  }

  var maxTimer = window.setTimeout(hide, 1800);
  if (document.readyState === "complete") hide();
  else window.addEventListener("load", hide, { once: true });
}

/* ---------- Scroll reveals ---------- */
function initReveals() {
  var items = $$("[data-reveal]");
  if (!items.length) {
    window.__revealsReady = true;
    return;
  }
  if (
    !("IntersectionObserver" in window) ||
    !motionAvailable() ||
    prefersReduced()
  ) {
    items.forEach(function (el) {
      el.classList.add("is-revealed");
    });
    window.__revealsReady = true;
    return;
  }
  var loaderPending = !!$("#page-loader") && !window.__loaderDone;
  var queued = [];
  var released = !loaderPending;

  function playReveal(node, delay) {
    node.classList.add("is-revealed");
    var hero = node.closest && node.closest(".hero");
    motionRun(
      node,
      { opacity: [0, 1], y: [28, 0] },
      {
        duration: hero ? MOTION_HERO_REVEAL_DURATION : MOTION_REVEAL_DURATION,
        ease: MOTION_REVEAL_EASE,
        delay: delay,
      },
    );
  }

  function releaseReveals() {
    if (released) return;
    released = true;
    loaderPending = false;
    var pending = queued;
    queued = [];
    pending.forEach(function (entry) {
      playReveal(entry.node, entry.delay);
    });
  }

  if (loaderPending) {
    window.addEventListener("portfolio:loader-done", releaseReveals, {
      once: true,
    });
    // Safety net if the loader never fires its done event.
    window.setTimeout(releaseReveals, 3000);
  }

  items.forEach(function (el) {
    if (!el.parentElement) return;
    var siblings = Array.prototype.filter.call(
      el.parentElement.children,
      function (sibling) {
        return sibling.hasAttribute("data-reveal");
      },
    );
    var index = siblings.indexOf(el);
    var delay = Math.min(index * 90, 270) / 1000;
    motionInView(el, 0.12, function (node) {
      if (loaderPending) {
        queued.push({ node: node, delay: delay });
        return;
      }
      playReveal(node, delay);
    });
  });
  window.__revealsReady = true;
}

/* ---------- Theme toggle ---------- */
function initTheme() {
  var toggle = $(".theme-toggle");
  if (!toggle) return;
  var meta = $('meta[name="theme-color"]');
  var fallbackTimer = null;
  var transitionId = 0;
  var transitionTimer = null;
  var targetTheme = null;

  function applyLabel() {
    var dark = root.dataset.theme === "dark";
    var label = dark ? "Switch to light theme" : "Switch to dark theme";
    toggle.setAttribute("aria-label", label);
    toggle.setAttribute("title", label);
    if (meta) meta.setAttribute("content", dark ? "#111111" : "#ffffff");
  }

  function applyTheme(next) {
    root.dataset.theme = next;
    if (targetTheme === next) targetTheme = null;
    try {
      localStorage.setItem("portfolio-theme", next);
    } catch (error) {}
    applyLabel();
  }

  function spreadSupported() {
    return (
      typeof document.startViewTransition === "function" &&
      !!Motion &&
      typeof Motion.animateView === "function" &&
      motionAvailable()
    );
  }

  function resetSpread() {
    transitionId += 1;
    targetTheme = null;
    if (transitionTimer) {
      window.clearTimeout(transitionTimer);
      transitionTimer = null;
    }
    root.classList.remove("theme-switching");
  }

  function fallbackToggle(next) {
    resetSpread();
    root.classList.remove("theme-anim");
    void root.offsetWidth;
    root.classList.add("theme-anim");
    applyTheme(next);
    if (fallbackTimer) window.clearTimeout(fallbackTimer);
    fallbackTimer = window.setTimeout(function () {
      root.classList.remove("theme-anim");
      fallbackTimer = null;
    }, 280);
  }

  applyLabel();

  toggle.addEventListener("click", function () {
    var current = targetTheme || root.dataset.theme;
    var next = current === "dark" ? "light" : "dark";
    if (prefersReduced()) {
      resetSpread();
      root.classList.remove("theme-anim");
      applyTheme(next);
      return;
    }
    if (!spreadSupported()) {
      fallbackToggle(next);
      return;
    }

    var id = ++transitionId;
    targetTheme = next;
    if (transitionTimer) {
      window.clearTimeout(transitionTimer);
      transitionTimer = null;
    }
    root.classList.remove("theme-anim");
    root.classList.add("theme-switching");

    var rect = toggle.getBoundingClientRect();
    var x = rect.left + rect.width / 2;
    var y = rect.top + rect.height / 2;
    var radius = Math.ceil(
      Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      ),
    );
    var cx = Math.round(x);
    var cy = Math.round(y);
    var origin = "circle(0px at " + cx + "px " + cy + "px)";
    var cover = "circle(" + radius + "px at " + cx + "px " + cy + "px)";
    var duration = 0.72;
    var settled = false;

    function finish() {
      if (settled) return;
      settled = true;
      if (id !== transitionId) return;
      if (transitionTimer) {
        window.clearTimeout(transitionTimer);
        transitionTimer = null;
      }
      if (root.dataset.theme !== next) applyTheme(next);
      else if (targetTheme === next) targetTheme = null;
      root.classList.remove("theme-switching");
    }

    try {
      var builder = Motion.animateView(
        function () {
          if (id !== transitionId) return;
          applyTheme(next);
        },
        { interrupt: "immediate" },
      )
        .layout({ duration: duration, ease: MOTION_VIEW_EASE })
        .new(
          { clipPath: [origin, cover] },
          { duration: duration, ease: MOTION_VIEW_EASE },
        )
        .add(toggle)
        .layout({ duration: 0.45, ease: MOTION_VIEW_EASE })
        .new(
          {
            opacity: [0, 1],
            transform: ["rotate(-45deg) scale(0.82)", "rotate(0deg) scale(1)"],
          },
          { duration: 0.48, ease: MOTION_VIEW_EASE },
        )
        .old(
          {
            opacity: [1, 0],
            transform: ["rotate(0deg) scale(1)", "rotate(45deg) scale(0.82)"],
          },
          { duration: 0.38, ease: MOTION_EASE },
        );

      builder.then(
        function (animation) {
          if (!animation || !animation.finished) {
            finish();
            return;
          }
          animation.finished.then(finish, finish);
        },
        function () {
          if (id === transitionId && root.dataset.theme !== next)
            applyTheme(next);
          finish();
        },
      );
    } catch (error) {
      if (id === transitionId && root.dataset.theme !== next)
        applyTheme(next);
      finish();
    }
    transitionTimer = window.setTimeout(function () {
      if (id !== transitionId) return;
      if (root.dataset.theme !== next) applyTheme(next);
      else if (targetTheme === next) targetTheme = null;
      root.classList.remove("theme-switching");
      transitionTimer = null;
    }, 1600);
  });
}

/* ---------- Mobile menu ---------- */
function initMenu() {
  var button = $(".menu-btn");
  var menu = $("#mobile-menu");
  if (!button || !menu) return;
  var controls = null;
  var timer = null;
  var OPEN_DURATION = 0.38;
  var CLOSE_DURATION = 0.26;
  var OFFSET = 18;

  menu.inert = true;

  function stopAnim() {
    if (timer) {
      window.clearTimeout(timer);
      timer = null;
    }
    if (controls && controls.stop) controls.stop();
    controls = null;
  }
  function currentY() {
    var transform = window.getComputedStyle(menu).transform;
    if (!transform || transform === "none") return 0;
    var match = transform.match(/matrix(?:3d)?\(([^)]+)\)/);
    if (!match) return 0;
    var parts = match[1].split(",").map(parseFloat);
    if (parts.length === 6) return parts[5];
    if (parts.length === 16) return parts[13];
    return 0;
  }
  function currentOpacity() {
    var value = parseFloat(window.getComputedStyle(menu).opacity);
    return isNaN(value) ? 1 : value;
  }
  function settle(open) {
    stopAnim();
    menu.classList.toggle("is-open", open);
    menu.classList.remove("is-closing");
    motionClear(menu);
  }
  function animateMenu(open, fromOpacity, fromY) {
    var anim = motionAnimate(
      menu,
      {
        opacity: [fromOpacity, open ? 1 : 0],
        y: [fromY, open ? 0 : -OFFSET],
      },
      {
        duration: open ? OPEN_DURATION : CLOSE_DURATION,
        ease: open ? MOTION_VIEW_EASE : MOTION_EASE,
      },
    );
    if (!anim || !anim.finished) {
      settle(open);
      return;
    }
    controls = anim;
    var finished = false;
    function complete() {
      if (finished) return;
      finished = true;
      if (controls !== anim) return;
      controls = null;
      if (timer) {
        window.clearTimeout(timer);
        timer = null;
      }
      if (open) {
        menu.classList.remove("is-closing");
      } else {
        menu.classList.remove("is-open", "is-closing");
      }
      motionClearSoon(menu);
    }
    anim.finished.then(complete, complete);
    timer = window.setTimeout(complete, open ? 850 : 650);
  }
  function setOpen(open, returnFocus, immediate) {
    var wasOpen = button.getAttribute("aria-expanded") === "true";
    if (open === wasOpen) {
      if (!open && returnFocus) button.focus();
      return;
    }
    var wasClosing = menu.classList.contains("is-closing");
    var fromOpacity = currentOpacity();
    var fromY = currentY();
    stopAnim();
    button.setAttribute("aria-expanded", open ? "true" : "false");
    button.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menu.inert = !open;
    if (open) {
      menu.classList.remove("is-closing");
      menu.classList.add("is-open");
      if (immediate || prefersReduced() || !motionAvailable()) {
        motionClear(menu);
      } else {
        animateMenu(
          true,
          wasClosing || wasOpen ? fromOpacity : 0,
          wasClosing || wasOpen ? fromY : -OFFSET,
        );
      }
    } else if (immediate || prefersReduced() || !motionAvailable()) {
      menu.classList.remove("is-open", "is-closing");
      motionClear(menu);
    } else {
      menu.classList.remove("is-open");
      menu.classList.add("is-closing");
      animateMenu(false, fromOpacity, fromY);
    }
    if (!open && returnFocus) button.focus();
  }
  button.addEventListener("click", function () {
    setOpen(button.getAttribute("aria-expanded") !== "true", false);
  });
  menu.addEventListener("click", function (event) {
    if (event.target.closest("a")) setOpen(false, false);
  });
  document.addEventListener("click", function (event) {
    if (button.getAttribute("aria-expanded") !== "true") return;
    if (menu.contains(event.target) || button.contains(event.target)) return;
    setOpen(false, false);
  });
  document.addEventListener("keydown", function (event) {
    if (
      event.key === "Escape" &&
      button.getAttribute("aria-expanded") === "true"
    ) {
      setOpen(false, true);
    }
  });
  window.addEventListener("resize", function () {
    if (
      window.innerWidth >= 1000 &&
      button.getAttribute("aria-expanded") === "true"
    )
      setOpen(false, false, true);
  });
}

/* ---------- Header hairline on scroll ---------- */
function initHeaderScroll() {
  var header = $(".site-header");
  if (!header) return;

  var scheduled = false;
  var scrolled = null;
  function update() {
    var next = window.scrollY > 0;
    if (next === scrolled) return;
    scrolled = next;
    header.classList.toggle("is-scrolled", next);
  }
  function scheduleUpdate() {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(function () {
      scheduled = false;
      update();
    });
  }

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", update, { passive: true });
  update();
}

/* ---------- Scroll progress + back to top ---------- */
function initBackToTop() {
  var link = $(".back-to-top");
  var progress = link && $(".back-to-top-progress", link);
  if (!link || !progress) return;

  var circumference = 2 * Math.PI * 20;
  var visible = null;
  var maxScroll = 0;
  var lastOffset = null;
  function measure() {
    maxScroll = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight,
    );
  }
  function update() {
    var y = window.scrollY || 0;
    var fraction = maxScroll
      ? Math.min(1, Math.max(0, y / maxScroll))
      : 0;
    var offset = Math.round(circumference * (1 - fraction) * 100) / 100;
    if (offset !== lastOffset) {
      lastOffset = offset;
      progress.style.strokeDashoffset = String(offset);
    }
    var show = y > 320;
    if (show !== visible) {
      visible = show;
      link.classList.toggle("is-visible", show);
    }
  }
  function refresh() {
    measure();
    update();
  }

  refresh();
  if (typeof ResizeObserver === "function") {
    new ResizeObserver(refresh).observe(document.body);
  }
  if (motionAvailable() && typeof Motion.scroll === "function") {
    Motion.scroll(update);
    window.addEventListener("resize", refresh, { passive: true });
  } else {
    var scheduled = false;
    function scheduleUpdate() {
      if (scheduled) return;
      scheduled = true;
      window.requestAnimationFrame(function () {
        scheduled = false;
        update();
      });
    }
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", refresh, { passive: true });
  }
}

/* ---------- Consistent in-page scrolling ---------- */
function initSmoothAnchors() {
  var scrollControls = null;

  function cancelScroll() {
    if (scrollControls && scrollControls.stop) scrollControls.stop();
    scrollControls = null;
    cancelSmoothScroll();
  }
  function cancelForKey(event) {
    if (
      [
        "ArrowDown",
        "ArrowUp",
        "PageDown",
        "PageUp",
        "Home",
        "End",
        " ",
      ].includes(event.key)
    )
      cancelScroll();
  }
  /* Wheel input retargets a Lenis glide from its current position; only the
     fallback Motion path needs an explicit stop. */
  window.addEventListener(
    "wheel",
    function () {
      if (scrollControls) cancelScroll();
    },
    { passive: true },
  );
  window.addEventListener("touchstart", cancelScroll, { passive: true });
  window.addEventListener("keydown", cancelForKey);
  window.addEventListener("popstate", cancelScroll);
  window.addEventListener("hashchange", cancelScroll);

  document.addEventListener("click", function (event) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    var link = event.target.closest
      ? event.target.closest('a[href^="#"]')
      : null;
    if (!link || link.classList.contains("skip-link")) return;
    var hash = link.getAttribute("href");
    if (!hash || hash === "#" || hash.indexOf("#/") === 0) return;
    if (window.__homeVisible === false) return;

    var target;
    try {
      target = document.getElementById(decodeURIComponent(hash.slice(1)));
    } catch (error) {
      return;
    }
    if (!target) return;

    event.preventDefault();
    if (window.location.hash !== hash) window.history.pushState(null, "", hash);

    var destination = scrollTopForElement(target);
    cancelScroll();
    var start = window.scrollY;
    var distance = destination - start;
    if (prefersReduced() || Math.abs(distance) < 1) {
      scrollInstant(destination);
      if (window.__syncNav) window.__syncNav();
      return;
    }

    var duration = Math.min(980, Math.max(620, Math.abs(distance) * 0.45));
    if (smoothScrollAvailable()) {
      scrollToY(destination, {
        duration: duration,
        easing: SMOOTH_SCROLL_EASE,
        onComplete: function () {
          if (window.__syncNav) window.__syncNav();
        },
      });
      return;
    }
    if (!motionAvailable()) {
      window.scrollTo({ top: destination, left: 0, behavior: "smooth" });
      return;
    }
    scrollControls = motionNumber(start, destination, duration / 1000, function (
      latest,
    ) {
      window.scrollTo({
        top: Math.round(latest),
        left: 0,
        behavior: "instant",
      });
    });
    if (scrollControls && scrollControls.finished) {
      scrollControls.finished.then(
        function () {
          scrollControls = null;
          if (window.__syncNav) window.__syncNav();
        },
        function () {
          scrollControls = null;
        },
      );
    }
  });
}

/* ---------- Scrollspy ---------- */
function initScrollSpy() {
  var navLinks = $$("[data-nav]");
  if (!navLinks.length) return;
  var sections = {};
  navLinks.forEach(function (link) {
    var id = link.getAttribute("data-nav");
    if (!id || sections[id]) return;
    var el = document.getElementById(id);
    if (el) sections[id] = el;
  });
  function setActive(id) {
    navLinks.forEach(function (link) {
      if (id && link.getAttribute("data-nav") === id)
        link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  window.__setNavActive = setActive;

  function syncAtScroll() {
    if (window.__homeVisible === false) return;
    var probe = window.scrollY + window.innerHeight * 0.4;
    var current = null;
    Object.keys(sections).forEach(function (id) {
      var el = sections[id];
      var top = el.getBoundingClientRect().top + window.scrollY;
      if (probe >= top && probe < top + el.offsetHeight) current = id;
    });
    setActive(current);
  }
  window.__syncNav = syncAtScroll;

  if (!("IntersectionObserver" in window)) return;
  var hero = document.getElementById("top");
  var observer = new IntersectionObserver(
    function (entries) {
      if (window.__homeVisible === false) return;
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        if (entry.target.id === "top") setActive(null);
        else setActive(entry.target.id);
      });
    },
    { rootMargin: "-35% 0px -55% 0px", threshold: 0 },
  );
  Object.keys(sections).forEach(function (id) {
    observer.observe(sections[id]);
  });
  if (hero) observer.observe(hero);
}

/* ---------- Copy email ---------- */
function initCopyEmail() {
  var button = $(".copy-btn");
  var status = $("#copy-status");
  if (!button || !status || typeof PROFILE === "undefined") return;
  var timer = null;
  function show() {
    button.classList.add("is-copied");
    button.setAttribute("aria-label", "Email address copied");
    status.textContent = "Copied";
    status.classList.add("is-visible");
    window.clearTimeout(timer);
    timer = window.setTimeout(function () {
      button.classList.remove("is-copied");
      button.setAttribute("aria-label", "Copy email address");
      status.textContent = "";
      status.classList.remove("is-visible");
    }, 2000);
  }
  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (error) {
      ok = false;
    }
    document.body.removeChild(area);
    return ok;
  }
  button.addEventListener("click", function () {
    var email = PROFILE.email;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(email).then(show, function () {
        if (fallbackCopy(email)) show();
      });
    } else if (fallbackCopy(email)) {
      show();
    }
  });
}
