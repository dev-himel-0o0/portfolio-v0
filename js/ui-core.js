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
  function now() {
    return window.performance && performance.now
      ? performance.now()
      : Date.now();
  }

  function hide() {
    if (finished) return;
    finished = true;
    window.clearTimeout(maxTimer);
    var wait = Math.max(0, (prefersReduced() ? 0 : 320) - (now() - started));
    window.setTimeout(function () {
      loader.classList.add("is-leaving");
      var removed = false;
      function done() {
        if (removed) return;
        removed = true;
        loader.classList.remove("is-leaving");
        loader.hidden = true;
        window.__loaderDone = true;
      }
      if (prefersReduced()) {
        done();
        return;
      }
      var fallback = window.setTimeout(done, 420);
      loader.addEventListener("transitionend", function onEnd(event) {
        if (event.target !== loader) return;
        loader.removeEventListener("transitionend", onEnd);
        window.clearTimeout(fallback);
        done();
      });
    }, wait);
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
  if (!("IntersectionObserver" in window) || prefersReduced()) {
    items.forEach(function (el) {
      el.classList.add("is-revealed");
    });
    window.__revealsReady = true;
    return;
  }
  var observer = new IntersectionObserver(
    function (entries, obs) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 },
  );
  items.forEach(function (el) {
    observer.observe(el);
  });
  window.__revealsReady = true;
}

/* ---------- Theme toggle ---------- */
function initTheme() {
  var toggle = $(".theme-toggle");
  if (!toggle) return;
  var meta = $('meta[name="theme-color"]');
  function applyLabel() {
    var dark = root.dataset.theme === "dark";
    var label = dark ? "Switch to light theme" : "Switch to dark theme";
    toggle.setAttribute("aria-label", label);
    toggle.setAttribute("title", label);
    if (meta) meta.setAttribute("content", dark ? "#111111" : "#ffffff");
  }
  applyLabel();
  toggle.addEventListener("click", function () {
    var next = root.dataset.theme === "dark" ? "light" : "dark";
    root.classList.add("theme-anim");
    root.dataset.theme = next;
    try {
      localStorage.setItem("portfolio-theme", next);
    } catch (error) {}
    applyLabel();
    window.setTimeout(function () {
      root.classList.remove("theme-anim");
    }, 260);
  });
}

/* ---------- Mobile menu ---------- */
function initMenu() {
  var button = $(".menu-btn");
  var menu = $("#mobile-menu");
  if (!button || !menu) return;
  function setOpen(open, returnFocus) {
    menu.classList.toggle("is-open", open);
    button.setAttribute("aria-expanded", open ? "true" : "false");
    button.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (!open && returnFocus) button.focus();
  }
  button.addEventListener("click", function (event) {
    event.stopPropagation();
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
      setOpen(false, false);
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
