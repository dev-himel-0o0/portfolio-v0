/* Hash router + detail pages (projects, essays, 404) rendered from the data files. */
"use strict";
/* ---------- Hash router & detail views ---------- */
function initRouter() {
  var homeView = $("#home-view");
  var detailView = $("#detail-view");
  var metaDesc = $('meta[name="description"]');
  var defaultTitle = document.title;
  var defaultDesc = metaDesc ? metaDesc.getAttribute("content") : "";
  var homeVisible = true;
  var homeScrollY = 0;
  var lastTrigger = null;
  var initialRoute = true;
  var projectBySlug = {};
  var postBySlug = {};
  PROJECTS.forEach(function (project) {
    projectBySlug[project.slug] = project;
  });
  POSTS.forEach(function (post) {
    postBySlug[post.slug] = post;
  });

  window.__homeVisible = true;
  window.addEventListener(
    "scroll",
    function () {
      if (homeVisible) homeScrollY = window.scrollY;
    },
    { passive: true },
  );

  homeView.addEventListener("click", function (event) {
    var trigger = event.target.closest
      ? event.target.closest('a[href^="#/"]')
      : null;
    if (trigger) lastTrigger = trigger;
  });

  function setMeta(title, description) {
    document.title = title;
    if (metaDesc) metaDesc.setAttribute("content", description);
  }
  function jumpTo(top) {
    scrollInstant(top);
  }
  function focusEl(el) {
    if (!el) return;
    try {
      el.focus({ preventScroll: true });
    } catch (error) {
      el.focus();
    }
  }
  function setHomeVisible(show) {
    homeView.hidden = !show;
    detailView.hidden = show;
    homeVisible = show;
    window.__homeVisible = show;
  }
  function stopEnterAnimation(view) {
    if (view.__enterTimer) window.clearTimeout(view.__enterTimer);
    view.__enterTimer = null;
    if (view.__enterAnim && view.__enterAnim.stop) view.__enterAnim.stop();
    view.__enterAnim = null;
    view.classList.remove("is-entering");
    motionClear(view);
  }
  function animateView(view) {
    if (!view || prefersReduced() || !motionAvailable()) {
      if (view) motionClear(view);
      return;
    }
    stopEnterAnimation(view);
    void view.offsetWidth;
    view.classList.add("is-entering");
    var controls = motionAnimate(
      view,
      { opacity: [0.72, 1], y: ["100vh", "0vh"] },
      { duration: 0.68, ease: MOTION_VIEW_EASE },
    );
    view.__enterAnim = controls;
    if (!controls || !controls.finished) {
      stopEnterAnimation(view);
      return;
    }
    var settled = false;
    function finish() {
      if (settled) return;
      settled = true;
      if (view.__enterAnim !== controls) return;
      if (view.__enterTimer) window.clearTimeout(view.__enterTimer);
      view.__enterTimer = null;
      view.__enterAnim = null;
      view.classList.remove("is-entering");
      motionClearSoon(view);
    }
    controls.finished.then(finish, finish);
    view.__enterTimer = window.setTimeout(finish, 1100);
  }
  function stopHomeSettle() {
    if (homeView.__settleTimer) window.clearTimeout(homeView.__settleTimer);
    homeView.__settleTimer = null;
    if (homeView.__settleAnim && homeView.__settleAnim.stop)
      homeView.__settleAnim.stop();
    homeView.__settleAnim = null;
    motionClearSoon(homeView);
  }
  function animateHomeSettle() {
    if (prefersReduced() || !motionAvailable()) {
      motionClear(homeView);
      return;
    }
    stopHomeSettle();
    void homeView.offsetWidth;
    var controls = motionAnimate(
      homeView,
      { opacity: [0.82, 1], y: [12, 0] },
      { duration: 0.62, ease: MOTION_VIEW_EASE },
    );
    if (!controls || !controls.finished) {
      motionClearSoon(homeView);
      return;
    }
    homeView.__settleAnim = controls;
    var settled = false;
    function finish() {
      if (settled) return;
      settled = true;
      if (homeView.__settleAnim !== controls) return;
      homeView.__settleAnim = null;
      if (homeView.__settleTimer)
        window.clearTimeout(homeView.__settleTimer);
      homeView.__settleTimer = null;
      motionClearSoon(homeView);
    }
    controls.finished.then(finish, finish);
    homeView.__settleTimer = window.setTimeout(finish, 1000);
  }
  function clearDetailExitStyles() {
    if (detailView.__exitTimer) window.clearTimeout(detailView.__exitTimer);
    detailView.__exitTimer = null;
    var exitAnim = detailView.__exitAnim;
    detailView.__exitAnim = null;
    if (exitAnim && exitAnim.stop) exitAnim.stop();
    detailView.classList.remove("is-exiting-back");
    [
      "position",
      "inset",
      "z-index",
      "width",
      "height",
      "overflow-y",
      "overscroll-behavior",
      "background",
    ].forEach(function (property) {
      detailView.style.removeProperty(property);
    });
    detailView.removeAttribute("data-lenis-prevent");
    motionClearSoon(detailView);
    detailView.hidden = true;
  }
  function finishDetailExit() {
    clearDetailExitStyles();
  }
  function prepareDetailExit() {
    stopEnterAnimation(detailView);

    var detailScrollY = window.scrollY;
    detailView.hidden = false;
    detailView.style.position = "fixed";
    detailView.style.inset = "0";
    detailView.style.zIndex = "80";
    detailView.style.width = "100%";
    detailView.style.height = "100vh";
    detailView.style.height = "100dvh";
    detailView.style.overflowY = "auto";
    detailView.style.overscrollBehavior = "contain";
    detailView.style.background = "var(--bg)";
    detailView.setAttribute("data-lenis-prevent", "");
    detailView.scrollTop = detailScrollY;
  }
  function animateDetailExit() {
    if (prefersReduced() || !motionAvailable()) {
      clearDetailExitStyles();
      return;
    }
    if (detailView.__exitTimer) window.clearTimeout(detailView.__exitTimer);
    detailView.__exitTimer = null;
    var priorExit = detailView.__exitAnim;
    detailView.__exitAnim = null;
    if (priorExit && priorExit.stop) priorExit.stop();
    detailView.classList.remove("is-exiting-back");
    motionClear(detailView);
    void detailView.offsetWidth;
    detailView.classList.add("is-exiting-back");
    var controls = motionAnimate(
      detailView,
      { opacity: [1, 0.72], y: ["0vh", "100vh"] },
      { duration: 0.56, ease: MOTION_VIEW_EASE },
    );
    detailView.__exitAnim = controls;
    if (!controls || !controls.finished) {
      clearDetailExitStyles();
      return;
    }
    var settled = false;
    function finish() {
      if (settled) return;
      settled = true;
      if (detailView.__exitAnim !== controls) return;
      clearDetailExitStyles();
    }
    controls.finished.then(finish, finish);
    detailView.__exitTimer = window.setTimeout(finish, 1000);
  }
  function chipList(items) {
    return items
      .map(function (item) {
        return '<span class="chip">' + esc(item) + "</span>";
      })
      .join("");
  }
  function extLink(cls, href, label) {
    return (
      '<a class="' +
      cls +
      '" href="' +
      esc(href) +
      '" target="_blank" rel="noopener">' +
      esc(label) +
      ' <span class="arrow" aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a>'
    );
  }
  function pad(num) {
    return (num < 10 ? "0" : "") + num;
  }

  function renderProject(project) {
    var index = PROJECTS.indexOf(project);
    var total = PROJECTS.length;
    var prev = PROJECTS[(index - 1 + total) % total];
    var next = PROJECTS[(index + 1) % total];
    var overview = project.overview
      .map(function (text) {
        return "<p>" + fmt(text) + "</p>";
      })
      .join("");
    var challenges = project.challenges
      .map(function (item) {
        return (
          '<div class="challenge"><h3>' +
          fmt(item.title) +
          "</h3><p>" +
          fmt(item.text) +
          "</p></div>"
        );
      })
      .join("");
    var improvements = project.improvements
      .map(function (item) {
        return "<li>" + fmt(item) + "</li>";
      })
      .join("");
    var proofChip = project.proof
      ? '<span class="chip">' + esc(project.proof) + "</span>"
      : "";
    detailView.innerHTML =
      '<article class="detail">' +
      '<div class="detail-wrap">' +
      '<div class="detail-top"><a class="back-link" href="#work">← All work</a><span>' +
      pad(index + 1) +
      " / " +
      pad(total) +
      "</span></div>" +
      '<header class="detail-head">' +
      '<p class="eyebrow"><span class="eyebrow-index">' +
      pad(index + 1) +
      "</span> / " +
      esc(project.category) +
      "</p>" +
      '<h1 tabindex="-1">' +
      esc(project.title) +
      "</h1>" +
      '<p class="detail-summary">' +
      fmt(project.summary) +
      "</p>" +
      '<div class="detail-actions">' +
      extLink("btn btn-primary", project.liveUrl, project.liveLabel) +
      extLink("btn btn-outline", project.repoUrl, "GitHub repository") +
      "</div>" +
      '<div class="chip-row detail-stack">' +
      chipList(project.stack) +
      proofChip +
      "</div>" +
      "</header>" +
      '<figure class="detail-cover"><img src="' +
      esc(project.cover) +
      '" width="1600" height="1000" alt="' +
      esc(project.coverAlt) +
      '" decoding="async"></figure>' +
      '<div class="detail-body">' +
      "<h2>Overview</h2>" +
      overview +
      "<h2>Challenges</h2>" +
      challenges +
      '<h2>What I’d improve next</h2><ul class="improve-list">' +
      improvements +
      "</ul>" +
      "</div>" +
      '<footer class="detail-foot">' +
      '<nav class="detail-nav" aria-label="More projects">' +
      '<a href="#/work/' +
      esc(prev.slug) +
      '">← ' +
      esc(prev.title) +
      "</a>" +
      '<a href="#/work/' +
      esc(next.slug) +
      '">' +
      esc(next.title) +
      " →</a>" +
      '<a href="#work">All work</a>' +
      "</nav>" +
      '<a class="detail-cta" href="#contact">Have something similar in mind? Let’s talk →</a>' +
      "</footer>" +
      "</div>" +
      "</article>";
    setMeta(project.title + " — Shahadat Himel", project.summary);
    if (window.__setNavActive) window.__setNavActive("work");
  }

  function postBlocks(blocks) {
    return blocks
      .map(function (block) {
        if (block.type === "h2") return "<h2>" + fmt(block.text) + "</h2>";
        if (block.type === "p") return "<p>" + fmt(block.text) + "</p>";
        if (block.type === "note")
          return '<p class="post-note">' + fmt(block.text) + "</p>";
        if (block.type === "code")
          return (
            '<pre class="code-block" tabindex="0" aria-label="Code example"><code>' +
            esc(block.code) +
            "</code></pre>"
          );
        if (block.type === "list") {
          return (
            "<ul>" +
            block.items
              .map(function (item) {
                return "<li>" + fmt(item) + "</li>";
              })
              .join("") +
            "</ul>"
          );
        }
        return "";
      })
      .join("");
  }

  function renderPost(post) {
    var index = POSTS.indexOf(post);
    var other = POSTS[(index + 1) % POSTS.length];
    var meta =
      "<span>" +
      esc(post.date) +
      '</span><span aria-hidden="true">·</span><span>' +
      esc(post.readTime) +
      '</span><span aria-hidden="true">·</span><span>' +
      esc(post.tags.join(" / ")) +
      "</span>";
    detailView.innerHTML =
      '<article class="detail post">' +
      '<div class="detail-wrap">' +
      '<div class="detail-top"><a class="back-link" href="#writing">← All writing</a><span>04 / Writing</span></div>' +
      '<header class="detail-head post-head">' +
      '<p class="post-meta">' +
      meta +
      "</p>" +
      '<h1 tabindex="-1">' +
      esc(post.title) +
      "</h1>" +
      '<p class="detail-summary">' +
      fmt(post.excerpt) +
      "</p>" +
      "</header>" +
      '<div class="post-body">' +
      postBlocks(post.body) +
      "</div>" +
      '<footer class="detail-foot">' +
      '<nav class="detail-nav" aria-label="More writing">' +
      '<a href="#/writing/' +
      esc(other.slug) +
      '">Next essay: ' +
      esc(other.title) +
      " →</a>" +
      '<a href="#writing">Back to all writing</a>' +
      "</nav>" +
      '<a class="detail-cta" href="#contact">Let’s talk →</a>' +
      "</footer>" +
      "</div>" +
      "</article>";
    setMeta(post.title + " — Shahadat Himel", post.excerpt);
    if (window.__setNavActive) window.__setNavActive("writing");
  }

  function renderNotFound() {
    detailView.innerHTML =
      '<article class="detail"><div class="detail-wrap not-found">' +
      '<p class="eyebrow"><span class="eyebrow-index">404</span> / Not found</p>' +
      '<h1 tabindex="-1">Nothing here.</h1>' +
      "<p>The page you were looking for does not exist or may have moved.</p>" +
      '<a class="btn btn-primary" href="#top">Back home <span class="arrow" aria-hidden="true">→</span></a>' +
      "</div></article>";
    setMeta(
      "Page not found — Shahadat Himel",
      "The requested page could not be found.",
    );
    if (window.__setNavActive) window.__setNavActive(null);
  }

  function showDetail(renderFn, animate) {
    finishDetailExit();
    stopHomeSettle();
    if (homeVisible) homeScrollY = window.scrollY;
    setHomeVisible(false);
    renderFn();
    jumpTo(0);
    var heading = detailView.querySelector("h1");
    focusEl(heading);
    if (animate) animateView(detailView);
  }

  function showHome(hash, animate) {
    var targetId = hash && hash.length > 1 ? hash.slice(1) : "";
    var wasDetail = !homeVisible;

    if (!wasDetail) {
      setMeta(defaultTitle, defaultDesc);
      if (window.__syncNav) window.__syncNav();
      return;
    }

    var slideOut = animate && !prefersReduced();
    if (slideOut) prepareDetailExit();
    else clearDetailExitStyles();
    homeView.hidden = false;
    detailView.hidden = !slideOut;
    homeVisible = true;
    window.__homeVisible = true;
    setMeta(defaultTitle, defaultDesc);
    if (window.__resetLoop) window.__resetLoop();

    function finishHomeNavigation() {
      if (window.__syncNav) window.__syncNav();
      if (slideOut) {
        animateHomeSettle();
        animateDetailExit();
      }
    }

    if (targetId === "main") {
      jumpTo(0);
      focusEl($("#main"));
      finishHomeNavigation();
      return;
    }

    if (targetId && targetId !== "top") {
      var target = document.getElementById(targetId);
      if (target) {
        window.requestAnimationFrame(function () {
          scrollToElementInstant(target);
          var heading = target.querySelector("h1, h2, h3");
          if (heading) {
            if (!heading.hasAttribute("tabindex"))
              heading.setAttribute("tabindex", "-1");
            focusEl(heading);
          }
          finishHomeNavigation();
        });
        return;
      }
    }

    if (targetId === "top") {
      jumpTo(0);
      focusEl($("#main"));
    } else {
      jumpTo(homeScrollY);
      focusEl(
        lastTrigger && document.body.contains(lastTrigger)
          ? lastTrigger
          : $("#main"),
      );
    }
    finishHomeNavigation();
  }

  function route() {
    var hash = window.location.hash || "";
    var animate = !initialRoute;
    initialRoute = false;
    if (hash.indexOf("#/") === 0) {
      var parts = hash
        .slice(2)
        .split("/")
        .filter(Boolean)
        .map(function (part) {
          try {
            return decodeURIComponent(part);
          } catch (error) {
            return part;
          }
        });
      if (
        parts.length === 2 &&
        parts[0] === "work" &&
        projectBySlug[parts[1]]
      ) {
        showDetail(function () {
          renderProject(projectBySlug[parts[1]]);
        }, animate);
        return;
      }
      if (
        parts.length === 2 &&
        parts[0] === "writing" &&
        postBySlug[parts[1]]
      ) {
        showDetail(function () {
          renderPost(postBySlug[parts[1]]);
        }, animate);
        return;
      }
      showDetail(renderNotFound, animate);
      return;
    }
    showHome(hash, animate);
  }

  var skip = $(".skip-link");
  if (skip) {
    skip.addEventListener("click", function (event) {
      event.preventDefault();
      var main = $("#main");
      if (main) main.focus();
    });
  }

  window.addEventListener("hashchange", route);
  route();
  window.requestAnimationFrame(function () {
    if (window.__syncNav) window.__syncNav();
  });
}
