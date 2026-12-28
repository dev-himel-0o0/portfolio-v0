/* "How I Ship with AI" ledger: tab rail, stage rendering, keyboard navigation. */
"use strict";
/* ---------- How I Ship with AI: seven-gate ledger ---------- */
function initLoop() {
  var rail = $(".loop-rail");
  var stage = $("#loop-stage");
  var status = $("#loop-status");
  if (!rail || !stage || typeof LOOP === "undefined" || !LOOP.length) return;
  var tabs = $$(".loop-tab", rail);
  if (!tabs.length) return;
  var indexById = {};
  var orientation = window.matchMedia
    ? window.matchMedia("(max-width: 820px)")
    : null;
  LOOP.forEach(function (gate, index) {
    indexById[gate.id] = index;
  });

  function pad2(value) {
    return (value < 10 ? "0" : "") + value;
  }

  function syncOrientation() {
    rail.setAttribute(
      "aria-orientation",
      orientation && orientation.matches ? "horizontal" : "vertical",
    );
  }
  if (orientation) {
    syncOrientation();
    if (orientation.addEventListener)
      orientation.addEventListener("change", syncOrientation);
    else if (orientation.addListener) orientation.addListener(syncOrientation);
  }

  function revealTab(tab) {
    if (rail.scrollWidth <= rail.clientWidth + 1) return;
    var tabRect = tab.getBoundingClientRect();
    var railRect = rail.getBoundingClientRect();
    if (tabRect.left < railRect.left + 8)
      rail.scrollLeft -= railRect.left + 8 - tabRect.left;
    else if (tabRect.right > railRect.right - 8)
      rail.scrollLeft += tabRect.right - railRect.right + 8;
  }

  function receiptHtml(receipt) {
    var links = (receipt.links || [])
      .map(function (link) {
        return (
          '<a href="' +
          esc(link.href) +
          '" target="_blank" rel="noopener">' +
          esc(link.label) +
          ' <span class="arrow" aria-hidden="true">↗</span><span class="sr-only"> on GitHub (opens in a new tab)</span></a>'
        );
      })
      .join("");
    var body = "";
    if (receipt.quote)
      body +=
        '<blockquote class="loop-quote">' +
        fmt(receipt.quote) +
        "</blockquote>";
    if (receipt.code)
      body +=
        '<pre class="loop-code" tabindex="0" aria-label="' +
        esc(receipt.label) +
        ' — source excerpt"><code>' +
        esc(receipt.code) +
        "</code></pre>";
    if (receipt.points && receipt.points.length) {
      body +=
        '<ul class="loop-points">' +
        receipt.points
          .map(function (point) {
            return "<li>" + fmt(point) + "</li>";
          })
          .join("") +
        "</ul>";
    }
    if (receipt.note)
      body += '<p class="loop-receipt-note">' + fmt(receipt.note) + "</p>";
    return (
      '<div class="loop-receipt">' +
      '<div class="loop-receipt-head">' +
      '<span class="loop-receipt-label">' +
      esc(receipt.label) +
      "</span>" +
      '<span class="loop-receipt-links">' +
      links +
      "</span>" +
      "</div>" +
      '<div class="loop-receipt-body">' +
      body +
      "</div>" +
      "</div>"
    );
  }

  function stageHtml(gate, index) {
    var isLast = index === LOOP.length - 1;
    var nextGate = isLast ? LOOP[0] : LOOP[index + 1];
    var nextLabel = isLast ? "Back to Frame" : "Next gate";
    var nextAria = isLast
      ? "Back to Frame"
      : "Next gate: " + nextGate.num + " " + nextGate.label;
    var arrow = isLast ? "↺" : "→";
    return (
      '<div class="loop-body">' +
      '<div class="loop-head">' +
      '<p class="loop-kicker">Gate ' +
      esc(gate.num) +
      " / " +
      pad2(LOOP.length) +
      "</p>" +
      '<h3 class="loop-stage-title">' +
      esc(gate.title) +
      "</h3>" +
      "</div>" +
      '<p class="loop-pov"><strong>Point of view</strong>' +
      fmt(gate.pov) +
      "</p>" +
      '<div class="loop-moves">' +
      '<div class="loop-move"><p class="loop-move-label">AI’s move</p><p class="loop-move-text">' +
      fmt(gate.ai) +
      "</p></div>" +
      '<div class="loop-move is-owner"><p class="loop-move-label">My move</p><p class="loop-move-text">' +
      fmt(gate.mine) +
      "</p></div>" +
      "</div>" +
      receiptHtml(gate.receipt) +
      '<div class="loop-stage-foot">' +
      '<p class="loop-gate"><span class="loop-gate-label">Gate</span><span class="loop-gate-text">' +
      fmt(gate.gate) +
      "</span></p>" +
      '<button class="btn btn-outline btn-sm loop-next" type="button" data-loop-next="' +
      esc(nextGate.id) +
      '" aria-label="' +
      esc(nextAria) +
      '">' +
      nextLabel +
      ' <span class="arrow" aria-hidden="true">' +
      arrow +
      "</span></button>" +
      "</div>" +
      "</div>"
    );
  }

  function bringPanelIntoView() {
    var panel = stage.closest ? stage.closest(".loop-panel") : null;
    if (!panel) return;
    var header = document.querySelector(".site-header");
    var margin = (header ? header.getBoundingClientRect().height : 0) + 12;
    var rect = panel.getBoundingClientRect();
    if (rect.top >= margin && rect.top <= window.innerHeight * 0.4) return;
    var top = rect.top + window.scrollY - margin;
    window.scrollTo({
      top: Math.max(0, top),
      behavior: prefersReduced() ? "instant" : "smooth",
    });
  }

  function select(index, moveFocus) {
    var gate = LOOP[index];
    if (!gate) return;
    tabs.forEach(function (tab, tabIndex) {
      var active = tabIndex === index;
      tab.setAttribute("aria-selected", active ? "true" : "false");
      tab.tabIndex = active ? 0 : -1;
    });
    stage.setAttribute("aria-labelledby", tabs[index].id);
    stage.innerHTML = stageHtml(gate, index);
    var body = stage.querySelector(".loop-body");
    if (body && motionAvailable() && !prefersReduced()) {
      motionRun(
        body,
        { opacity: [0, 1], y: [5, 0] },
        { duration: 0.24, ease: MOTION_STAGE_EASE },
      );
    }
    if (status)
      status.textContent =
        "Gate " +
        gate.num +
        " of " +
        pad2(LOOP.length) +
        ": " +
        gate.label +
        ". " +
        gate.title;
    revealTab(tabs[index]);
    if (moveFocus) {
      try {
        tabs[index].focus({ preventScroll: true });
      } catch (error) {
        tabs[index].focus();
      }
    }
  }

  rail.addEventListener("click", function (event) {
    var tab = event.target.closest ? event.target.closest(".loop-tab") : null;
    if (!tab || !rail.contains(tab)) return;
    var index = indexById[tab.getAttribute("data-loop")];
    if (typeof index === "number") select(index, false);
  });

  rail.addEventListener("keydown", function (event) {
    var tab = event.target.closest ? event.target.closest(".loop-tab") : null;
    if (!tab || event.altKey || event.ctrlKey || event.metaKey) return;
    var current = tabs.indexOf(tab);
    var next = null;
    if (event.key === "ArrowDown" || event.key === "ArrowRight")
      next = (current + 1) % tabs.length;
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft")
      next = (current - 1 + tabs.length) % tabs.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = tabs.length - 1;
    if (next === null) return;
    event.preventDefault();
    select(next, true);
  });

  stage.addEventListener("click", function (event) {
    var next = event.target.closest
      ? event.target.closest("[data-loop-next]")
      : null;
    if (!next) return;
    var index = indexById[next.getAttribute("data-loop-next")];
    if (typeof index === "number") {
      select(index, true);
      bringPanelIntoView();
    }
  });

  var details = $("#workflow-details");
  if (details) {
    var detailsBody = details.querySelector(".workflow-details-body");
    var detailsIcon = details.querySelector(".workflow-details-icon");
    function iconRotation() {
      var transform = window.getComputedStyle(detailsIcon).transform;
      if (!transform || transform === "none") return 0;
      var match = transform.match(/matrix\(([^)]+)\)/);
      if (!match) return 0;
      var parts = match[1].split(",").map(parseFloat);
      if (parts.length < 4) return 0;
      var angle = (Math.atan2(parts[1], parts[0]) * 180) / Math.PI;
      return Math.round(angle) || 0;
    }
    function stopDetailsIcon() {
      if (details.__iconTimer) window.clearTimeout(details.__iconTimer);
      details.__iconTimer = null;
      if (details.__iconAnim && details.__iconAnim.stop)
        details.__iconAnim.stop();
      details.__iconAnim = null;
    }
    details.addEventListener("toggle", function () {
      if (!detailsBody || !detailsIcon) return;
      var open = details.open;
      if (details.__bodyAnim && details.__bodyAnim.stop)
        details.__bodyAnim.stop();
      details.__bodyAnim = null;
      motionClear(detailsBody);
      if (!motionAvailable() || prefersReduced()) {
        stopDetailsIcon();
        details.classList.toggle("is-open", open);
        motionClear(detailsIcon);
        return;
      }
      var fromAngle = iconRotation();
      var toAngle = open ? 180 : 0;
      stopDetailsIcon();
      if (open) {
        details.__bodyAnim = motionRun(
          detailsBody,
          { opacity: [0, 1], y: [6, 0] },
          { duration: 0.3, ease: MOTION_EASE },
        );
      }
      var iconAnim = motionAnimate(
        detailsIcon,
        { rotate: [fromAngle, toAngle] },
        { duration: open ? 0.3 : 0.24, ease: MOTION_EASE },
      );
      if (!iconAnim || !iconAnim.finished) {
        details.classList.toggle("is-open", open);
        motionClearSoon(detailsIcon);
        return;
      }
      details.__iconAnim = iconAnim;
      var settled = false;
      function finishIcon() {
        if (settled) return;
        settled = true;
        if (details.__iconAnim !== iconAnim) return;
        details.__iconAnim = null;
        if (details.__iconTimer) window.clearTimeout(details.__iconTimer);
        details.__iconTimer = null;
        details.classList.toggle("is-open", open);
        motionClearSoon(detailsIcon);
      }
      iconAnim.finished.then(finishIcon, finishIcon);
      details.__iconTimer = window.setTimeout(finishIcon, 700);
    });
  }

  window.__resetLoop = function () {
    select(0, false);
  };
  select(0, false);
}
