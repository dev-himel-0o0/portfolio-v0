const { chromium } = require("playwright-core");
const BASE = "http://127.0.0.1:4173/";
const EXE = "/usr/bin/google-chrome-stable";
const results = [];
function check(name, cond, detail) {
  results.push({ name, ok: !!cond, detail: cond ? undefined : detail });
  if (!cond)
    console.log(
      "FAIL:",
      name,
      detail === undefined ? "" : JSON.stringify(detail).slice(0, 2000),
    );
}

async function open(browser, opts = {}) {
  const context = await browser.newContext({
    viewport: opts.viewport || { width: 1280, height: 800 },
    colorScheme: opts.colorScheme || "light",
    reducedMotion: opts.reducedMotion || "no-preference",
    javaScriptEnabled: opts.javaScriptEnabled !== false,
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const errors = [];
  const requests = [];
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning")
      errors.push("[" + m.type() + "] " + m.text());
  });
  page.on("pageerror", (e) => errors.push("[pageerror] " + e.message));
  page.on("requestfailed", (r) =>
    errors.push(
      "[requestfailed] " +
        r.url() +
        " " +
        (r.failure() && r.failure().errorText),
    ),
  );
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push("[http " + r.status() + "] " + r.url());
  });
  page.on("request", (r) => requests.push(r.url()));
  return { context, page, errors, requests };
}

async function delayPortrait(page, ms) {
  await page.route("**/assets/portrait.webp", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, ms));
    try {
      await route.continue();
    } catch (error) {}
  });
}

function externalRequests(requests) {
  return requests.filter(
    (url) => /^https?:/.test(url) && !url.startsWith(BASE),
  );
}

async function loaderSnapshot(page) {
  return await page.evaluate(() => {
    const loader = document.getElementById("page-loader");
    const name = loader.querySelector(".page-loader-name");
    const track = loader.querySelector(".page-loader-track");
    const bar = loader.querySelector(".page-loader-bar");
    const box = loader.getBoundingClientRect();
    const cs = getComputedStyle(loader);
    const ns = getComputedStyle(name);
    const ts = getComputedStyle(track);
    const bs = getComputedStyle(bar);
    const isGray = (value) => {
      const parts = (String(value).match(/[\d.]+/g) || []).map(Number);
      return (
        parts.length >= 3 && parts[0] === parts[1] && parts[1] === parts[2]
      );
    };
    return {
      display: cs.display,
      position: cs.position,
      zIndex: cs.zIndex,
      bg: cs.backgroundColor,
      color: cs.color,
      opacity: parseFloat(cs.opacity),
      visibility: cs.visibility,
      transitionProperty: cs.transitionProperty,
      transitionDuration: cs.transitionDuration,
      box: {
        x: Math.round(box.x),
        y: Math.round(box.y),
        w: Math.round(box.width),
        h: Math.round(box.height),
      },
      vw: innerWidth,
      vh: innerHeight,
      ariaHidden: loader.getAttribute("aria-hidden"),
      text: name.textContent.trim(),
      nameColor: ns.color,
      nameSize: ns.fontSize,
      trackW: Math.round(track.getBoundingClientRect().width),
      trackBg: ts.backgroundColor,
      barBg: bs.backgroundColor,
      barAnim: bs.animationName,
      barPlay: bs.animationPlayState,
      barWidth: Math.round(bar.getBoundingClientRect().width),
      mono: [
        cs.backgroundColor,
        cs.color,
        ns.color,
        ts.backgroundColor,
        bs.backgroundColor,
      ].every(isGray),
      hidden: loader.hidden,
      htmlClass: document.documentElement.className,
      loaderDone: window.__loaderDone,
      heroPresent: !!document.getElementById("hero-title"),
      sw: document.documentElement.scrollWidth,
      iw: innerWidth,
    };
  });
}

