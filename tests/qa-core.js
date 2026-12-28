const { chromium } = require('playwright-core');
const fs = require('fs');
const BASE = 'http://127.0.0.1:4173/';
const EXE = '/usr/bin/google-chrome-stable';
const results = [];
function check(name, cond, detail) {
  results.push({ name, ok: !!cond, detail: cond ? undefined : detail });
  if (!cond) console.log('FAIL:', name, detail === undefined ? '' : JSON.stringify(detail));
}

async function open(browser, opts = {}) {
  const context = await browser.newContext({
    viewport: opts.viewport || { width: 1280, height: 800 },
    colorScheme: opts.colorScheme || 'light',
    reducedMotion: opts.reducedMotion || 'no-preference',
    hasTouch: !!opts.hasTouch,
    isMobile: !!opts.isMobile,
    javaScriptEnabled: opts.javaScriptEnabled !== false,
    deviceScaleFactor: 1
  });
  if (opts.permissions) await context.grantPermissions(opts.permissions, { origin: BASE });
  const page = await context.newPage();
  const errors = [];
  const requests = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push('[' + m.type() + '] ' + m.text()); });
  page.on('pageerror', e => errors.push('[pageerror] ' + e.message));
  page.on('requestfailed', r => errors.push('[requestfailed] ' + r.url() + ' ' + (r.failure() && r.failure().errorText)));
  page.on('response', r => { if (r.status() >= 400) errors.push('[http ' + r.status() + '] ' + r.url()); });
  page.on('request', r => requests.push(r.url()));
  return { context, page, errors, requests };
}

async function revealAll(page) {
  await page.evaluate(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const max = () => document.documentElement.scrollHeight - window.innerHeight;
    let y = 0;
    while (y < max()) {
      y = Math.min(y + Math.max(240, window.innerHeight * 0.6), max());
      window.scrollTo({ top: y, behavior: 'instant' });
      await sleep(70);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    await sleep(1600);
  });
}

async function settleScroll(page) {
  await page.waitForTimeout(500);
  await page.evaluate(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    let last = -1;
    for (let i = 0; i < 30; i++) {
      if (window.scrollY === last) break;
      last = window.scrollY;
      await sleep(50);
    }
  });
}

