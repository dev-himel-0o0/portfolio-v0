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
      barTransform: bs.transform,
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
        !!loader &&
        loader.classList.contains("is-leaving") &&
        !loader.hidden &&
        parseFloat(getComputedStyle(loader).opacity) < 1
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
      "loader light: aria-hidden, wordmark, track and Motion-animated bar",
      st.ariaHidden === "true" &&
        st.text === "Shahadat Himel" &&
        st.trackW === 120 &&
        st.barAnim === "none" &&
        st.barTransform !== "none" &&
        st.barWidth > 0 &&
        st.barWidth < st.trackW,
      st,
    );
    check(
      "loader light: light monochrome palette + Motion-driven fade (no CSS transition)",
      st.bg === "rgb(255, 255, 255)" &&
        st.nameColor === "rgb(0, 0, 0)" &&
        st.trackBg === "rgb(224, 224, 224)" &&
        st.barBg === "rgb(17, 17, 17)" &&
        st.mono &&
        st.opacity === 1 &&
        st.visibility === "visible" &&
        parseFloat(st.transitionDuration) === 0,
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
        leaving.opacity < 1 &&
        parseFloat(leaving.transitionDuration) === 0,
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

  /* ================= 1b. Hero reveal waits for the loader ================= */
  {
    const { context, page, errors } = await open(browser);
    await delayPortrait(page, 500);
    await page.goto(BASE, { waitUntil: "domcontentloaded" });
    const before = await page.evaluate(() => {
      const items = Array.from(document.querySelectorAll(".hero [data-reveal]"));
      return {
        loaderDone: window.__loaderDone,
        loaderVisible: !document.getElementById("page-loader").hidden,
        count: items.length,
        revealed: items.filter((el) => el.classList.contains("is-revealed"))
          .length,
        hidden: items.filter(
          (el) =>
            parseFloat(getComputedStyle(el).opacity) === 0 &&
            getComputedStyle(el).transform !== "none",
        ).length,
      };
    });
    check(
      "hero reveal: elements rest hidden and lifted behind the page loader",
      before.loaderDone === false &&
        before.loaderVisible &&
        before.count === 7 &&
        before.revealed === 0 &&
        before.hidden === before.count,
      before,
    );
    await page.waitForFunction(() => window.__loaderDone === true, null, {
      timeout: 5000,
      polling: "raf",
    });
    await page.waitForTimeout(130);
    const mid = await page.evaluate(() =>
      Array.from(document.querySelectorAll(".hero [data-reveal]")).map((el) => {
        const cs = getComputedStyle(el);
        const match = cs.transform.match(/matrix\(([^)]+)\)/);
        const ty = match ? parseFloat(match[1].split(",")[5]) : 0;
        return {
          revealed: el.classList.contains("is-revealed"),
          opacity: parseFloat(cs.opacity),
          ty,
          filter: cs.filter,
          durations: el
            .getAnimations()
            .map((a) => a.effect && a.effect.getTiming().duration)
            .filter((d) => typeof d === "number"),
        };
      }),
    );
    const heroDurations = mid.flatMap((m) => m.durations);
    check(
      "hero reveal: starts only after the loader finishes, sliding up and fading in without blur",
      mid.some(
        (m) =>
          m.revealed &&
          m.opacity > 0 &&
          m.opacity < 1 &&
          m.ty > 0 &&
          m.ty <= 28,
      ) &&
        mid.every((m) => m.filter === "none"),
      mid,
    );
    check(
      "hero reveal: runs on a slightly quicker 0.65s cadence than section reveals",
      heroDurations.length > 0 && heroDurations.every((d) => d === 650),
      { heroDurations, mid },
    );
    await page.waitForFunction(
      () =>
        Array.from(document.querySelectorAll(".hero [data-reveal]")).every(
          (el) =>
            el.classList.contains("is-revealed") &&
            getComputedStyle(el).opacity === "1" &&
            getComputedStyle(el).filter === "none" &&
            (getComputedStyle(el).transform === "none" ||
              getComputedStyle(el).transform ===
                "matrix(1, 0, 0, 1, 0, 0)") &&
            (el.getAttribute("style") || "") === "",
        ),
      null,
      { timeout: 4500, polling: "raf" },
    );
    const settled = await page.evaluate(() => {
      const items = Array.from(document.querySelectorAll(".hero [data-reveal]"));
      return {
        count: items.length,
        revealed: items.filter((el) => el.classList.contains("is-revealed"))
          .length,
        styles: items.filter((el) => (el.getAttribute("style") || "") !== "")
          .length,
        animations: items.reduce(
          (sum, el) => sum + el.getAnimations().length,
          0,
        ),
      };
    });
    check(
      "hero reveal: all elements settle visible with staggered delays and cleared styles",
      settled.count === 7 &&
        settled.revealed === 7 &&
        settled.styles === 0 &&
        settled.animations === 0,
      settled,
    );
    check("hero reveal: no errors", errors.length === 0, errors);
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
        parseFloat(st.transitionDuration) <= 0.001 &&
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
    await page.locator(".theme-toggle").click();
    await page.waitForTimeout(30);
    const rmTheme = await page.evaluate(() => {
      const root = document.documentElement;
      const toggle = document.querySelector(".theme-toggle");
      const cs = getComputedStyle(document.body);
      return {
        theme: root.dataset.theme,
        store: localStorage.getItem("portfolio-theme"),
        switching: root.classList.contains("theme-switching"),
        anim: root.classList.contains("theme-anim"),
        bg: cs.backgroundColor,
        btnStyle: toggle.getAttribute("style") || "",
        btnRunning: toggle.getAnimations().length,
        vtRunning: document
          .getAnimations()
          .filter(
            (a) =>
              a.playState === "running" &&
              a.effect &&
              a.effect.pseudoElement &&
              a.effect.pseudoElement.includes("view-transition"),
          ).length,
      };
    });
    check(
      "reduced motion theme: instant switch with no view transition or crossfade",
      rmTheme.theme === "dark" &&
        rmTheme.store === "dark" &&
        !rmTheme.switching &&
        !rmTheme.anim &&
        rmTheme.bg === "rgb(17, 17, 17)" &&
        rmTheme.btnStyle === "" &&
        rmTheme.btnRunning === 0 &&
        rmTheme.vtRunning === 0,
      rmTheme,
    );
    const rmReveals = await page.evaluate(() => {
      const items = Array.from(document.querySelectorAll("[data-reveal]"));
      return {
        hidden: items.filter(
          (el) =>
            !el.classList.contains("is-revealed") ||
            getComputedStyle(el).opacity !== "1" ||
            getComputedStyle(el).transform !== "none" ||
            getComputedStyle(el).filter !== "none",
        ).length,
        inline: items.filter((el) => (el.getAttribute("style") || "") !== "")
          .length,
      };
    });
    check(
      "reduced motion reveals: all visible instantly with no blur or inline Motion styles",
      rmReveals.hidden === 0 && rmReveals.inline === 0,
      rmReveals,
    );
    const rmBtn = page.locator(".header-resume");
    const rmBefore = await rmBtn.evaluate((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        bg: cs.backgroundColor,
        color: cs.color,
        border: cs.borderColor,
        transform: cs.transform,
        rect: [r.x, r.y, r.width, r.height],
      };
    });
    await rmBtn.hover();
    await page.waitForTimeout(80);
    const rmHover = await rmBtn.evaluate((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        bg: cs.backgroundColor,
        color: cs.color,
        border: cs.borderColor,
        transform: cs.transform,
        rect: [r.x, r.y, r.width, r.height],
        style: el.getAttribute("style") || "",
        animations: el.getAnimations().length,
        ripple: !!el.querySelector(".ripple-ink"),
      };
    });
    check(
      "reduced motion controls: hover keeps styles and geometry static with no ripple",
      rmHover.bg === rmBefore.bg &&
        rmHover.color === rmBefore.color &&
        rmHover.border === rmBefore.border &&
        rmHover.transform === "none" &&
        JSON.stringify(rmHover.rect) === JSON.stringify(rmBefore.rect) &&
        rmHover.style === "" &&
        rmHover.animations === 0 &&
        !rmHover.ripple,
      { rmBefore, rmHover },
    );
    const readRmControl = () =>
      rmBtn.evaluate((el) => {
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return {
          ink: !!el.querySelector(".ripple-ink"),
          host: el.classList.contains("ripple-host"),
          transform: cs.transform,
          rect: [r.x, r.y, r.width, r.height],
          style: el.getAttribute("style") || "",
        };
      });
    const rmBox = await rmBtn.boundingBox();
    await page.mouse.move(rmBox.x + rmBox.width / 2, rmBox.y + rmBox.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(60);
    const rmPress = await readRmControl();
    await page.mouse.up();
    await page.waitForTimeout(60);
    const rmClick = await readRmControl();
    check(
      "reduced motion controls: press and click create no ripple and keep geometry static",
      [rmPress, rmClick].every(
        (state) =>
          !state.ink &&
          !state.host &&
          state.transform === "none" &&
          JSON.stringify(state.rect) === JSON.stringify(rmBefore.rect) &&
          state.style === "",
      ),
      { rmBefore, rmPress, rmClick },
    );
    await page.mouse.move(4, 4);
    const rmAnchor = await page.evaluate(async () => {
      const link = document.querySelector('.nav-desktop a[href="#skills"]');
      const target = document.getElementById("skills");
      const margin =
        parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      const expected = Math.max(
        0,
        target.getBoundingClientRect().top + window.scrollY - margin,
      );
      window.scrollTo({ top: 0, behavior: "instant" });
      link.click();
      await new Promise((resolve) => setTimeout(resolve, 60));
      return {
        y: Math.round(window.scrollY),
        expected: Math.round(expected),
        hash: location.hash,
      };
    });
    check(
      "reduced motion smooth anchors: jump instantly to target",
      Math.abs(rmAnchor.y - rmAnchor.expected) <= 2 &&
        rmAnchor.hash === "#skills",
      rmAnchor,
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
      "transition home->detail: subtle Motion fade/lift starts, focus + scroll top",
      enterDetail.entering &&
        enterDetail.anim === "none" &&
        enterDetail.transform !== "none" &&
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
    await page.waitForTimeout(60);
    const settledDetail = await page.evaluate(() => {
      const d = document.getElementById("detail-view");
      const cs = getComputedStyle(d);
      return {
        entering: d.classList.contains("is-entering"),
        anim: cs.animationName,
        opacity: cs.opacity,
        transform: cs.transform,
        style: d.getAttribute("style") || "",
        focus: document.activeElement === d.querySelector("h1"),
      };
    });
    check(
      "transition home->detail: animation ends clean (opacity 1, no transform, styles cleared)",
      !settledDetail.entering &&
        settledDetail.anim === "none" &&
        settledDetail.opacity === "1" &&
        settledDetail.transform === "none" &&
        settledDetail.style === "" &&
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
        transform: cs.transform,
        hash: location.hash,
        focus: document.activeElement === d.querySelector("h1"),
        y: window.scrollY,
        title: document.title,
      };
    });
    check(
      "transition detail->detail: re-animates new view + resets scroll/focus",
      nextDetail.entering &&
        nextDetail.anim === "none" &&
        nextDetail.transform !== "none" &&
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
    await page.locator('.nav-desktop [data-nav="skills"]').click();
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
      const home = document.getElementById("home-view");
      const hs = getComputedStyle(home);
      return {
        exiting: detail.classList.contains("is-exiting-back"),
        anim: cs.animationName,
        transform: cs.transform,
        homeOpacity: parseFloat(hs.opacity),
        homeTransform: hs.transform,
        hash: location.hash,
        detailHidden: detail.hidden,
        homeVisible: !home.hidden,
        sw: document.documentElement.scrollWidth,
        iw: innerWidth,
      };
    });
    check(
      "transition detail->home: detail slides down while home settles up",
      enterHome.exiting &&
        enterHome.anim === "none" &&
        enterHome.transform !== "none" &&
        (enterHome.homeOpacity < 1 || enterHome.homeTransform !== "none") &&
        enterHome.hash === "#skills" &&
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
        style: h.getAttribute("style") || "",
        top: Math.round(
          document.getElementById("skills").getBoundingClientRect().top,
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
        settledHome.style === "" &&
        Math.abs(settledHome.top - 64) <= 6 &&
        settledHome.focus === "skills-title" &&
        settledHome.active.includes("skills"),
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
    await page.waitForTimeout(1400); // let 0.8s reveals + 210ms sibling stagger settle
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
        back.title === "Shahadat Himel — Full-Stack Software Engineer",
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
    const notFound = await page.evaluate(() => {
      const d = document.getElementById("detail-view");
      const cs = getComputedStyle(d);
      return {
        entering: d.classList.contains("is-entering"),
        anim: cs.animationName,
        transform: cs.transform,
        title: document.title,
      };
    });
    check(
      "transition 404: not-found view animates in",
      notFound.entering &&
        notFound.anim === "none" &&
        notFound.transform !== "none" &&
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
        backHome.title === "Shahadat Himel — Full-Stack Software Engineer",
      backHome,
    );

    // Rapid navigation during transitions must settle on the latest route cleanly.
    await page.evaluate(() => {
      location.hash = "#/work/opencode-efficient-agent";
    });
    await page.waitForTimeout(120);
    await page.evaluate(() => {
      location.hash = "#/work/crowdpass-api";
    });
    await page.waitForTimeout(1300);
    const rapidDetail = await page.evaluate(() => {
      const d = document.getElementById("detail-view");
      const h = document.getElementById("home-view");
      return {
        homeHidden: h.hidden,
        detailHidden: d.hidden,
        h1: d.querySelector("h1").textContent,
        cls: d.className,
        style: d.getAttribute("style") || "",
        title: document.title,
        focus: document.activeElement === d.querySelector("h1"),
        y: window.scrollY,
      };
    });
    check(
      "transition rapid detail->detail: latest view settles clean",
      rapidDetail.homeHidden &&
        !rapidDetail.detailHidden &&
        rapidDetail.h1 === "CrowdPass API" &&
        rapidDetail.cls === "" &&
        rapidDetail.style === "" &&
        rapidDetail.title.startsWith("CrowdPass API") &&
        rapidDetail.focus &&
        rapidDetail.y === 0,
      rapidDetail,
    );

    await page.evaluate(() => {
      location.hash = "#work";
    });
    await page.waitForTimeout(120);
    await page.evaluate(() => {
      location.hash = "#/writing/no-silent-paid-fallback";
    });
    await page.waitForTimeout(1300);
    const rapidBackForward = await page.evaluate(() => {
      const d = document.getElementById("detail-view");
      const h = document.getElementById("home-view");
      return {
        homeHidden: h.hidden,
        detailHidden: d.hidden,
        h1: d.querySelector("h1").textContent,
        cls: d.className,
        style: d.getAttribute("style") || "",
        title: document.title,
        focus: document.activeElement === d.querySelector("h1"),
        y: window.scrollY,
      };
    });
    check(
      "transition rapid detail->home->detail: stale exit cannot hide new view",
      rapidBackForward.homeHidden &&
        !rapidBackForward.detailHidden &&
        rapidBackForward.h1.startsWith("Why my coding agent") &&
        rapidBackForward.cls === "" &&
        rapidBackForward.style === "" &&
        rapidBackForward.title.startsWith("Why my coding agent") &&
        rapidBackForward.focus &&
        rapidBackForward.y === 0,
      rapidBackForward,
    );

    check("transition: no errors", errors.length === 0, errors);
    await context.close();
  }

  /* ================= 9. Smooth anchors, staggered reveals, ripple controls ================= */
  {
    const { context, page, errors } = await open(browser);
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.waitForFunction(() => window.__loaderDone === true, null, {
      timeout: 4000,
    });

    const resting = await page.evaluate(() => {
      const el = document.querySelector("#work .project-card");
      const cs = getComputedStyle(el);
      const match = cs.transform.match(/matrix\(([^)]+)\)/);
      const ty = match ? parseFloat(match[1].split(",")[5]) : 0;
      return {
        revealed: el.classList.contains("is-revealed"),
        opacity: parseFloat(cs.opacity),
        transform: cs.transform,
        ty,
        filter: cs.filter,
      };
    });
    check(
      "scroll reveals: cards rest hidden and lifted (slide-up only, no blur) before entering view",
      !resting.revealed &&
        resting.opacity === 0 &&
        resting.transform !== "none" &&
        Math.abs(resting.ty - 28) <= 1 &&
        resting.filter === "none",
      resting,
    );

    await page.locator('.nav-desktop a[href="#work"]').click();
    await page.waitForTimeout(120);
    const mid = await page.evaluate(() => ({
      y: Math.round(window.scrollY),
      hash: location.hash,
    }));
    await page.waitForFunction(
      () =>
        document
          .querySelector("#work .project-card")
          .classList.contains("is-revealed"),
      null,
      { timeout: 2000, polling: "raf" },
    );
    await page.waitForTimeout(100);
    const revealMid = await page.evaluate(() => {
      const cs = getComputedStyle(
        document.querySelector("#work .project-card"),
      );
      const match = cs.transform.match(/matrix\(([^)]+)\)/);
      const ty = match ? parseFloat(match[1].split(",")[5]) : 0;
      return {
        opacity: parseFloat(cs.opacity),
        transform: cs.transform,
        ty,
        filter: cs.filter,
      };
    });
    check(
      "scroll reveals: entering card slides up and fades in with no blur or scale",
      revealMid.opacity > 0 &&
        revealMid.opacity < 1 &&
        revealMid.transform !== "none" &&
        revealMid.ty > 0 &&
        revealMid.ty <= 28 &&
        revealMid.filter === "none",
      revealMid,
    );
    await settleScroll(page);
    const target = await page.evaluate(() => {
      const el = document.getElementById("work");
      const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
      return Math.round(el.getBoundingClientRect().top + window.scrollY - margin);
    });
    const end = await page.evaluate(() => Math.round(window.scrollY));
    check(
      "smooth anchors: Motion eases scroll over frames to the target",
      mid.y > 20 && mid.y < target - 20 && Math.abs(end - target) <= 2,
      { mid, end, target },
    );

    // Sibling reveals stagger 70ms each (capped at 210ms) over a 0.8s
    // slide-up; the first row must settle fully sharp with styles cleared.
    await page.waitForFunction(
      () =>
        Array.from(document.querySelectorAll("#work .project-card"))
          .slice(0, 2)
          .every(
            (el) =>
              el.classList.contains("is-revealed") &&
              getComputedStyle(el).opacity === "1" &&
              getComputedStyle(el).filter === "none" &&
              (getComputedStyle(el).transform === "none" ||
                getComputedStyle(el).transform ===
                  "matrix(1, 0, 0, 1, 0, 0)") &&
              (el.getAttribute("style") || "") === "",
          ),
      null,
      { timeout: 4500, polling: "raf" },
    );
    const reveals = await page.evaluate(() =>
      Array.from(document.querySelectorAll("#work .project-card"))
        .slice(0, 2)
        .map((el) => ({
          revealed: el.classList.contains("is-revealed"),
          opacity: getComputedStyle(el).opacity,
          transform: getComputedStyle(el).transform,
          filter: getComputedStyle(el).filter,
          style: el.getAttribute("style") || "",
        })),
    );
    check(
      "scroll reveals: staggered cards settle sharp with inline styles cleared",
      reveals.length === 2 &&
        reveals.every(
          (r) =>
            r.revealed &&
            r.opacity === "1" &&
            (r.transform === "none" ||
              r.transform === "matrix(1, 0, 0, 1, 0, 0)") &&
            r.filter === "none" &&
            r.style === "",
        ),
      reveals,
    );
    await page.locator("#work .project-card").last().scrollIntoViewIfNeeded();
    await page.waitForTimeout(200);
    await page.waitForFunction(
      () =>
        Array.from(document.querySelectorAll("#work .project-card")).every(
          (el) =>
            el.classList.contains("is-revealed") &&
            el.getAnimations().length === 0 &&
            getComputedStyle(el).opacity === "1" &&
            getComputedStyle(el).filter === "none" &&
            (getComputedStyle(el).transform === "none" ||
              getComputedStyle(el).transform ===
                "matrix(1, 0, 0, 1, 0, 0)") &&
            (el.getAttribute("style") || "") === "",
        ),
      null,
      { timeout: 4500, polling: "raf" },
    );
    const revealsAll = await page.evaluate(() =>
      Array.from(document.querySelectorAll("#work .project-card")).every(
        (el) =>
          el.classList.contains("is-revealed") &&
          getComputedStyle(el).opacity === "1" &&
          getComputedStyle(el).filter === "none" &&
          (getComputedStyle(el).transform === "none" ||
            getComputedStyle(el).transform === "matrix(1, 0, 0, 1, 0, 0)") &&
          (el.getAttribute("style") || "") === "",
      ),
    );
    check(
      "scroll reveals: both card rows fully settle without leftover styles",
      revealsAll,
      { revealsAll },
    );

    // Smooth anchor easing: track every frame of a long jump to confirm
    // monotonic progress, a soft start/end, and no single-frame jump.
    const easeTrace = await page.evaluate(async () => {
      const link = document.querySelector('.nav-desktop a[href="#skills"]');
      const target = document.getElementById("skills");
      const margin =
        parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      const expected = Math.round(
        target.getBoundingClientRect().top + window.scrollY - margin,
      );
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      const samples = [];
      let running = true;
      const t0 = performance.now();
      function tick() {
        samples.push({ t: performance.now() - t0, y: window.scrollY });
        if (running) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
      const clickAt = performance.now() - t0;
      link.click();
      await new Promise((resolve) => setTimeout(resolve, 1400));
      running = false;
      const endIdx = samples.findIndex((s) => Math.abs(s.y - expected) <= 1);
      const startIdx = samples.findIndex((s) => s.y > 0);
      const moving =
        startIdx >= 0 && endIdx > startIdx
          ? samples.slice(startIdx, endIdx + 1)
          : [];
      const deltas = [];
      for (let i = 1; i < moving.length; i++)
        deltas.push(moving[i].y - moving[i - 1].y);
      const maxDelta = deltas.length ? Math.max(...deltas) : 0;
      const edge = Math.min(10, Math.floor(deltas.length / 3));
      const avg = (list) =>
        list.length
          ? list.reduce((sum, value) => sum + value, 0) / list.length
          : 0;
      const earlySample = samples.find((s) => s.t - clickAt >= 100);
      return {
        expected,
        end: Math.round(window.scrollY),
        movingFrames: moving.length,
        monotonic:
          moving.length > 0 &&
          deltas.every((delta) => delta >= 0) &&
          samples.every((s, i) => i === 0 || s.y >= samples[i - 1].y),
        distinctSpeeds: new Set(deltas).size,
        maxDelta,
        startAvg: avg(deltas.slice(0, edge)),
        endAvg: avg(deltas.slice(-edge)),
        earlyY: earlySample ? Math.round(earlySample.y) : -1,
        earlyT: earlySample ? Math.round(earlySample.t - clickAt) : -1,
      };
    });
    check(
      "smooth anchors: easing glides monotonically with soft start/end and no jump",
      easeTrace.monotonic &&
        easeTrace.movingFrames >= 28 &&
        easeTrace.distinctSpeeds >= 8 &&
        easeTrace.startAvg > 0 &&
        easeTrace.endAvg > 0 &&
        easeTrace.startAvg < easeTrace.maxDelta * 0.4 &&
        easeTrace.endAvg < easeTrace.maxDelta * 0.4 &&
        easeTrace.maxDelta < easeTrace.expected * 0.08 &&
        easeTrace.earlyY > 0 &&
        easeTrace.earlyY < easeTrace.expected * 0.15 &&
        Math.abs(easeTrace.end - easeTrace.expected) <= 2,
      easeTrace,
    );

    // Hover styles are gone: no stylesheet rule may target :hover, and the
    // retired micro-interaction table is replaced by delegated hover ripple.
    const hoverAudit = await page.evaluate(() => {
      const hoverRules = [];
      function walk(rules) {
        for (const rule of Array.from(rules || [])) {
          if (rule.selectorText && /:hover/.test(rule.selectorText))
            hoverRules.push(rule.selectorText);
          if (rule.cssRules) walk(rule.cssRules);
        }
      }
      for (const sheet of Array.from(document.styleSheets)) {
        try {
          walk(sheet.cssRules);
        } catch (error) {}
      }
      return {
        hoverRules,
        hasRippleInit: typeof window.initRipples === "function",
        hasMicro: typeof window.MICRO_RULES !== "undefined",
      };
    });
    check(
      "hover removal: no stylesheet keeps a :hover rule; ripple init replaces micro rules",
      hoverAudit.hoverRules.length === 0 &&
        hoverAudit.hasRippleInit &&
        !hoverAudit.hasMicro,
      hoverAudit,
    );

    const rippleClean = () =>
      page.waitForFunction(
        () =>
          !document.querySelector(".ripple-ink") &&
          !document.querySelector(".ripple-host"),
        null,
        { timeout: 2000, polling: "raf" },
      );
    const settleReveal = (locator) =>
      locator.evaluate(async (el) => {
        let node = el;
        while (node && node !== document.body) {
          if (node.hasAttribute && node.hasAttribute("data-reveal")) {
            const start = performance.now();
            while (
              performance.now() - start < 3500 &&
              (!node.classList.contains("is-revealed") ||
                node.getAnimations().length > 0 ||
                (node.getAttribute("style") || "") !== "")
            ) {
              await new Promise((resolve) => requestAnimationFrame(resolve));
            }
          }
          node = node.parentElement;
        }
      });

    const hoverSelectors = [
      ".header-resume",
      ".theme-toggle",
      ".nav-link",
      ".wordmark",
      ".hero-actions .btn-primary",
      ".social-btn",
      ".text-link",
      ".project-card",
    ];
    for (const sel of hoverSelectors) {
      const control = page.locator(sel).first();
      await page.mouse.move(4, 4);
      await rippleClean();
      await control.scrollIntoViewIfNeeded();
      await settleReveal(control);
      await page.mouse.move(4, 4);
      await page.waitForTimeout(40);
      const read = () =>
        control.evaluate((el) => {
          const cs = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          const cover = el.querySelector(".project-cover img");
          const ink = el.querySelector(".ripple-ink");
          const inkCS = ink ? getComputedStyle(ink) : null;
          return {
            bg: cs.backgroundColor,
            color: cs.color,
            border:
              cs.borderTopStyle === "none"
                ? "none"
                : cs.borderTopWidth +
                  " " +
                  cs.borderTopStyle +
                  " " +
                  cs.borderColor,
            transform: cs.transform,
            opacity: cs.opacity,
            rect: [
              Math.round(r.x * 10) / 10,
              Math.round(r.y * 10) / 10,
              Math.round(r.width * 10) / 10,
              Math.round(r.height * 10) / 10,
            ],
            cover: cover ? getComputedStyle(cover).transform : "none",
            animations: el.getAnimations().length,
            ripple: !!ink,
            host: el.classList.contains("ripple-host"),
            inkAnimations: ink ? ink.getAnimations().length : 0,
            inkOpacity: ink ? parseFloat(inkCS.opacity) : 0,
            inkTransform: inkCS ? inkCS.transform : "none",
            inkBackground: inkCS ? inkCS.backgroundColor : "none",
            inkBlend: inkCS ? inkCS.mixBlendMode : "none",
          };
        });
      const before = await read();
      await control.hover();
      await page.waitForTimeout(90);
      const hovered = await read();
      const hostKeys = [
        "bg",
        "border",
        "transform",
        "opacity",
        "rect",
        "cover",
        "animations",
      ];
      const hostUnchanged = hostKeys.every(
        (key) => JSON.stringify(before[key]) === JSON.stringify(hovered[key]),
      );
      check(
        `hover ripple: ${sel} expands difference-mode ink without geometry changes`,
        hostUnchanged &&
          !before.ripple &&
          !before.host &&
          hovered.ripple &&
          hovered.host &&
          hovered.animations === 0 &&
          hovered.inkAnimations > 0 &&
          hovered.inkBackground === "rgb(255, 255, 255)" &&
          hovered.inkBlend === "difference" &&
          hovered.inkOpacity > 0 &&
          hovered.inkOpacity < 1 &&
          hovered.inkTransform !== "none",
        { before, hovered },
      );
      await page.mouse.move(4, 4);
      await rippleClean();
    }

    const hoverToFull = async (locator) => {
      await page.mouse.move(4, 4);
      await rippleClean();
      await locator.scrollIntoViewIfNeeded();
      await settleReveal(locator);
      await page.waitForTimeout(120);
      await locator.hover();
      await locator.evaluate(async (el) => {
        const start = performance.now();
        while (performance.now() - start < 2500) {
          const ink = el.querySelector(".ripple-ink");
          if (
            ink &&
            ink.getAnimations().length === 0 &&
            parseFloat(getComputedStyle(ink).opacity) >= 0.99
          )
            return;
          await new Promise((resolve) => requestAnimationFrame(resolve));
        }
        throw new Error("ripple did not settle");
      });
    };

    const readDifference = (locator) =>
      locator.evaluate((el) => {
        const ink = el.querySelector(".ripple-ink");
        const cs = getComputedStyle(el);
        const inkCS = ink ? getComputedStyle(ink) : null;
        const parse = (value) =>
          (value.match(/\d+(?:\.\d+)?/g) || []).slice(0, 3).map(Number);
        const bg = parse(cs.backgroundColor);
        const text = parse(cs.color);
        const pageBg = parse(getComputedStyle(document.body).backgroundColor);
        const transparent =
          cs.backgroundColor === "transparent" ||
          /^rgba\([^)]*,\s*0(?:\.0+)?\)$/.test(cs.backgroundColor);
        const backdrop = transparent ? pageBg : bg;
        const inkBg = parse(inkCS.backgroundColor);
        const opacity = parseFloat(inkCS.opacity);
        const difference = (base, source) =>
          base.map((channel, index) => {
            const blended = Math.abs(channel - source[index]);
            return Math.round(channel * (1 - opacity) + blended * opacity);
          });
        return {
          bg: cs.backgroundColor,
          color: cs.color,
          hostTransform: cs.transform,
          hostStyle: el.getAttribute("style") || "",
          opacity,
          inkBackground: inkCS.backgroundColor,
          inkBlend: inkCS.mixBlendMode,
          resultBg: difference(backdrop, inkBg),
          resultText: difference(text, inkBg),
        };
      });

    // Black primary buttons: white difference ink makes the black ground read
    // white and the white label read black when the ripple holds full cover.
    const primary = page.locator(".hero-actions .btn-primary").first();
    await hoverToFull(primary);
    const primaryHeld = await readDifference(primary);
    check(
      "ripple: black button hover yields white ink surface with black text",
      primaryHeld.inkBackground === "rgb(255, 255, 255)" &&
        primaryHeld.inkBlend === "difference" &&
        primaryHeld.opacity >= 0.99 &&
        primaryHeld.bg === "rgb(0, 0, 0)" &&
        primaryHeld.color === "rgb(255, 255, 255)" &&
        primaryHeld.hostTransform === "none" &&
        primaryHeld.hostStyle === "" &&
        primaryHeld.resultBg.every((v) => v === 255) &&
        primaryHeld.resultText.every((v) => v === 0),
      primaryHeld,
    );
    await page.mouse.move(4, 4);
    await rippleClean();

    // White outlined buttons and muted links lift their label tone to ink
    // while hosting the ripple, so the same inversion resolves to a black
    // surface with white text.
    const whiteButton = page.locator(".social-btn").first();
    const whiteButtonBefore = await whiteButton.evaluate((el) => ({
      color: getComputedStyle(el).color,
      bg: getComputedStyle(el).backgroundColor,
    }));
    await hoverToFull(whiteButton);
    const whiteButtonHeld = await whiteButton.evaluate((el) => {
      const cs = getComputedStyle(el);
      const ink = el.querySelector(".ripple-ink");
      const ics = ink ? getComputedStyle(ink) : null;
      const parse = (value) =>
        (value.match(/\d+(?:\.\d+)?/g) || []).slice(0, 3).map(Number);
      const text = parse(cs.color);
      const pageBg = parse(getComputedStyle(document.body).backgroundColor);
      const inkBg = parse(ics.backgroundColor);
      const opacity = parseFloat(ics.opacity);
      const invert = (base) =>
        base.map((channel, index) =>
          Math.round(
            channel * (1 - opacity) +
              Math.abs(channel - inkBg[index]) * opacity,
          ),
        );
      return {
        color: cs.color,
        hostTransform: cs.transform,
        hostStyle: el.getAttribute("style") || "",
        opacity,
        inkBackground: ics.backgroundColor,
        inkBlend: ics.mixBlendMode,
        resultBg: invert(pageBg),
        resultText: invert(text),
      };
    });
    check(
      "ripple: white button hover yields black ground with white text",
      whiteButtonBefore.color === "rgb(95, 95, 95)" &&
        whiteButtonHeld.color === "rgb(0, 0, 0)" &&
        whiteButtonHeld.inkBackground === "rgb(255, 255, 255)" &&
        whiteButtonHeld.inkBlend === "difference" &&
        whiteButtonHeld.opacity >= 0.99 &&
        whiteButtonHeld.hostTransform === "none" &&
        whiteButtonHeld.hostStyle === "" &&
        whiteButtonHeld.resultBg.every((v) => v === 0) &&
        whiteButtonHeld.resultText.every((v) => v === 255),
      { whiteButtonBefore, whiteButtonHeld },
    );
    await page.mouse.move(4, 4);
    await rippleClean();

    const textLinkControl = page.locator(".hero-actions .text-link").first();
    const textLinkBefore = await textLinkControl.evaluate((el) => ({
      color: getComputedStyle(el).color,
      bg: getComputedStyle(el).backgroundColor,
    }));
    await hoverToFull(textLinkControl);
    const textLinkHeld = await readDifference(textLinkControl);
    check(
      "ripple: link hover yields black ripple background with white text",
      textLinkBefore.color === "rgb(95, 95, 95)" &&
        textLinkHeld.color === "rgb(0, 0, 0)" &&
        textLinkHeld.inkBackground === "rgb(255, 255, 255)" &&
        textLinkHeld.inkBlend === "difference" &&
        textLinkHeld.opacity >= 0.99 &&
        textLinkHeld.hostTransform === "none" &&
        textLinkHeld.hostStyle === "" &&
        textLinkHeld.resultBg.every((v) => v === 0) &&
        textLinkHeld.resultText.every((v) => v === 255),
      { textLinkBefore, textLinkHeld },
    );
    await page.mouse.move(4, 4);
    await rippleClean();

    // Hover ripple detail: ink expands from the pointer and holds while hovered;
    // a click reverses the same Motion animation until the ink clears.
    const copy = page.locator(".copy-btn");
    await copy.scrollIntoViewIfNeeded();
    await settleReveal(copy);
    await page.waitForTimeout(160);
    const readCopy = () =>
      copy.evaluate((el) => {
        const ink = el.querySelector(".ripple-ink");
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        const inkCS = ink ? getComputedStyle(ink) : null;
        return {
          hostClass: el.classList.contains("ripple-host"),
          hostPos: cs.position,
          hostOverflow: cs.overflow,
          hostTransform: cs.transform,
          bg: cs.backgroundColor,
          color: cs.color,
          border: cs.borderColor,
          rect: [r.x, r.y, r.width, r.height],
          style: el.getAttribute("style") || "",
          ink: ink
            ? {
                phase: ink.getAttribute("data-ripple"),
                position: inkCS.position,
                radius: inkCS.borderRadius,
                pointerEvents: inkCS.pointerEvents,
                background: inkCS.backgroundColor,
                opacity: parseFloat(inkCS.opacity),
                transform: inkCS.transform,
                animations: ink.getAnimations().map((animation) => ({
                  playState: animation.playState,
                  playbackRate: animation.playbackRate,
                })),
                center: [
                  parseFloat(ink.style.left) + parseFloat(ink.style.width) / 2,
                  parseFloat(ink.style.top) + parseFloat(ink.style.height) / 2,
                ],
              }
            : null,
        };
      });
    const copyBefore = await readCopy();
    const copyBox = await copy.boundingBox();
    const hoverX = copyBox.x + copyBox.width * 0.3;
    const hoverY = copyBox.y + copyBox.height * 0.5;
    await page.mouse.move(hoverX, hoverY);
    await page.waitForTimeout(90);
    const hoverMid = await readCopy();
    const hoverCenterDelta = hoverMid.ink
      ? [
          Math.abs(hoverMid.ink.center[0] - (hoverX - copyBefore.rect[0])),
          Math.abs(hoverMid.ink.center[1] - (hoverY - copyBefore.rect[1])),
        ]
      : [Infinity, Infinity];
    check(
      "ripple: hover starts clipped ink at the pointer while host stays still",
      hoverMid.hostClass &&
        hoverMid.hostPos === "relative" &&
        hoverMid.hostOverflow === "hidden" &&
        hoverMid.hostTransform === "none" &&
        hoverMid.bg === copyBefore.bg &&
        hoverMid.color === copyBefore.color &&
        hoverMid.border === copyBefore.border &&
        hoverMid.style === "" &&
        JSON.stringify(hoverMid.rect) === JSON.stringify(copyBefore.rect) &&
        hoverMid.ink &&
        hoverMid.ink.phase === "in" &&
        hoverMid.ink.position === "absolute" &&
        hoverMid.ink.radius === "50%" &&
        hoverMid.ink.pointerEvents === "none" &&
        hoverMid.ink.background !== "rgba(0, 0, 0, 0)" &&
        hoverMid.ink.animations.some(
          (animation) =>
            animation.playState === "running" && animation.playbackRate === 1,
        ) &&
        hoverMid.ink.opacity > 0 &&
        hoverMid.ink.opacity < 1 &&
        hoverMid.ink.transform !== "none" &&
        hoverCenterDelta[0] <= 1.5 &&
        hoverCenterDelta[1] <= 1.5,
      { copyBefore, hoverMid, hoverCenterDelta },
    );

    await page.waitForFunction(
      () => {
        const ink = document.querySelector(".copy-btn .ripple-ink");
        return (
          ink &&
          ink.getAttribute("data-ripple") === "in" &&
          ink.getAnimations().length === 0 &&
          parseFloat(getComputedStyle(ink).opacity) >= 0.99
        );
      },
      null,
      { timeout: 2000, polling: "raf" },
    );
    const hoverHeld = await readCopy();
    check(
      "ripple: hover holds the expanded ink layer while the host stays still",
      hoverHeld.ink &&
        hoverHeld.ink.phase === "in" &&
        hoverHeld.ink.opacity >= 0.99 &&
        hoverHeld.ink.opacity <= 1 &&
        hoverHeld.ink.animations.length === 0 &&
        hoverHeld.hostClass &&
        hoverHeld.hostOverflow === "hidden" &&
        hoverHeld.hostTransform === "none" &&
        hoverHeld.style === "" &&
        JSON.stringify(hoverHeld.rect) === JSON.stringify(copyBefore.rect),
      { copyBefore, hoverHeld },
    );

    await page.mouse.down();
    await page.waitForTimeout(30);
    const pressMid = await readCopy();
    await page.mouse.up();
    await page.waitForTimeout(110);
    const reverseMid = await readCopy();
    check(
      "ripple: click reverses the hover ink in place",
      pressMid.ink &&
        pressMid.ink.phase === "in" &&
        reverseMid.ink &&
        reverseMid.ink.phase === "out" &&
        reverseMid.ink.animations.some(
          (animation) =>
            animation.playState === "running" && animation.playbackRate === -1,
        ) &&
        reverseMid.ink.opacity < hoverHeld.ink.opacity &&
        reverseMid.ink.opacity >= 0 &&
        reverseMid.ink.transform !== "none" &&
        reverseMid.hostClass &&
        reverseMid.hostOverflow === "hidden" &&
        reverseMid.hostTransform === "none" &&
        reverseMid.style === "" &&
        JSON.stringify(reverseMid.rect) === JSON.stringify(copyBefore.rect),
      { hoverHeld, pressMid, reverseMid },
    );

    await page.waitForFunction(
      () =>
        !document.querySelector(".copy-btn .ripple-ink") &&
        !document.querySelector(".copy-btn.ripple-host"),
      null,
      { timeout: 1600, polling: "raf" },
    );
    const reverseEnd = await readCopy();
    await page.mouse.move(4, 4);
    await page.waitForTimeout(140);
    const afterLeave = await readCopy();
    check(
      "ripple: reversed ink clears and host returns to rest without ghost ink on leave",
      !reverseEnd.hostClass &&
        !reverseEnd.ink &&
        reverseEnd.hostOverflow === copyBefore.hostOverflow &&
        reverseEnd.hostTransform === "none" &&
        reverseEnd.style === "" &&
        JSON.stringify(reverseEnd.rect) === JSON.stringify(copyBefore.rect) &&
        !afterLeave.hostClass &&
        !afterLeave.ink,
      { copyBefore, reverseEnd, afterLeave },
    );

    // Leaving a hovered control reverses a held hover ripple too.
    await page.mouse.move(4, 4);
    await rippleClean();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(100);
    const navLink = page.locator(".nav-desktop .nav-link").first();
    const linkBefore = await navLink.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return {
        rect: [r.x, r.y, r.width, r.height],
        transform: getComputedStyle(el).transform,
        style: el.getAttribute("style") || "",
      };
    });
    await navLink.hover();
    await page.waitForFunction(
      () => {
        const ink = document.querySelector(
          ".nav-desktop .nav-link .ripple-ink",
        );
        return (
          ink &&
          ink.getAnimations().length === 0 &&
          parseFloat(getComputedStyle(ink).opacity) >= 0.99
        );
      },
      null,
      { timeout: 2000, polling: "raf" },
    );
    await page.mouse.move(4, 4);
    await page.waitForTimeout(110);
    const linkLeave = await navLink.evaluate((el) => {
      const ink = el.querySelector(".ripple-ink");
      const r = el.getBoundingClientRect();
      const inkCS = ink ? getComputedStyle(ink) : null;
      return {
        ink: ink
          ? {
              phase: ink.getAttribute("data-ripple"),
              opacity: parseFloat(inkCS.opacity),
              transform: inkCS.transform,
              animations: ink.getAnimations().map((animation) => ({
                playState: animation.playState,
                playbackRate: animation.playbackRate,
              })),
            }
          : null,
        hostClass: el.classList.contains("ripple-host"),
        hostTransform: getComputedStyle(el).transform,
        style: el.getAttribute("style") || "",
        rect: [r.x, r.y, r.width, r.height],
      };
    });
    check(
      "ripple: pointer leave contracts the held ink at full color without shifting the host",
      linkLeave.ink &&
        linkLeave.ink.phase === "out" &&
        linkLeave.ink.animations.some(
          (animation) =>
            animation.playState === "running" && animation.playbackRate === 1,
        ) &&
        linkLeave.ink.opacity >= 0.99 &&
        linkLeave.ink.opacity <= 1 &&
        linkLeave.ink.transform !== "none" &&
        linkLeave.hostClass &&
        linkLeave.hostTransform === "none" &&
        linkLeave.style === "" &&
        JSON.stringify(linkLeave.rect) === JSON.stringify(linkBefore.rect),
      { linkBefore, linkLeave },
    );
    await rippleClean();

    // Keyboard activation (detail === 0) has no hover phase: a centered ink
    // layer plays the reverse (contracting) ripple and clears.
    await copy.scrollIntoViewIfNeeded();
    await settleReveal(copy);
    await copy.focus();
    const copyBeforeKeyboard = await copy.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { rect: [r.x, r.y, r.width, r.height] };
    });
    await page.keyboard.press("Enter");
    await page.waitForTimeout(70);
    const keyboardRipple = await copy.evaluate((el) => {
      const ink = el.querySelector(".ripple-ink");
      const r = el.getBoundingClientRect();
      if (!ink)
        return {
          ink: false,
          rect: [r.x, r.y, r.width, r.height],
          transform: getComputedStyle(el).transform,
          style: el.getAttribute("style") || "",
        };
      const left = parseFloat(ink.style.left);
      const top = parseFloat(ink.style.top);
      const w = parseFloat(ink.style.width);
      const h = parseFloat(ink.style.height);
      return {
        ink: true,
        phase: ink.getAttribute("data-ripple"),
        animations: ink.getAnimations().map((animation) => ({
          playState: animation.playState,
          playbackRate: animation.playbackRate,
        })),
        host: el.classList.contains("ripple-host"),
        centerDelta: [
          Math.abs(left + w / 2 - r.width / 2),
          Math.abs(top + h / 2 - r.height / 2),
        ],
        rect: [r.x, r.y, r.width, r.height],
        transform: getComputedStyle(el).transform,
        style: el.getAttribute("style") || "",
      };
    });
    check(
      "ripple: keyboard activation plays a centered reverse ripple without moving the control",
      keyboardRipple.ink &&
        keyboardRipple.phase === "out" &&
        keyboardRipple.animations.some(
          (animation) =>
            animation.playState === "running" && animation.playbackRate === 1,
        ) &&
        keyboardRipple.host &&
        keyboardRipple.centerDelta[0] <= 1.5 &&
        keyboardRipple.centerDelta[1] <= 1.5 &&
        keyboardRipple.transform === "none" &&
        keyboardRipple.style === "" &&
        JSON.stringify(keyboardRipple.rect) ===
          JSON.stringify(copyBeforeKeyboard.rect),
      { copyBeforeKeyboard, keyboardRipple },
    );
    await rippleClean();

    // Fixed and absolutely positioned controls keep their positioning and
    // geometry while hosting the clipped ink.
    const hostChecks = [];
    for (const item of [
      { sel: ".back-to-top", scroll: "top" },
      { sel: ".video-play-btn", scroll: "#video" },
    ]) {
      await page.mouse.move(4, 4);
      await rippleClean();
      if (item.scroll === "top") {
        await page.evaluate(() => window.scrollTo(0, 1400));
        await page.waitForTimeout(400);
      } else {
        await page.locator(item.scroll).scrollIntoViewIfNeeded();
        await page.waitForTimeout(1600);
      }
      const host = page.locator(item.sel).first();
      const readHost = () =>
        host.evaluate((el) => {
          const cs = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return {
            position: cs.position,
            transform: cs.transform,
            overflow: cs.overflow,
            rect: [r.x, r.y, r.width, r.height],
            hostClass: el.classList.contains("ripple-host"),
            ink: !!el.querySelector(".ripple-ink"),
          };
        });
      const before = await readHost();
      await host.hover();
      await page.waitForTimeout(90);
      const mid = await readHost();
      hostChecks.push({ sel: item.sel, before, mid });
      await page.mouse.move(4, 4);
      await rippleClean();
    }
    check(
      "ripple: fixed and absolute hosts keep their positioning and geometry",
      hostChecks.every(
        ({ before, mid }) =>
          !before.ink &&
          mid.ink &&
          mid.hostClass &&
          mid.position === before.position &&
          mid.transform === "none" &&
          mid.overflow === "hidden" &&
          JSON.stringify(mid.rect) === JSON.stringify(before.rect),
      ),
      hostChecks,
    );

    // The video card inverts its chrome and copy on hover, while the portrait
    // stays layered above the difference ink so the image itself is untouched.
    await page.mouse.move(4, 4);
    await rippleClean();
    await page.locator("#video").scrollIntoViewIfNeeded();
    await page.waitForTimeout(1600);
    const videoPosterBox = await page.locator(".video-poster").boundingBox();
    const videoPhotoBox = await page.locator(".vp-photo").boundingBox();
    const videoBefore = await page.evaluate(() => {
      const photo = document.querySelector(".vp-photo");
      const cs = getComputedStyle(photo);
      const r = photo.getBoundingClientRect();
      return {
        position: cs.position,
        zIndex: cs.zIndex,
        pointerEvents: cs.pointerEvents,
        filter: cs.filter,
        opacity: cs.opacity,
        transform: cs.transform,
        mixBlendMode: cs.mixBlendMode,
        rect: [r.x, r.y, r.width, r.height],
      };
    });
    const videoBeforeShot = await page.screenshot({ clip: videoPosterBox });
    await hoverToFull(page.locator(".video-play-btn").first());
    const videoHeld = await page.evaluate(() => {
      const photo = document.querySelector(".vp-photo");
      const button = document.querySelector(".video-play-btn");
      const ink = button.querySelector(".ripple-ink");
      const pcs = getComputedStyle(photo);
      const bcs = getComputedStyle(button);
      const ics = ink ? getComputedStyle(ink) : null;
      const r = photo.getBoundingClientRect();
      return {
        position: pcs.position,
        zIndex: pcs.zIndex,
        pointerEvents: pcs.pointerEvents,
        filter: pcs.filter,
        opacity: pcs.opacity,
        transform: pcs.transform,
        mixBlendMode: pcs.mixBlendMode,
        rect: [r.x, r.y, r.width, r.height],
        host: button.classList.contains("ripple-host"),
        buttonZIndex: bcs.zIndex,
        ink: ink
          ? {
              zIndex: ics.zIndex,
              blend: ics.mixBlendMode,
              opacity: parseFloat(ics.opacity),
              bg: ics.backgroundColor,
            }
          : null,
      };
    });
    const videoAfterShot = await page.screenshot({ clip: videoPosterBox });
    const videoPixels = await page.evaluate(
      async ({ beforeSrc, afterSrc, clip, photo }) => {
        const load = (src) =>
          new Promise((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = reject;
            image.src = src;
          });
        const [beforeImage, afterImage] = await Promise.all([
          load("data:image/png;base64," + beforeSrc),
          load("data:image/png;base64," + afterSrc),
        ]);
        const canvasA = document.createElement("canvas");
        const canvasB = document.createElement("canvas");
        canvasA.width = canvasB.width = beforeImage.width;
        canvasA.height = canvasB.height = beforeImage.height;
        const ctxA = canvasA.getContext("2d", { willReadFrequently: true });
        const ctxB = canvasB.getContext("2d", { willReadFrequently: true });
        ctxA.drawImage(beforeImage, 0, 0);
        ctxB.drawImage(afterImage, 0, 0);
        const sample = (x, y) => {
          const px = Math.round((x - clip.x) * (beforeImage.width / clip.width));
          const py = Math.round((y - clip.y) * (beforeImage.height / clip.height));
          const a = ctxA.getImageData(px, py, 1, 1).data;
          const b = ctxB.getImageData(px, py, 1, 1).data;
          return {
            before: [a[0], a[1], a[2]],
            after: [b[0], b[1], b[2]],
            delta: Math.max(
              Math.abs(a[0] - b[0]),
              Math.abs(a[1] - b[1]),
              Math.abs(a[2] - b[2]),
            ),
          };
        };
        return {
          face: sample(
            photo.x + photo.width * 0.5,
            photo.y + photo.height * 0.45,
          ),
          suit: sample(
            photo.x + photo.width * 0.75,
            photo.y + photo.height * 0.8,
          ),
          cardBg: sample(
            clip.x + clip.width * 0.1,
            clip.y + clip.height * 0.12,
          ),
        };
      },
      {
        beforeSrc: videoBeforeShot.toString("base64"),
        afterSrc: videoAfterShot.toString("base64"),
        clip: videoPosterBox,
        photo: videoPhotoBox,
      },
    );
    check(
      "ripple: video card hover inverts chrome while portrait stays untouched",
      videoBefore.position === "relative" &&
        videoBefore.zIndex === "1" &&
        videoBefore.pointerEvents === "none" &&
        videoBefore.filter === "none" &&
        videoBefore.opacity === "1" &&
        videoBefore.transform === "none" &&
        videoBefore.mixBlendMode === "normal" &&
        videoHeld.host &&
        videoHeld.ink &&
        videoHeld.ink.blend === "difference" &&
        videoHeld.ink.opacity >= 0.99 &&
        videoHeld.ink.bg === "rgb(255, 255, 255)" &&
        videoHeld.ink.zIndex === "0" &&
        videoHeld.buttonZIndex === "auto" &&
        videoHeld.position === videoBefore.position &&
        videoHeld.zIndex === videoBefore.zIndex &&
        videoHeld.pointerEvents === videoBefore.pointerEvents &&
        videoHeld.filter === videoBefore.filter &&
        videoHeld.opacity === videoBefore.opacity &&
        videoHeld.transform === videoBefore.transform &&
        videoHeld.mixBlendMode === videoBefore.mixBlendMode &&
        JSON.stringify(videoHeld.rect) === JSON.stringify(videoBefore.rect) &&
        videoPixels.face.delta <= 6 &&
        videoPixels.suit.delta <= 6 &&
        videoPixels.cardBg.delta >= 100,
      {
        videoBefore,
        videoHeld,
        videoPixels,
      },
    );
    await page.mouse.move(4, 4);
    await rippleClean();

    check("reveals/ripple: no errors", errors.length === 0, errors);
    await context.close();
  }

  /* ================= 10. Theme spread, mobile menu slide, disclosure motion ================= */
  {
    const { context, page, errors } = await open(browser);
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.waitForFunction(() => window.__loaderDone === true, null, {
      timeout: 3000,
    });

    const toggle = page.locator(".theme-toggle");
    await toggle.click();
    await page.waitForTimeout(60);
    const spreadMid = await page.evaluate(() => {
      const root = document.documentElement;
      const button = document.querySelector(".theme-toggle");
      const cs = getComputedStyle(button);
      const runs = document
        .getAnimations()
        .filter((a) => a.playState === "running" && a.effect);
      const hasClip = runs.some((a) => {
        if (!a.effect.pseudoElement) return false;
        try {
          return (a.effect.getKeyframes() || []).some(
            (k) => typeof k.clipPath === "string" && k.clipPath.includes("circle("),
          );
        } catch (error) {
          return false;
        }
      });
      const buttonMotion = runs.some((a) => {
        if (!a.effect.pseudoElement) return false;
        if (!a.effect.pseudoElement.includes("motion-view")) return false;
        try {
          return (a.effect.getKeyframes() || []).some(
            (k) =>
              typeof k.transform === "string" && k.transform.includes("rotate"),
          );
        } catch (error) {
          return false;
        }
      });
      return {
        theme: root.dataset.theme,
        store: localStorage.getItem("portfolio-theme"),
        switching: root.classList.contains("theme-switching"),
        anim: root.classList.contains("theme-anim"),
        vtRunning: runs.filter(
          (a) => a.effect.pseudoElement && a.effect.pseudoElement.includes("view-transition"),
        ).length,
        hasClip,
        buttonMotion,
        toggleName: cs.viewTransitionName,
        btnStyle: button.getAttribute("style") || "",
        bg: getComputedStyle(document.body).backgroundColor,
      };
    });
    check(
      "theme spread: circle view transition + toggle rotate/opacity Motion run, theme applied",
      spreadMid.theme === "dark" &&
        spreadMid.store === "dark" &&
        spreadMid.switching &&
        !spreadMid.anim &&
        spreadMid.vtRunning > 0 &&
        spreadMid.hasClip &&
        spreadMid.buttonMotion &&
        spreadMid.toggleName.includes("motion-view") &&
        spreadMid.bg === "rgb(17, 17, 17)",
      spreadMid,
    );
    // Move the pointer off the toggle before settling so pointer state cannot
    // be confused with leftover Motion styles from the theme transition.
    await page.mouse.move(4, 4);
    await page.waitForTimeout(950);
    const spreadEnd = await page.evaluate(() => {
      const root = document.documentElement;
      const button = document.querySelector(".theme-toggle");
      const cs = getComputedStyle(button);
      return {
        theme: root.dataset.theme,
        store: localStorage.getItem("portfolio-theme"),
        label: button.getAttribute("aria-label"),
        meta: document.querySelector("meta[name=theme-color]").content,
        switching: root.classList.contains("theme-switching"),
        anim: root.classList.contains("theme-anim"),
        toggleName: cs.viewTransitionName,
        toggleTransform: cs.transform,
        toggleOpacity: cs.opacity,
        btnStyle: button.getAttribute("style") || "",
        vtRunning: document
          .getAnimations()
          .filter(
            (a) =>
              a.playState === "running" &&
              a.effect &&
              a.effect.pseudoElement &&
              a.effect.pseudoElement.includes("view-transition"),
          ).length,
        toggleAnims: button.getAnimations().length,
        bg: getComputedStyle(document.body).backgroundColor,
      };
    });
    check(
      "theme spread: settles dark and clears switching class + toggle styles",
      spreadEnd.theme === "dark" &&
        spreadEnd.store === "dark" &&
        spreadEnd.label === "Switch to light theme" &&
        spreadEnd.meta === "#111111" &&
        !spreadEnd.switching &&
        !spreadEnd.anim &&
        spreadEnd.toggleName === "none" &&
        spreadEnd.toggleTransform === "none" &&
        spreadEnd.toggleOpacity === "1" &&
        spreadEnd.btnStyle === "" &&
        spreadEnd.vtRunning === 0 &&
        spreadEnd.toggleAnims === 0 &&
        spreadEnd.bg === "rgb(17, 17, 17)",
      spreadEnd,
    );

    // Rapid triple click interrupts transitions and must settle on the parity state.
    for (let i = 0; i < 3; i++) {
      await page.evaluate(() =>
        document.querySelector(".theme-toggle").click(),
      );
      await page.waitForTimeout(40);
    }
    await page.waitForTimeout(1300);
    const rapidTheme = await page.evaluate(() => {
      const root = document.documentElement;
      const button = document.querySelector(".theme-toggle");
      return {
        theme: root.dataset.theme,
        store: localStorage.getItem("portfolio-theme"),
        label: button.getAttribute("aria-label"),
        meta: document.querySelector("meta[name=theme-color]").content,
        switching: root.classList.contains("theme-switching"),
        anim: root.classList.contains("theme-anim"),
        btnStyle: button.getAttribute("style") || "",
        bg: getComputedStyle(document.body).backgroundColor,
        running: document
          .getAnimations()
          .filter(
            (a) =>
              a.playState === "running" &&
              a.effect &&
              a.effect.pseudoElement &&
              a.effect.pseudoElement.includes("view-transition"),
          ).length,
      };
    });
    check(
      "theme rapid triple-click: interrupts cleanly to parity theme with styles cleared",
      rapidTheme.theme === "light" &&
        rapidTheme.store === "light" &&
        rapidTheme.label === "Switch to dark theme" &&
        rapidTheme.meta === "#ffffff" &&
        !rapidTheme.switching &&
        !rapidTheme.anim &&
        rapidTheme.btnStyle === "" &&
        rapidTheme.bg === "rgb(255, 255, 255)" &&
        rapidTheme.running === 0,
      rapidTheme,
    );

    // Disclosure motion: open fades/lifts body and rotates icon via Motion, then CSS
    // keeps the open rotation through .is-open; closing rotates back to rest.
    const details = page.locator("#workflow-details");
    await details.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1600);
    const detailsBefore = await page.evaluate(() => {
      const d = document.querySelector("#workflow-details");
      const icon = d.querySelector(".workflow-details-icon");
      return {
        open: d.open,
        openClass: d.classList.contains("is-open"),
        icon: getComputedStyle(icon).transform,
      };
    });
    check(
      "details disclosure: starts closed with unrotated icon",
      !detailsBefore.open && !detailsBefore.openClass && detailsBefore.icon === "none",
      detailsBefore,
    );
    await page.locator("#workflow-details > summary").click();
    await page.waitForTimeout(70);
    const detailsMid = await page.evaluate(() => {
      const d = document.querySelector("#workflow-details");
      const body = d.querySelector(".workflow-details-body");
      const icon = d.querySelector(".workflow-details-icon");
      const bs = getComputedStyle(body);
      const is = getComputedStyle(icon);
      return {
        open: d.open,
        bodyOpacity: parseFloat(bs.opacity),
        bodyTransform: bs.transform,
        bodyAnim: bs.animationName,
        iconTransform: is.transform,
        iconAnim: is.animationName,
        bodyRunning: body
          .getAnimations()
          .filter((a) => a.playState === "running").length,
        iconRunning: icon
          .getAnimations()
          .filter((a) => a.playState === "running").length,
      };
    });
    check(
      "details disclosure: opening animates body fade/lift + icon rotation through Motion",
      detailsMid.open &&
        detailsMid.bodyAnim === "none" &&
        detailsMid.iconAnim === "none" &&
        detailsMid.bodyRunning > 0 &&
        detailsMid.iconRunning > 0 &&
        detailsMid.bodyOpacity > 0 &&
        detailsMid.bodyOpacity < 1 &&
        detailsMid.iconTransform !== "none",
      detailsMid,
    );
    await page.waitForTimeout(420);
    const detailsOpen = await page.evaluate(() => {
      const d = document.querySelector("#workflow-details");
      const body = d.querySelector(".workflow-details-body");
      const icon = d.querySelector(".workflow-details-icon");
      const is = getComputedStyle(icon);
      return {
        open: d.open,
        openClass: d.classList.contains("is-open"),
        bodyOpacity: getComputedStyle(body).opacity,
        bodyTransform: getComputedStyle(body).transform,
        bodyStyle: body.getAttribute("style") || "",
        iconTransform: is.transform,
        iconStyle: icon.getAttribute("style") || "",
        bodyRunning: body
          .getAnimations()
          .filter((a) => a.playState === "running").length,
        iconRunning: icon
          .getAnimations()
          .filter((a) => a.playState === "running").length,
      };
    });
    check(
      "details disclosure: open settles with rotated icon, visible body, cleared styles",
      detailsOpen.open &&
        detailsOpen.openClass &&
        detailsOpen.bodyOpacity === "1" &&
        (detailsOpen.bodyTransform === "none" ||
          detailsOpen.bodyTransform === "matrix(1, 0, 0, 1, 0, 0)") &&
        detailsOpen.bodyStyle === "" &&
        detailsOpen.iconStyle === "" &&
        detailsOpen.iconTransform.startsWith("matrix(-1") &&
        detailsOpen.bodyRunning === 0 &&
        detailsOpen.iconRunning === 0,
      detailsOpen,
    );
    await page.locator("#workflow-details > summary").click();
    await page.waitForTimeout(70);
    const closeIconRunning = await page.evaluate(() =>
      document
        .querySelector("#workflow-details .workflow-details-icon")
        .getAnimations()
        .some((a) => a.playState === "running"),
    );
    await page.waitForTimeout(360);
    const detailsClosed = await page.evaluate(() => {
      const d = document.querySelector("#workflow-details");
      const icon = d.querySelector(".workflow-details-icon");
      return {
        open: d.open,
        openClass: d.classList.contains("is-open"),
        iconTransform: getComputedStyle(icon).transform,
        iconStyle: icon.getAttribute("style") || "",
        iconRunning: icon
          .getAnimations()
          .filter((a) => a.playState === "running").length,
      };
    });
    check(
      "details disclosure: closing rotates back and clears Motion styles",
      closeIconRunning &&
        !detailsClosed.open &&
        !detailsClosed.openClass &&
        detailsClosed.iconStyle === "" &&
        detailsClosed.iconTransform === "none" &&
        detailsClosed.iconRunning === 0,
      { closeIconRunning, detailsClosed },
    );
    check("theme/details: no errors", errors.length === 0, errors);
    await context.close();
  }

  {
    // Fallback when View Transitions are unavailable: CSS crossfade class path.
    const { context, page, errors } = await open(browser);
    await page.addInitScript(() => {
      try {
        delete Document.prototype.startViewTransition;
      } catch (error) {
        Document.prototype.startViewTransition = undefined;
      }
    });
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.waitForFunction(() => window.__loaderDone === true, null, {
      timeout: 3000,
    });
    const hasVT = await page.evaluate(
      () => typeof document.startViewTransition,
    );
    await page.locator(".theme-toggle").click();
    await page.waitForTimeout(60);
    const fbMid = await page.evaluate(() => {
      const root = document.documentElement;
      const cs = getComputedStyle(document.body);
      return {
        theme: root.dataset.theme,
        anim: root.classList.contains("theme-anim"),
        switching: root.classList.contains("theme-switching"),
        transition: cs.transitionDuration,
        bg: cs.backgroundColor,
      };
    });
    check(
      "theme fallback (no View Transitions): crossfade class applies + theme switches",
      hasVT === "undefined" &&
        fbMid.theme === "dark" &&
        fbMid.anim &&
        !fbMid.switching &&
        fbMid.transition
          .split(",")
          .some((part) => parseFloat(part) > 0),
      { hasVT, fbMid },
    );
    await page.mouse.move(4, 4);
    await page.waitForTimeout(380);
    const fbEnd = await page.evaluate(() => {
      const root = document.documentElement;
      const button = document.querySelector(".theme-toggle");
      return {
        theme: root.dataset.theme,
        anim: root.classList.contains("theme-anim"),
        switching: root.classList.contains("theme-switching"),
        bg: getComputedStyle(document.body).backgroundColor,
        btnStyle: button.getAttribute("style") || "",
        btnRunning: button
          .getAnimations()
          .filter((a) => a.playState === "running").length,
        vtRunning: document
          .getAnimations()
          .filter(
            (a) =>
              a.playState === "running" &&
              a.effect &&
              a.effect.pseudoElement &&
              a.effect.pseudoElement.includes("view-transition"),
          ).length,
      };
    });
    check(
      "theme fallback: crossfade class clears, dark tokens settle, no leftovers",
      fbEnd.theme === "dark" &&
        !fbEnd.anim &&
        !fbEnd.switching &&
        fbEnd.bg === "rgb(17, 17, 17)" &&
        fbEnd.btnStyle === "" &&
        fbEnd.btnRunning === 0 &&
        fbEnd.vtRunning === 0,
      fbEnd,
    );
    check("theme fallback: no errors", errors.length === 0, errors);
    await context.close();
  }

  {
    // Mobile menu slides down open and up close; rapid toggles and resize stay clean.
    const { context, page, errors } = await open(browser, {
      viewport: { width: 375, height: 812 },
    });
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.waitForFunction(() => window.__loaderDone === true, null, {
      timeout: 3000,
    });
    const btn = page.locator(".menu-btn");
    await btn.click();
    await page.waitForTimeout(50);
    const openMid = await page.evaluate(() => {
      const m = document.getElementById("mobile-menu");
      const cs = getComputedStyle(m);
      return {
        expanded: document.querySelector(".menu-btn").getAttribute("aria-expanded"),
        openClass: m.classList.contains("is-open"),
        closing: m.classList.contains("is-closing"),
        display: cs.display,
        opacity: parseFloat(cs.opacity),
        transform: cs.transform,
        inert: m.inert,
        running: m.getAnimations().filter((a) => a.playState === "running").length,
        anim: cs.animationName,
      };
    });
    check(
      "menu motion: opens sliding down + fading in via Motion with inert off",
      openMid.expanded === "true" &&
        openMid.openClass &&
        !openMid.closing &&
        openMid.display === "block" &&
        openMid.inert === false &&
        openMid.anim === "none" &&
        openMid.running > 0 &&
        (openMid.opacity < 1 || openMid.transform !== "none"),
      openMid,
    );
    await page.waitForTimeout(470);
    const openEnd = await page.evaluate(() => {
      const m = document.getElementById("mobile-menu");
      const cs = getComputedStyle(m);
      return {
        openClass: m.classList.contains("is-open"),
        closing: m.classList.contains("is-closing"),
        opacity: cs.opacity,
        transform: cs.transform,
        inert: m.inert,
        style: m.getAttribute("style") || "",
        running: m.getAnimations().filter((a) => a.playState === "running").length,
      };
    });
    check(
      "menu motion: open settles fully visible with Motion styles cleared",
      openEnd.openClass &&
        !openEnd.closing &&
        openEnd.opacity === "1" &&
        (openEnd.transform === "none" ||
          openEnd.transform === "matrix(1, 0, 0, 1, 0, 0)") &&
        openEnd.inert === false &&
        openEnd.style === "" &&
        openEnd.running === 0,
      openEnd,
    );

    await page.keyboard.press("Escape");
    await page.waitForTimeout(50);
    const closeMid = await page.evaluate(() => {
      const m = document.getElementById("mobile-menu");
      const cs = getComputedStyle(m);
      return {
        expanded: document.querySelector(".menu-btn").getAttribute("aria-expanded"),
        focus: document.activeElement.className,
        openClass: m.classList.contains("is-open"),
        closing: m.classList.contains("is-closing"),
        display: cs.display,
        pointer: cs.pointerEvents,
        opacity: parseFloat(cs.opacity),
        transform: cs.transform,
        inert: m.inert,
        running: m.getAnimations().filter((a) => a.playState === "running").length,
      };
    });
    check(
      "menu motion: Escape closes sliding up + fading out, disables interaction, restores focus",
      closeMid.expanded === "false" &&
        closeMid.focus.includes("menu-btn") &&
        !closeMid.openClass &&
        closeMid.closing &&
        closeMid.display === "block" &&
        closeMid.pointer === "none" &&
        closeMid.inert === true &&
        closeMid.running > 0 &&
        (closeMid.opacity < 1 || closeMid.transform !== "none"),
      closeMid,
    );
    await page.waitForTimeout(340);
    const closeEnd = await page.evaluate(() => {
      const m = document.getElementById("mobile-menu");
      return {
        expanded: document.querySelector(".menu-btn").getAttribute("aria-expanded"),
        openClass: m.classList.contains("is-open"),
        closing: m.classList.contains("is-closing"),
        display: getComputedStyle(m).display,
        style: m.getAttribute("style") || "",
        running: m.getAnimations().filter((a) => a.playState === "running").length,
      };
    });
    check(
      "menu motion: close settles hidden with classes + styles cleared",
      closeEnd.expanded === "false" &&
        !closeEnd.openClass &&
        !closeEnd.closing &&
        closeEnd.display === "none" &&
        closeEnd.style === "" &&
        closeEnd.running === 0,
      closeEnd,
    );

    // Rapid open -> close -> open mid-flight must end open and clean.
    await btn.click();
    await page.waitForTimeout(80);
    await btn.click();
    await page.waitForTimeout(60);
    await btn.click();
    await page.waitForTimeout(520);
    const rapidMenu = await page.evaluate(() => {
      const m = document.getElementById("mobile-menu");
      const cs = getComputedStyle(m);
      return {
        expanded: document.querySelector(".menu-btn").getAttribute("aria-expanded"),
        openClass: m.classList.contains("is-open"),
        closing: m.classList.contains("is-closing"),
        display: cs.display,
        opacity: cs.opacity,
        transform: cs.transform,
        inert: m.inert,
        style: m.getAttribute("style") || "",
        running: m.getAnimations().filter((a) => a.playState === "running").length,
      };
    });
    check(
      "menu motion: rapid toggle settles open without stale styles",
      rapidMenu.expanded === "true" &&
        rapidMenu.openClass &&
        !rapidMenu.closing &&
        rapidMenu.display === "block" &&
        rapidMenu.opacity === "1" &&
        (rapidMenu.transform === "none" ||
          rapidMenu.transform === "matrix(1, 0, 0, 1, 0, 0)") &&
        rapidMenu.inert === false &&
        rapidMenu.style === "" &&
        rapidMenu.running === 0,
      rapidMenu,
    );

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(60);
    const resized = await page.evaluate(() => {
      const m = document.getElementById("mobile-menu");
      return {
        expanded: document.querySelector(".menu-btn").getAttribute("aria-expanded"),
        openClass: m.classList.contains("is-open"),
        closing: m.classList.contains("is-closing"),
        display: getComputedStyle(m).display,
        inert: m.inert,
        style: m.getAttribute("style") || "",
        running: m.getAnimations().filter((a) => a.playState === "running").length,
      };
    });
    check(
      "menu motion: resize past desktop hides menu immediately with styles cleared",
      resized.expanded === "false" &&
        !resized.openClass &&
        !resized.closing &&
        resized.display === "none" &&
        resized.inert === true &&
        resized.style === "" &&
        resized.running === 0,
      resized,
    );
    check("menu motion: no errors", errors.length === 0, errors);
    await context.close();
  }

  {
    // Reduced motion: menu and theme snap without animations or inline styles.
    const { context, page, errors } = await open(browser, {
      viewport: { width: 375, height: 812 },
      reducedMotion: "reduce",
    });
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.waitForFunction(() => window.__loaderDone === true, null, {
      timeout: 3000,
    });
    await page.locator(".menu-btn").click();
    const rmOpen = await page.evaluate(() => {
      const m = document.getElementById("mobile-menu");
      const cs = getComputedStyle(m);
      return {
        expanded: document.querySelector(".menu-btn").getAttribute("aria-expanded"),
        openClass: m.classList.contains("is-open"),
        closing: m.classList.contains("is-closing"),
        display: cs.display,
        opacity: cs.opacity,
        transform: cs.transform,
        inert: m.inert,
        style: m.getAttribute("style") || "",
        running: m.getAnimations().length,
      };
    });
    await page.keyboard.press("Escape");
    const rmClose = await page.evaluate(() => {
      const m = document.getElementById("mobile-menu");
      return {
        expanded: document.querySelector(".menu-btn").getAttribute("aria-expanded"),
        focus: document.activeElement.className,
        openClass: m.classList.contains("is-open"),
        closing: m.classList.contains("is-closing"),
        display: getComputedStyle(m).display,
        inert: m.inert,
        style: m.getAttribute("style") || "",
        running: m.getAnimations().length,
      };
    });
    check(
      "reduced motion menu: open/close snap with no animation or inline styles",
      rmOpen.expanded === "true" &&
        rmOpen.openClass &&
        !rmOpen.closing &&
        rmOpen.display === "block" &&
        rmOpen.opacity === "1" &&
        rmOpen.transform === "none" &&
        rmOpen.inert === false &&
        rmOpen.style === "" &&
        rmOpen.running === 0 &&
        rmClose.expanded === "false" &&
        rmClose.focus.includes("menu-btn") &&
        !rmClose.openClass &&
        !rmClose.closing &&
        rmClose.display === "none" &&
        rmClose.inert === true &&
        rmClose.style === "" &&
        rmClose.running === 0,
      { rmOpen, rmClose },
    );
    check("reduced motion menu: no errors", errors.length === 0, errors);
    await context.close();
  }

  /* ================= 11. Lenis wheel scrolling: smooth ease-out with no tail stutter ================= */
  {
    const { context, page, errors } = await open(browser);
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.waitForFunction(() => window.__loaderDone === true, null, {
      timeout: 4000,
    });
    await page.evaluate(async () => {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      if (window.__lenis) window.__lenis.reset();
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
      window.__wheelFrames = [];
      window.__wheelTrace = true;
      let t0 = 0;
      const tick = () => {
        if (!t0) t0 = performance.now();
        const lenis = window.__lenis;
        window.__wheelFrames.push({
          t: performance.now() - t0,
          y: window.scrollY,
          smooth: !!lenis && lenis.isScrolling === "smooth",
        });
        if (window.__wheelTrace) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await page.mouse.move(640, 320);
    await page.mouse.wheel(0, 100);
    await page.waitForTimeout(800);
    const wheel = await page.evaluate(() => {
      window.__wheelTrace = false;
      const frames = window.__wheelFrames || [];
      const deltas = [];
      for (let i = 1; i < frames.length; i++)
        deltas.push({
          t: frames[i].t,
          dy: frames[i].y - frames[i - 1].y,
          y: frames[i].y,
          smooth: frames[i].smooth,
        });
      const start = deltas.findIndex((d) => d.y !== 0);
      const moving = start >= 0 ? deltas.slice(start) : [];
      const lastMoveIdx = moving.reduce(
        (acc, d, i) => (d.dy !== 0 ? i : acc),
        -1,
      );
      const firstMoveT = start >= 0 ? Math.round(deltas[start].t) : -1;
      const lastMoveT =
        lastMoveIdx >= 0 ? Math.round(moving[lastMoveIdx].t) : -1;
      const lastSmoothT = moving.reduce(
        (acc, d) => (d.smooth ? Math.round(d.t) : acc),
        -1,
      );
      let zeroFrames = 0;
      let maxZeroRun = 0;
      let run = 0;
      let maxDy = 0;
      if (lastMoveIdx >= 0) {
        for (const d of moving.slice(0, lastMoveIdx + 1)) {
          if (d.dy === 0) {
            zeroFrames++;
            run++;
            maxZeroRun = Math.max(maxZeroRun, run);
          } else {
            run = 0;
          }
          if (Math.abs(d.dy) > maxDy) maxDy = Math.abs(d.dy);
        }
      }
      return {
        endY: Math.round(window.scrollY),
        firstMoveT,
        lastMoveT,
        lastSmoothT,
        tail: lastSmoothT - lastMoveT,
        zeroFrames,
        maxZeroRun,
        maxDy,
        monotonic: moving.every((d, i) => i === 0 || d.y >= moving[i - 1].y),
      };
    });
    check(
      "wheel scrolling: Lenis glides monotonically and settles without a stuttering tail",
      wheel.endY >= 99 &&
        wheel.endY <= 101 &&
        wheel.monotonic &&
        wheel.firstMoveT >= 0 &&
        wheel.firstMoveT <= 120 &&
        wheel.lastMoveT > 0 &&
        wheel.lastMoveT <= 1000 &&
        wheel.tail >= -50 &&
        wheel.tail <= 150 &&
        wheel.zeroFrames <= 3 &&
        wheel.maxZeroRun <= 1 &&
        wheel.maxDy <= 25,
      wheel,
    );
    check("wheel scrolling: no errors", errors.length === 0, errors);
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