async function waitForLeaving(page) {
  await page.waitForFunction(
    () => {
      const loader = document.getElementById("page-loader");
      return (
        !!loader && loader.classList.contains("is-leaving") && !loader.hidden
      );
    },
    null,
    { timeout: 5000, polling: "raf" },
  );
  return await page.evaluate(() => {
    const loader = document.getElementById("page-loader");
    const cs = getComputedStyle(loader);
    return {
      leaving: loader.classList.contains("is-leaving"),
      hidden: loader.hidden,
      opacity: parseFloat(cs.opacity),
      pointer: cs.pointerEvents,
      transitionDuration: cs.transitionDuration,
    };
  });
}

async function settleScroll(page) {
  await page.evaluate(async () => {
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    let last = -1;
    for (let i = 0; i < 30; i++) {
      if (window.scrollY === last) break;
      last = window.scrollY;
      await sleep(50);
    }
  });
  await page.waitForTimeout(120);
}

(async () => {
  const browser = await chromium.launch({
    executablePath: EXE,
    headless: true,
    args: ["--no-sandbox", "--font-render-hinting=none"],
  });

  /* ================= 1. Loader: markup, light theme, fade-out, dismissal ================= */
  {
    const { context, page, errors, requests } = await open(browser);
    await delayPortrait(page, 700);
    await page.goto(BASE, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(140);
    const st = await loaderSnapshot(page);
    check(
      "loader light: fixed full-viewport overlay, grid centered, z-index 200",
      st.display === "grid" &&
        st.position === "fixed" &&
        st.zIndex === "200" &&
        st.box.x === 0 &&
        st.box.y === 0 &&
        st.box.w === st.vw &&
        st.box.h === st.vh,
      st,
    );
    check(
      "loader light: aria-hidden, wordmark, track and animated bar",
      st.ariaHidden === "true" &&
        st.text === "Shahadat Himel" &&
        st.trackW === 120 &&
        st.barAnim === "loader-slide" &&
        st.barPlay === "running" &&
        st.barWidth > 0 &&
        st.barWidth < st.trackW,
      st,
    );
    check(
      "loader light: light monochrome palette + configured fade transition",
      st.bg === "rgb(255, 255, 255)" &&
        st.nameColor === "rgb(0, 0, 0)" &&
        st.trackBg === "rgb(224, 224, 224)" &&
        st.barBg === "rgb(17, 17, 17)" &&
        st.mono &&
        st.opacity === 1 &&
        st.visibility === "visible" &&
        /opacity/.test(st.transitionProperty) &&
        st.transitionDuration.includes("0.28s"),
      st,
    );
    check(
      "loader light: visible while page still loading, content already in DOM",
      st.hidden === false &&
        st.loaderDone === false &&
        st.htmlClass.includes("js") &&
        st.heroPresent &&
        st.sw <= st.iw,
      st,
    );
    await page.screenshot({
      path: "/tmp/opencode/test/motion-loader-light-1280.png",
    });
    const leaving = await waitForLeaving(page);
    check(
      "loader light: leaving state fades with pointer-events none before removal",
      leaving.leaving &&
        !leaving.hidden &&
        leaving.pointer === "none" &&
        leaving.opacity <= 1 &&
        leaving.transitionDuration.includes("0.28s"),
      leaving,
    );
    await page.waitForFunction(
      () =>
        window.__loaderDone === true &&
        document.getElementById("page-loader").hidden === true,
      null,
      { timeout: 4000 },
    );
    const done = await page.evaluate(() => {
      const loader = document.getElementById("page-loader");
      const cs = getComputedStyle(loader);
      return {
        hidden: loader.hidden,
        display: cs.display,
        leaving: loader.classList.contains("is-leaving"),
        loaderDone: window.__loaderDone,
        view: loader.getClientRects().length,
      };
    });
    check(
      "loader light: removed from layout once loaded",
      done.hidden &&
        done.loaderDone &&
        done.display === "none" &&
        !done.leaving &&
        done.view === 0,
      done,
    );
    await page.evaluate(() =>
      window.scrollTo({ top: 300, behavior: "instant" }),
    );
    const after = await page.evaluate(() => ({
      y: Math.round(window.scrollY),
      sw: document.documentElement.scrollWidth,
      iw: innerWidth,
    }));
    check(
      "loader light: page scrolls normally after dismissal",
      after.y > 100 && after.sw <= after.iw,
      after,
    );
    check(
      "loader light: zero external requests, no errors",
      externalRequests(requests).length === 0 && errors.length === 0,
      { ext: externalRequests(requests), errors },
    );
    await context.close();
  }

  /* ================= 2. Loader: dark theme + mobile layout ================= */
  {
    const { context, page, errors, requests } = await open(browser, {
      colorScheme: "dark",
    });
    await delayPortrait(page, 650);
    await page.goto(BASE, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(140);
    const st = await loaderSnapshot(page);
    const meta = await page.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      meta: document.querySelector("meta[name=theme-color]").content,
    }));
    check(
      "loader dark: follows dark theme tokens before paint",
      meta.theme === "dark" &&
        meta.meta === "#111111" &&
        st.bg === "rgb(17, 17, 17)" &&
        st.nameColor === "rgb(245, 245, 245)" &&
        st.trackBg === "rgb(43, 43, 43)" &&
        st.barBg === "rgb(245, 245, 245)" &&
        st.mono,
      { meta, st },
    );
    await page.screenshot({
      path: "/tmp/opencode/test/motion-loader-dark-1280.png",
    });
    await waitForLeaving(page);
    await page.waitForFunction(() => window.__loaderDone === true, null, {
      timeout: 4000,
    });
    check(
      "loader dark: dismisses, no external requests/errors",
      (await page.evaluate(
        () =>
          window.__loaderDone && document.getElementById("page-loader").hidden,
      )) &&
        externalRequests(requests).length === 0 &&
        errors.length === 0,
      { ext: externalRequests(requests), errors },
    );
    await context.close();
  }
  {
    const { context, page, errors } = await open(browser, {
      viewport: { width: 375, height: 812 },
    });
    await delayPortrait(page, 650);
    await page.goto(BASE, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(140);
    const st = await loaderSnapshot(page);
    const centered = await page.evaluate(() => {
      const track = document
        .querySelector(".page-loader-track")
        .getBoundingClientRect();
      const name = document
        .querySelector(".page-loader-name")
        .getBoundingClientRect();
      const inner = document
        .querySelector(".page-loader-inner")
        .getBoundingClientRect();
      return {
        trackX: Math.round(track.x),
        trackW: Math.round(track.width),
        trackY: Math.round(track.y),
        nameCenter: Math.round(name.x + name.width / 2),
        innerCenter: Math.round(inner.x + inner.width / 2),
        innerMidY: Math.round(inner.y + inner.height / 2),
      };
    });
    check(
      "loader mobile 375: full-viewport, track centered, no overflow",
      st.box.w === 375 &&
        st.box.h === 812 &&
        st.sw <= st.iw &&
        Math.abs(centered.trackX - (375 - 120) / 2) <= 1 &&
        Math.abs(centered.nameCenter - 187.5) <= 1 &&
        Math.abs(centered.innerMidY - 406) <= 1,
      { st, centered },
    );
    await page.screenshot({
      path: "/tmp/opencode/test/motion-loader-light-375.png",
    });
    await waitForLeaving(page);
    await page.waitForFunction(() => window.__loaderDone === true, null, {
      timeout: 4000,
    });
    check(
      "loader mobile 375: dismisses without errors",
      (await page.evaluate(
        () =>
          window.__loaderDone && document.getElementById("page-loader").hidden,
      )) && errors.length === 0,
      errors,
    );
    await context.close();
  }

  /* ================= 3. Loader: minimum display + smooth fade on fast loads ================= */
  {
    const { context, page, errors } = await open(browser);
    await page.addInitScript(() => {
      window.__loaderMarks = { seen: null, leaving: null, hidden: null };
      function check() {
        const loader = document.getElementById("page-loader");
        if (!loader) return;
        if (window.__loaderMarks.seen === null)
          window.__loaderMarks.seen = performance.now();
        if (
          window.__loaderMarks.leaving === null &&
          loader.classList.contains("is-leaving")
        )
          window.__loaderMarks.leaving = performance.now();
        if (window.__loaderMarks.hidden === null && loader.hidden)
          window.__loaderMarks.hidden = performance.now();
      }
      new MutationObserver(check).observe(document, {
        subtree: true,
        childList: true,
        attributes: true,
        attributeFilter: ["class", "hidden"],
      });
    });
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.waitForFunction(() => window.__loaderDone === true, null, {
      timeout: 3000,
    });
    const marks = await page.evaluate(() => window.__loaderMarks);
    check(
      "loader fast load: min display prevents flash (>=250ms), then fades",
      marks.seen !== null &&
        marks.leaving !== null &&
        marks.leaving - marks.seen >= 250 &&
        marks.hidden !== null &&
        marks.hidden - marks.leaving >= 180,
      marks,
    );
    check("loader fast load: no errors", errors.length === 0, errors);
    await context.close();
  }

  /* ================= 4. Loader: non-blocking failsafe when a resource hangs ================= */
  {
    const { context, page, errors } = await open(browser);
    let release;
    const gate = new Promise((resolve) => {
      release = resolve;
    });
    await page.route("**/assets/portrait.webp", async (route) => {
      await gate;
      try {
        await route.continue();
      } catch (error) {}
    });
    await page.goto(BASE, { waitUntil: "domcontentloaded" });
    const start = Date.now();
    await page.waitForFunction(() => window.__loaderDone === true, null, {
      timeout: 4000,
    });
    const elapsed = Date.now() - start;
    const state = await page.evaluate(() => ({
      ready: document.readyState,
      hidden: document.getElementById("page-loader").hidden,
      done: window.__loaderDone,
      visibleHero:
        document.getElementById("hero-title").textContent.trim().length > 0,
    }));
    release();
    check(
      "loader failsafe: hung image does not block page beyond ~2s",
      state.done &&
        state.hidden &&
        state.ready !== "complete" &&
        state.visibleHero &&
        elapsed < 3500,
      { elapsed, state },
    );
    await page.waitForTimeout(250);
    check("loader failsafe: no console errors", errors.length === 0, errors);
    await context.close();
  }

  /* ================= 5. No-JS: loader never appears, content readable ================= */
  {
    const { context, page, errors } = await open(browser, {
      javaScriptEnabled: false,
    });
    await page.goto(BASE, { waitUntil: "networkidle" });
    const nojs = await page.evaluate(() => {
      const loader = document.getElementById("page-loader");
      return {
        htmlClass: document.documentElement.className,
        loaderDisplay: getComputedStyle(loader).display,
        loaderVisible: loader.getClientRects().length > 0,
        heroVisible:
          document.getElementById("hero-title").getClientRects().length > 0,
        revealsHidden: Array.from(
          document.querySelectorAll("[data-reveal]"),
        ).filter((el) => getComputedStyle(el).opacity !== "1").length,
        sw: document.documentElement.scrollWidth,
        iw: innerWidth,
      };
    });
    check(
      "no-js: loader display none and never visible",
      !nojs.htmlClass.includes("js") &&
        nojs.loaderDisplay === "none" &&
        !nojs.loaderVisible,
      nojs,
    );
    check(
      "no-js: home content readable, no overflow, no errors",
      nojs.heroVisible &&
        nojs.revealsHidden === 0 &&
        nojs.sw <= nojs.iw &&
        errors.length === 0,
      { nojs, errors },
    );
    await context.close();
  }

  /* ================= 6. Reduced motion: static loader + instant route swaps ================= */
  {
    const { context, page, errors } = await open(browser, {
      reducedMotion: "reduce",
    });
    await delayPortrait(page, 500);
    await page.goto(BASE, { waitUntil: "domcontentloaded" });
    const st = await page.evaluate(() => {
      const loader = document.getElementById("page-loader");
      const bar = loader.querySelector(".page-loader-bar");
      const track = loader.querySelector(".page-loader-track");
      const cs = getComputedStyle(loader);
      const bs = getComputedStyle(bar);
      return {
        visible: loader.getClientRects().length > 0,
        barAnim: bs.animationName,
        barTransform: bs.transform,
        barWidth: Math.round(bar.getBoundingClientRect().width),
        trackWidth: Math.round(track.getBoundingClientRect().width),
        transitionDuration: cs.transitionDuration,
        loaderDone: window.__loaderDone,
      };
    });
    check(
      "reduced motion loader: visible, no loop animation, instant transition",
      st.visible &&
        st.barAnim === "none" &&
        st.barTransform === "none" &&
        st.barWidth === st.trackWidth &&
        parseFloat(st.transitionDuration) === 0 &&
        st.loaderDone === false,
      st,
    );
    await page.waitForFunction(
      () =>
        window.__loaderDone === true &&
        document.getElementById("page-loader").hidden === true,
      null,
      { timeout: 4000 },
    );
    const done = await page.evaluate(() => {
      const loader = document.getElementById("page-loader");
      return {
        hidden: loader.hidden,
        display: getComputedStyle(loader).display,
      };
    });
    check(
      "reduced motion loader: hides immediately after load",
      done.hidden && done.display === "none",
      done,
    );

    await page.locator(".project-card").first().click();
    await page.waitForFunction(
      () => !document.getElementById("detail-view").hidden,
      null,
      { timeout: 1500 },
    );
    const detail = await page.evaluate(() => {
      const d = document.getElementById("detail-view");
      const cs = getComputedStyle(d);
      const h1 = d.querySelector("h1");
      return {
        entering: d.classList.contains("is-entering"),
        anim: cs.animationName,
        opacity: cs.opacity,
        transform: cs.transform,
        focus: document.activeElement === h1,
        y: window.scrollY,
        hash: location.hash,
      };
    });
    check(
      "reduced motion route: detail shown instantly without view animation",
      !detail.entering &&
        detail.anim === "none" &&
        detail.opacity === "1" &&
        detail.transform === "none" &&
        detail.focus &&
        detail.y === 0 &&
        detail.hash === "#/work/opencode-efficient-agent",
      detail,
    );
    await page.goBack();
    await page.waitForFunction(
      () => !document.getElementById("home-view").hidden,
      null,
      { timeout: 1500 },
    );
    const home = await page.evaluate(() => {
      const h = document.getElementById("home-view");
      const cs = getComputedStyle(h);
      return {
        entering: h.classList.contains("is-entering"),
        anim: cs.animationName,
        opacity: cs.opacity,
        transform: cs.transform,
        detailHidden: document.getElementById("detail-view").hidden,
      };
    });
    check(
      "reduced motion route: home restored instantly without view animation",
      !home.entering &&
        home.anim === "none" &&
        home.opacity === "1" &&
        home.transform === "none" &&
        home.detailHidden,
      home,
    );
    check("reduced motion: no errors", errors.length === 0, errors);
    await context.close();
  }

  /* ================= 7. Initial load does not run a route transition ================= */
  for (const [label, url, selector] of [
    ["home", BASE, "#home-view"],
    ["direct detail", BASE + "#/work/crowdpass-api", "#detail-view"],
  ]) {
    const { context, page, errors } = await open(browser);
    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForFunction(() => window.__loaderDone === true, null, {
      timeout: 3000,
    });
    const state = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      const cs = getComputedStyle(el);
      return {
        entering: el.classList.contains("is-entering"),
        anim: cs.animationName,
        opacity: cs.opacity,
        transform: cs.transform,
        hidden: el.hidden,
      };
    }, selector);
    check(
      `initial load ${label}: no view-enter animation, fully visible`,
      !state.entering &&
        state.anim === "none" &&
        state.opacity === "1" &&
        state.transform === "none" &&
        !state.hidden,
      state,
    );
    check(`initial load ${label}: no errors`, errors.length === 0, errors);
    await context.close();
  }

  /* ================= 8. Router view transitions (normal motion) ================= */
  {
    const { context, page, errors } = await open(browser);
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.waitForFunction(() => window.__loaderDone === true, null, {
      timeout: 3000,
    });

    // Home internal anchor does not trigger a page transition
    await page.locator('.nav-desktop [data-nav="work"]').click();
    await page.waitForTimeout(120);
    const anchor = await page.evaluate(() => {
      const h = document.getElementById("home-view");
      return {
        hash: location.hash,
        entering: h.classList.contains("is-entering"),
        anim: getComputedStyle(h).animationName,
        detailHidden: document.getElementById("detail-view").hidden,
      };
    });
    check(
      "transition: home anchor navigation does not run page animation",
      anchor.hash === "#work" &&
        !anchor.entering &&
        anchor.anim === "none" &&
        anchor.detailHidden,
      anchor,
    );

    // Home -> project detail
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    const card = page.locator(".project-card").first();
    await card.click();
    await page.waitForFunction(
      () => {
        const d = document.getElementById("detail-view");
        return !d.hidden && d.classList.contains("is-entering");
      },
      null,
      { timeout: 1500, polling: "raf" },
    );
    const enterDetail = await page.evaluate(() => {
      const d = document.getElementById("detail-view");
      const cs = getComputedStyle(d);
      const h = document.getElementById("home-view");
      return {
        entering: d.classList.contains("is-entering"),
        anim: cs.animationName,
        dur: cs.animationDuration,
        timing: cs.animationTimingFunction,
        opacity: parseFloat(cs.opacity),
        transform: cs.transform,
        hash: location.hash,
        homeHidden: h.hidden,
        focus: document.activeElement === d.querySelector("h1"),
        y: window.scrollY,
        sw: document.documentElement.scrollWidth,
        iw: innerWidth,
      };
    });
    check(
      "transition home->detail: subtle fade/lift animation starts, focus + scroll top",
      enterDetail.entering &&
        enterDetail.anim === "view-enter" &&
        enterDetail.dur === "0.52s" &&
        enterDetail.homeHidden &&
        enterDetail.hash === "#/work/opencode-efficient-agent" &&
        enterDetail.focus &&
        enterDetail.y === 0 &&
        enterDetail.opacity <= 1 &&
        enterDetail.sw <= enterDetail.iw,
      enterDetail,
    );
    await page.screenshot({
      path: "/tmp/opencode/test/motion-transition-mid.png",
    });
    await page.waitForFunction(
      () =>
        !document
          .getElementById("detail-view")
          .classList.contains("is-entering"),
      null,
      { timeout: 1500 },
    );
    const settledDetail = await page.evaluate(() => {
      const d = document.getElementById("detail-view");
      const cs = getComputedStyle(d);
      return {
        entering: d.classList.contains("is-entering"),
        anim: cs.animationName,
        opacity: cs.opacity,
        transform: cs.transform,
        focus: document.activeElement === d.querySelector("h1"),
      };
    });
    check(
      "transition home->detail: animation ends clean (opacity 1, no transform)",
      !settledDetail.entering &&
        settledDetail.anim === "none" &&
        settledDetail.opacity === "1" &&
        settledDetail.transform === "none" &&
        settledDetail.focus,
      settledDetail,
    );
    await page.screenshot({
      path: "/tmp/opencode/test/motion-detail-1280.png",
    });

    // Detail -> next project detail
    await page.locator(".detail-nav a").nth(1).click();
    await page.waitForFunction(
      () => {
        const d = document.getElementById("detail-view");
        return (
          d.querySelector("h1").textContent === "CrowdPass API" &&
          d.classList.contains("is-entering")
        );
      },
      null,
      { timeout: 1500, polling: "raf" },
    );
    const nextDetail = await page.evaluate(() => {
      const d = document.getElementById("detail-view");
      const cs = getComputedStyle(d);
      return {
        entering: d.classList.contains("is-entering"),
        anim: cs.animationName,
        hash: location.hash,
        focus: document.activeElement === d.querySelector("h1"),
        y: window.scrollY,
        title: document.title,
      };
    });
    check(
      "transition detail->detail: re-animates new view + resets scroll/focus",
      nextDetail.entering &&
        nextDetail.anim === "view-enter" &&
        nextDetail.hash === "#/work/crowdpass-api" &&
        nextDetail.focus &&
        nextDetail.y === 0 &&
        nextDetail.title.startsWith("CrowdPass API"),
      nextDetail,
    );
    await page.waitForFunction(
      () =>
        !document
          .getElementById("detail-view")
          .classList.contains("is-entering"),
      null,
      { timeout: 1500 },
    );

    // Detail -> home section link
    await page.locator('.nav-desktop [data-nav="about"]').click();
    await page.waitForFunction(
      () => {
        const home = document.getElementById("home-view");
        const detail = document.getElementById("detail-view");
        return !home.hidden && detail.classList.contains("is-exiting-back");
      },
      null,
      { timeout: 1500, polling: "raf" },
    );
    const enterHome = await page.evaluate(() => {
      const detail = document.getElementById("detail-view");
      const cs = getComputedStyle(detail);
      return {
        exiting: detail.classList.contains("is-exiting-back"),
        anim: cs.animationName,
        hash: location.hash,
        detailHidden: detail.hidden,
        homeVisible: !document.getElementById("home-view").hidden,
        sw: document.documentElement.scrollWidth,
        iw: innerWidth,
      };
    });
    check(
      "transition detail->home: detail slides down to reveal home",
      enterHome.exiting &&
        enterHome.anim === "view-exit-down" &&
        enterHome.hash === "#about" &&
        !enterHome.detailHidden &&
        enterHome.homeVisible &&
        enterHome.sw <= enterHome.iw,
      enterHome,
    );
    await page.waitForFunction(
      () =>
        !document
          .getElementById("detail-view")
          .classList.contains("is-exiting-back"),
      null,
      { timeout: 1500 },
    );
    await settleScroll(page);
    const settledHome = await page.evaluate(() => {
      const h = document.getElementById("home-view");
      const cs = getComputedStyle(h);
      return {
        entering: h.classList.contains("is-entering"),
        anim: cs.animationName,
        opacity: cs.opacity,
        transform: cs.transform,
        top: Math.round(
          document.getElementById("about").getBoundingClientRect().top,
        ),
        focus: document.activeElement.id,
        active: Array.from(
          document.querySelectorAll('[aria-current="location"]'),
        ).map((a) => a.getAttribute("data-nav")),
      };
    });
    check(
      "transition detail->home: scroll target + focus accurate after animation",
      !settledHome.entering &&
        settledHome.anim === "none" &&
        settledHome.opacity === "1" &&
        settledHome.transform === "none" &&
        Math.abs(settledHome.top - 64) <= 6 &&
        settledHome.focus === "about-title" &&
        settledHome.active.includes("about"),
      settledHome,
    );

    // Card -> detail -> browser Back
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.waitForFunction(() => window.__loaderDone === true, null, {
      timeout: 3000,
    });
    const firstCard = page.locator(".project-card").first();
    await firstCard.scrollIntoViewIfNeeded();
    await settleScroll(page);
    await page.waitForTimeout(500); // let the reveal animation finish before measuring
    const beforeY = await page.evaluate(() => Math.round(window.scrollY));
    await firstCard.click();
    await page.waitForFunction(
      () => {
        const d = document.getElementById("detail-view");
        return !d.hidden && d.classList.contains("is-entering");
      },
      null,
      { timeout: 1500, polling: "raf" },
    );
    await page.waitForFunction(
      () =>
        !document
          .getElementById("detail-view")
          .classList.contains("is-entering"),
      null,
      { timeout: 1500 },
    );
    await page.goBack();
    await page.waitForFunction(
      () => {
        const h = document.getElementById("home-view");
        const d = document.getElementById("detail-view");
        return !h.hidden && d.classList.contains("is-exiting-back");
      },
      null,
      { timeout: 1500, polling: "raf" },
    );
    await page.waitForFunction(
      () =>
        !document
          .getElementById("detail-view")
          .classList.contains("is-exiting-back"),
      null,
      { timeout: 1500 },
    );
    await settleScroll(page);
    const back = await page.evaluate(() => ({
      home: !document.getElementById("home-view").hidden,
      detailHidden: document.getElementById("detail-view").hidden,
      hash: location.hash,
      y: Math.round(window.scrollY),
      focus: document.activeElement.className,
      href:
        document.activeElement.getAttribute &&
        document.activeElement.getAttribute("href"),
      title: document.title,
    }));
    check(
      "transition browser Back: detail slides down; home scroll + focus restore",
      back.home &&
        back.detailHidden &&
        back.hash === "" &&
        Math.abs(back.y - beforeY) <= 2 &&
        back.focus.includes("project-card") &&
        back.href === "#/work/opencode-efficient-agent" &&
        back.title ===
          "Shahadat Himel — AI-Native Full-Stack Software Engineer",
      { beforeY, back },
    );

    // 404 route + back home button
    await page.evaluate(() => {
      location.hash = "#/nope";
    });
    await page.waitForFunction(
      () => {
        const d = document.getElementById("detail-view");
        return (
          !d.hidden &&
          d.querySelector("h1") &&
          d.querySelector("h1").textContent === "Nothing here." &&
          d.classList.contains("is-entering")
        );
      },
      null,
      { timeout: 1500, polling: "raf" },
    );
    const notFound = await page.evaluate(() => ({
      entering: document
        .getElementById("detail-view")
        .classList.contains("is-entering"),
      anim: getComputedStyle(document.getElementById("detail-view"))
        .animationName,
      title: document.title,
    }));
    check(
      "transition 404: not-found view animates in",
      notFound.entering &&
        notFound.anim === "view-enter" &&
        notFound.title === "Page not found — Shahadat Himel",
      notFound,
    );
    await page.waitForFunction(
      () =>
        !document
          .getElementById("detail-view")
          .classList.contains("is-entering"),
      null,
      { timeout: 1500 },
    );
    await page.locator("#detail-view .btn").click();
    await page.waitForFunction(
      () => {
        const h = document.getElementById("home-view");
        const d = document.getElementById("detail-view");
        return !h.hidden && d.classList.contains("is-exiting-back");
      },
      null,
      { timeout: 1500, polling: "raf" },
    );
    await page.waitForFunction(
      () =>
        !document
          .getElementById("detail-view")
          .classList.contains("is-exiting-back"),
      null,
      { timeout: 1500 },
    );
    const backHome = await page.evaluate(() => ({
      home: !document.getElementById("home-view").hidden,
      detailHidden: document.getElementById("detail-view").hidden,
      hash: location.hash,
      y: Math.round(window.scrollY),
      focus: document.activeElement.id,
      title: document.title,
    }));
    check(
      "transition 404: detail slides down; home focus/top restore",
      backHome.home &&
        backHome.detailHidden &&
        backHome.hash === "#top" &&
        backHome.y === 0 &&
        backHome.focus === "main" &&
        backHome.title ===
          "Shahadat Himel — AI-Native Full-Stack Software Engineer",
      backHome,
    );

    check("transition: no errors", errors.length === 0, errors);
    await context.close();
  }

  await browser.close();
  const failed = results.filter((r) => !r.ok);
  console.log(
    `\nMOTION/LOADER QA: ${results.length - failed.length}/${results.length} passed`,
  );
  if (failed.length) {
    console.log("FAILED:");
    failed.forEach((f) => console.log("-", f.name, JSON.stringify(f.detail)));
    process.exit(1);
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