(async () => {
  const browser = await chromium.launch({ executablePath: EXE, headless: true, args: ['--no-sandbox', '--font-render-hinting=none'] });

  /* ---------------- 1. Layout matrix ---------------- */
  const viewports = [
    ['320x568', 320, 568], ['360x740', 360, 740], ['375x812', 375, 812], ['414x896', 414, 896],
    ['768x1024', 768, 1024], ['820x1180', 820, 1180], ['1024x768', 1024, 768],
    ['1280x800', 1280, 800], ['1440x900', 1440, 900], ['landscape-667x375', 667, 375]
  ];
  for (const [label, width, height] of viewports) {
    const mobile = width < 720;
    const { context, page, errors, requests } = await open(browser, { viewport: { width, height } });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);
    const loadedExternal = requests.filter(u => !u.startsWith(BASE));
    check(label + ': no external requests on load', loadedExternal.length === 0, loadedExternal);
    check(label + ': no console/network errors', errors.length === 0, errors);
    await revealAll(page);
    const m = await page.evaluate(() => {
      const ids = Array.from(document.querySelectorAll('[id]')).map(e => e.id);
      const dupIds = ids.filter((id, i) => ids.indexOf(id) !== i);
      const imgs = Array.from(document.images).map(i => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0 }));
      const nested = document.querySelectorAll('a a, a button, button a, a input, button button, a label').length;
      const ext = Array.from(document.querySelectorAll('a[target="_blank"]')).map(a => ({
        href: a.getAttribute('href'),
        rel: a.getAttribute('rel') || '',
        hint: (a.textContent || '').includes('opens in a new tab') || !!a.getAttribute('aria-label')
      }));
      const badHash = Array.from(document.querySelectorAll('a[href^="#"]')).map(a => a.getAttribute('href'))
        .filter(h => h !== '#' && !h.startsWith('#/') && !document.getElementById(decodeURIComponent(h.slice(1))));
      return {
        scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth,
        bodyScrollWidth: document.body.scrollWidth,
        h1Home: document.querySelectorAll('#home-view h1').length,
        dupIds, badImgs: imgs.filter(i => !i.ok), nested,
        badExt: ext.filter(e => !/noopener/.test(e.rel) || !e.hint),
        badHash, sections: ['top','work','workflow','about','video','experience','skills','writing','contact','main'].filter(id => !document.getElementById(id)),
        skippedHeadings: (() => { const hs = Array.from(document.querySelectorAll('#home-view h1,#home-view h2,#home-view h3')).map(h => +h.tagName[1]); let bad = 0; for (let i = 1; i < hs.length; i++) if (hs[i] - hs[i-1] > 1) bad++; return bad; })()
      };
    });
    check(label + ': no horizontal overflow', m.scrollWidth <= m.innerWidth && m.bodyScrollWidth <= m.innerWidth, m);
    check(label + ': all images loaded', m.badImgs.length === 0, m.badImgs);
    check(label + ': no duplicate IDs', m.dupIds.length === 0, m.dupIds);
    check(label + ': no nested interactive elements', m.nested === 0, m.nested);
    check(label + ': external links safe + hinted', m.badExt.length === 0, m.badExt);
    check(label + ': hash links resolve', m.badHash.length === 0, m.badHash);
    check(label + ': required anchors present', m.sections.length === 0, m.sections);
    check(label + ': one h1 on home', m.h1Home === 1, m.h1Home);
    check(label + ': heading order sane', m.skippedHeadings === 0, m.skippedHeadings);
    if (['320x568', '375x812', '768x1024', '1024x768', '1440x900', 'landscape-667x375'].includes(label)) {
      await page.screenshot({ path: `/tmp/opencode/test/shot-${label}-full.png`, fullPage: true });
    }
    await context.close();
  }

  /* ---------------- 2. Touch targets (coarse pointer, mobile) ---------------- */
  {
    const { context, page, errors } = await open(browser, { viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.locator('#workflow-details').evaluate(details => { details.open = true; });
    const sizes = await page.evaluate(() => {
      const sels = ['.menu-btn', '.theme-toggle', '.social-btn', '.hero-actions .btn-primary', '.copy-btn', '.loop-tab'];
      return sels.map(sel => { const el = document.querySelector(sel); const r = el.getBoundingClientRect(); return { sel, w: Math.round(r.width), h: Math.round(r.height) }; });
    });
    check('touch: menu/theme >= 44px', sizes.filter(s => s.sel.includes('menu-btn') || s.sel.includes('theme-toggle')).every(s => s.w >= 44 && s.h >= 44), sizes);
    check('touch: social/CTA/copy heights >= 44px', sizes.filter(s => !s.sel.includes('menu-btn') && !s.sel.includes('theme-toggle')).every(s => s.h >= 44), sizes);
    check('touch: no errors', errors.length === 0, errors);
    await context.close();
  }

  /* ---------------- 3. Theme toggle + persistence + no flash ---------------- */
  {
    const { context, page, errors } = await open(browser, { viewport: { width: 1280, height: 800 } });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    const toggle = page.locator('.theme-toggle');
    const before = await page.evaluate(() => ({ theme: document.documentElement.dataset.theme, label: document.querySelector('.theme-toggle').getAttribute('aria-label'), meta: document.querySelector('meta[name=theme-color]').content, store: localStorage.getItem('portfolio-theme') }));
    check('theme: light default', before.theme === 'light' && before.label === 'Switch to dark theme' && before.meta === '#ffffff', before);
    await toggle.click();
    await page.waitForTimeout(300);
    const after = await page.evaluate(() => {
      const cs = getComputedStyle(document.body);
      return { theme: document.documentElement.dataset.theme, label: document.querySelector('.theme-toggle').getAttribute('aria-label'), meta: document.querySelector('meta[name=theme-color]').content, store: localStorage.getItem('portfolio-theme'), bg: cs.backgroundColor, color: cs.color, anim: document.documentElement.classList.contains('theme-anim') };
    });
    check('theme: dark applied + stored', after.theme === 'dark' && after.store === 'dark' && after.label === 'Switch to light theme' && after.meta === '#111111', after);
    check('theme: dark tokens applied', after.bg === 'rgb(17, 17, 17)' && after.color === 'rgb(245, 245, 245)', after);
    await page.screenshot({ path: '/tmp/opencode/test/shot-dark-1280-top.png' });
    await revealAll(page);
    await page.screenshot({ path: '/tmp/opencode/test/shot-dark-1280-full.png', fullPage: true });
    await page.reload({ waitUntil: 'networkidle' });
    const reloaded = await page.evaluate(() => ({ theme: document.documentElement.dataset.theme, label: document.querySelector('.theme-toggle').getAttribute('aria-label') }));
    check('theme: persists across reload', reloaded.theme === 'dark' && reloaded.label === 'Switch to light theme', reloaded);
    await toggle.click();
    await page.waitForTimeout(100);
    check('theme: toggles back to light', await page.evaluate(() => document.documentElement.dataset.theme === 'light' && localStorage.getItem('portfolio-theme') === 'light'));
    check('theme: no errors', errors.length === 0, errors);
    await context.close();
  }
  {
    const { context, page } = await open(browser, { viewport: { width: 1280, height: 800 } });
    await page.addInitScript(() => { try { localStorage.setItem('portfolio-theme', 'dark'); } catch (e) {} });
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    const early = await page.evaluate(() => ({ theme: document.documentElement.dataset.theme, bg: getComputedStyle(document.body).backgroundColor }));
    check('theme: stored dark applied before first paint-ish', early.theme === 'dark' && early.bg === 'rgb(17, 17, 17)', early);
    await context.close();
  }

  /* ---------------- 4. Mobile menu ---------------- */
  {
    const { context, page, errors } = await open(browser, { viewport: { width: 375, height: 812 } });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    const btn = page.locator('.menu-btn');
    const menu = page.locator('#mobile-menu');
    check('menu: hidden initially', !(await menu.isVisible()) && (await btn.getAttribute('aria-expanded')) === 'false');
    await btn.click();
    await page.waitForTimeout(450);
    check('menu: opens + aria-expanded', (await menu.isVisible()) && (await btn.getAttribute('aria-expanded')) === 'true' && (await btn.getAttribute('aria-label')) === 'Close menu');
    const menuMetrics = await page.evaluate(() => {
      const panel = document.querySelector('#mobile-menu'); const r = panel.getBoundingClientRect();
      const links = Array.from(panel.querySelectorAll('.mobile-link')).map(a => Math.round(a.getBoundingClientRect().height));
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height), links, innerH: window.innerHeight, ctaH: Math.round(panel.querySelector('.mobile-cta').getBoundingClientRect().height) };
    });
    check('menu: drops below header, links >= 44px, fits viewport', menuMetrics.top === 64 && menuMetrics.links.every(h => h >= 44) && menuMetrics.bottom <= menuMetrics.innerH, menuMetrics);
    await page.screenshot({ path: '/tmp/opencode/test/shot-menu-open-375.png' });
    await page.locator('#mobile-menu a[data-nav="workflow"]').click();
    await settleScroll(page);
    const afterNav = await page.evaluate(() => ({ hash: location.hash, expanded: document.querySelector('.menu-btn').getAttribute('aria-expanded'), visible: getComputedStyle(document.querySelector('#mobile-menu')).display !== 'none', workflowTop: Math.round(document.getElementById('workflow').getBoundingClientRect().top), active: Array.from(document.querySelectorAll('[aria-current="location"]')).map(a => a.getAttribute('data-nav')) }));
    check('menu: link closes menu and scrolls to section', afterNav.hash === '#workflow' && afterNav.expanded === 'false' && !afterNav.visible && Math.abs(afterNav.workflowTop - 64) <= 6 && afterNav.active.includes('workflow'), afterNav);
    // Escape closes + returns focus
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await btn.click(); await page.waitForTimeout(420);
    await page.keyboard.press('Escape');
    const escClosing = await page.evaluate(() => { const m = document.querySelector('#mobile-menu'); const cs = getComputedStyle(m); return { expanded: document.querySelector('.menu-btn').getAttribute('aria-expanded'), focus: document.activeElement.className, closing: m.classList.contains('is-closing'), visible: cs.display !== 'none', pointer: cs.pointerEvents }; });
    check('menu: Escape starts slide-up close, disables interaction, returns focus', escClosing.expanded === 'false' && escClosing.closing && escClosing.visible && escClosing.pointer === 'none' && escClosing.focus.includes('menu-btn'), escClosing);
    await page.waitForTimeout(340);
    const esc = await page.evaluate(() => ({ expanded: document.querySelector('.menu-btn').getAttribute('aria-expanded'), focus: document.activeElement.className, visible: getComputedStyle(document.querySelector('#mobile-menu')).display !== 'none', closing: document.querySelector('#mobile-menu').classList.contains('is-closing') }));
    check('menu: Escape settles closed and returns focus', esc.expanded === 'false' && !esc.closing && !esc.visible && esc.focus.includes('menu-btn'), esc);
    // outside click closes
    await btn.click(); await page.waitForTimeout(420);
    await page.mouse.click(12, 700);
    await page.waitForTimeout(50);
    const outsideClosing = await page.evaluate(() => ({ expanded: document.querySelector('.menu-btn').getAttribute('aria-expanded'), closing: document.querySelector('#mobile-menu').classList.contains('is-closing'), visible: getComputedStyle(document.querySelector('#mobile-menu')).display !== 'none' }));
    check('menu: outside click starts slide-up close', outsideClosing.expanded === 'false' && outsideClosing.closing && outsideClosing.visible, outsideClosing);
    await page.waitForTimeout(320);
    check('menu: outside click closes', (await btn.getAttribute('aria-expanded')) === 'false' && !(await menu.isVisible()));
    // no-scroll-lock: body scroll still moves while open
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await btn.click(); await page.waitForTimeout(420);
    await page.mouse.wheel(0, 300); await page.waitForTimeout(200);
    check('menu: page can still scroll while open', await page.evaluate(() => window.scrollY > 0));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(340);
    check('menu: no errors', errors.length === 0, errors);
    await context.close();
  }

  /* ---------------- 5. Scrollspy ---------------- */
  {
    const { context, page, errors } = await open(browser, { viewport: { width: 1280, height: 800 } });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const active = async () => page.evaluate(() => Array.from(document.querySelectorAll('[aria-current="location"]')).map(a => a.getAttribute('data-nav')));
    check('scrollspy: none active at top', (await active()).length === 0, await active());
    for (const id of ['work', 'workflow', 'about', 'video', 'experience', 'skills', 'writing', 'contact']) {
      await page.evaluate(id => { const el = document.getElementById(id); window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 64, behavior: 'instant' }); }, id);
      await page.waitForTimeout(350);
      const a = await active();
      check('scrollspy: ' + id + ' active', a.includes(id), a);
    }
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(350);
    check('scrollspy: clears at top', (await active()).length === 0, await active());
    // Click a nav link and verify the site-managed smooth scroll settles.
    const scrollTarget = await page.evaluate(() => {
      const target = document.getElementById('skills');
      return target.getBoundingClientRect().top + window.scrollY - 64;
    });
    const scrollStart = await page.evaluate(() => window.scrollY);
    await page.locator('.nav-desktop [data-nav="skills"]').click();
    await page.waitForTimeout(120);
    const scrollMid = await page.evaluate(() => window.scrollY);
    check('scroll: in-page navigation animates smoothly instead of jumping', scrollMid > scrollStart && scrollMid < scrollTarget, { scrollStart, scrollMid, scrollTarget });
    await settleScroll(page);
    const clicked = await page.evaluate(() => ({ hash: location.hash, top: Math.round(document.getElementById('skills').getBoundingClientRect().top), active: Array.from(document.querySelectorAll('[aria-current="location"]')).map(a => a.getAttribute('data-nav')) }));
    check('scrollspy: nav click lands below header + marks active', clicked.hash === '#skills' && Math.abs(clicked.top - 64) <= 6 && clicked.active.includes('skills'), clicked);
    check('scrollspy: no errors', errors.length === 0, errors);
    await context.close();
  }

  /* ---------------- 6. Floating scroll-progress control ---------------- */
  {
    const { context, page, errors } = await open(browser, { viewport: { width: 375, height: 812 } });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForTimeout(350);
    const link = page.locator('.back-to-top');
    const initial = await page.evaluate(() => ({
      href: document.querySelector('.back-to-top').getAttribute('href'),
      label: document.querySelector('.back-to-top').getAttribute('aria-label'),
      hidden: getComputedStyle(document.querySelector('.back-to-top')).visibility === 'hidden',
      offset: Number(document.querySelector('.back-to-top-progress').style.strokeDashoffset)
    }));
    check('back-to-top: accessible link starts hidden at page top with empty ring', initial.href === '#top' && initial.label === 'Back to top' && initial.hidden && initial.offset > 125, initial);
    await page.evaluate(() => window.scrollTo({ top: 700, behavior: 'instant' }));
    await page.waitForFunction(() => document.querySelector('.back-to-top').classList.contains('is-visible'));
    const progress = await page.evaluate(() => ({
      visible: getComputedStyle(document.querySelector('.back-to-top')).visibility === 'visible',
      offset: Number(document.querySelector('.back-to-top-progress').style.strokeDashoffset),
      scrollY: window.scrollY
    }));
    check('back-to-top: appears after scrolling and ring tracks progress', progress.visible && progress.scrollY > 320 && progress.offset >= 0 && progress.offset < initial.offset, progress);
    await link.click();
    await settleScroll(page);
    const returned = await page.evaluate(() => ({ hash: location.hash, y: window.scrollY, visible: document.querySelector('.back-to-top').classList.contains('is-visible') }));
    check('back-to-top: link returns to the page top', returned.hash === '#top' && returned.y <= 1 && !returned.visible, returned);
    check('back-to-top: no errors', errors.length === 0, errors);
    await context.close();
  }

  await browser.close();
  const failed = results.filter(r => !r.ok);
  console.log(`\nCORE QA: ${results.length - failed.length}/${results.length} passed`);
  if (failed.length) { console.log('FAILED:'); failed.forEach(f => console.log('-', f.name, JSON.stringify(f.detail))); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
