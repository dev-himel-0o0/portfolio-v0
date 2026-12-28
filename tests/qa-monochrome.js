const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const BASE = 'http://127.0.0.1:4173/';
const EXE = '/usr/bin/google-chrome-stable';
const ROOT = process.env.PORTFOLIO_ROOT || path.resolve(__dirname, '..');
const RAW = fs.readFileSync(ROOT + '/index.html', 'utf8');
const results = [];
function check(name, cond, detail) {
  results.push({ name, ok: !!cond, detail: cond ? undefined : detail });
  if (!cond) console.log('FAIL:', name, detail === undefined ? '' : JSON.stringify(detail).slice(0, 1500));
}
function parseRgb(str) {
  const m = String(str).match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const p = m[1].split(/[,\s\/]+/).filter(Boolean).map(Number);
  return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
}
function isGray(str) {
  if (str === undefined || str === null || str === '' || str === 'none' || str === 'transparent') return true;
  const c = parseRgb(str);
  if (!c) return false;
  if (c.a === 0) return true;
  return c.r === c.g && c.g === c.b;
}
function hexIsGray(h) {
  let n = h.replace('#', '');
  if (n.length === 3) n = n.split('').map(x => x + x).join('');
  if (n.length === 8) n = n.slice(0, 6);
  if (n.length !== 6) return false;
  return n.slice(0, 2).toLowerCase() === n.slice(2, 4).toLowerCase() && n.slice(2, 4).toLowerCase() === n.slice(4, 6).toLowerCase();
}

(async () => {
  /* ---------- 1. Static CSS / markup colour audit ---------- */
  const cssText = fs.readdirSync(ROOT + '/css').filter(f => f.endsWith('.css')).sort().map(f => fs.readFileSync(`${ROOT}/css/${f}`, 'utf8')).join('\n');
  const jsText = fs.readdirSync(ROOT + '/js').filter(f => f.endsWith('.js')).sort().map(f => fs.readFileSync(`${ROOT}/js/${f}`, 'utf8')).join('\n');
  const style = cssText;
  const hexes = Array.from(new Set(style.match(/#[0-9a-fA-F]{3,8}\b/g) || []));
  check('static: every hex colour in CSS is neutral gray (R=G=B)', hexes.length > 0 && hexes.every(hexIsGray), hexes.filter(h => !hexIsGray(h)));
  const rgbTokens = Array.from(style.matchAll(/rgba?\([^)]*\)/g)).map(m => m[0]);
  check('static: every rgb/rgba colour in CSS is neutral gray', rgbTokens.every(isGray), rgbTokens.filter(s => !isGray(s)));
  const inlineStyles = Array.from(RAW.matchAll(/\sstyle="([^"]*)"/g)).map(m => m[1]);
  const badInline = inlineStyles.filter(s => (s.match(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g) || []).some(t => t.startsWith('#') ? !hexIsGray(t) : !isGray(t)));
  check('static: no colored inline style attributes', badInline.length === 0, badInline);
  const hexAfter = Array.from(new Set(jsText.match(/#[0-9a-fA-F]{6}\b/g) || []));
  check('static: no colored hex in JS data/templates', hexAfter.every(hexIsGray), hexAfter.filter(h => !hexIsGray(h)));
  const allText = RAW + '\n' + cssText + '\n' + jsText;
  check('static: no legacy warm/accent colour tokens remain', !/#(b4482a|913820|e07a57|ee9478|f3e6df|2a1d18|faf9f6|f3f0e9|181817|6b6a64|a5a299|131312|1a1a18|1d1d1b|f1efe8)\b/i.test(allText), (allText.match(/#(b4482a|913820|e07a57|ee9478|f3e6df|2a1d18|faf9f6|f3f0e9|181817|6b6a64|a5a299|131312|1a1a18|1d1d1b|f1efe8)\b/gi) || []).slice(0, 5));
  const fav = fs.readFileSync(ROOT + '/assets/favicon.svg', 'utf8');
  check('static: favicon SVG uses only neutral gray colours', (fav.match(/#[0-9a-fA-F]{3,8}\b/g) || []).every(hexIsGray), fav.match(/#[0-9a-fA-F]{3,8}\b/g));

  const browser = await chromium.launch({ executablePath: EXE, headless: true, args: ['--no-sandbox', '--font-render-hinting=none'] });

  /* ---------- 2. Runtime computed-style monochrome scan across views ---------- */
  async function open(opts = {}) {
    const context = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 800 }, colorScheme: opts.colorScheme || 'light' });
    const page = await context.newPage();
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => {
        const details = document.getElementById('workflow-details');
        if (details) details.open = true;
      });
    });
    const errors = [];
    page.on('console', m => { if (m.type() === 'error') errors.push('[console] ' + m.text()); });
    page.on('pageerror', e => errors.push('[pageerror] ' + e.message));
    return { context, page, errors };
  }
  async function scanPage(page) {
    return await page.evaluate(() => {
      function parse(str) {
        const m = String(str).match(/rgba?\(([^)]+)\)/);
        if (!m) return null;
        const p = m[1].split(/[,\s\/]+/).filter(Boolean).map(Number);
        return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
      }
      function isGray(str) {
        if (!str || str === 'none' || str === 'transparent') return true;
        const c = parse(str);
        if (!c) return true;
        if (c.a === 0) return true;
        return c.r === c.g && c.g === c.b;
      }
      const props = ['color', 'backgroundColor', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor', 'outlineColor', 'textDecorationColor', 'fill', 'stroke', 'caretColor', 'columnRuleColor'];
      const bad = []; let checked = 0;
      for (const el of document.querySelectorAll('*')) {
        if (el.getClientRects().length === 0) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.display === 'none') continue;
        checked++;
        for (const prop of props) {
          const v = cs[prop];
          if (v && v !== 'none' && !isGray(v)) {
            bad.push({ tag: el.tagName, cls: String(el.getAttribute('class') || '').slice(0, 36), prop, v });
            if (bad.length > 30) return { bad, checked };
          }
        }
        if (cs.boxShadow && cs.boxShadow !== 'none') {
          for (const m of cs.boxShadow.matchAll(/rgba?\([^)]+\)/g)) if (!isGray(m[0])) bad.push({ tag: el.tagName, cls: String(el.getAttribute('class') || '').slice(0, 36), prop: 'boxShadow', v: m[0] });
        }
        if (cs.backgroundImage && cs.backgroundImage.includes('rgb')) {
          for (const m of cs.backgroundImage.matchAll(/rgba?\([^)]+\)/g)) if (!isGray(m[0])) bad.push({ tag: el.tagName, cls: String(el.getAttribute('class') || '').slice(0, 36), prop: 'backgroundImage', v: m[0] });
        }
        if (cs.textShadow && cs.textShadow !== 'none') {
          for (const m of cs.textShadow.matchAll(/rgba?\([^)]+\)/g)) if (!isGray(m[0])) bad.push({ tag: el.tagName, cls: String(el.getAttribute('class') || '').slice(0, 36), prop: 'textShadow', v: m[0] });
        }
      }
      return { bad, checked };
    });
  }
  const scanViews = [
    ['home light', '', 'light', null],
    ['home dark', '', 'dark', null],
    ['project detail light', '#/work/opencode-efficient-agent', 'light', null],
    ['project detail dark', '#/work/dev-xcg', 'dark', null],
    ['essay light', '#/writing/no-silent-paid-fallback', 'light', null],
    ['essay dark', '#/writing/what-70000-installs-taught-me', 'dark', null],
    ['404 light', '#/nope', 'light', null],
    ['workflow generate light', '', 'light', async page => { await page.locator('#loop-tab-generate').click(); await page.waitForTimeout(80); }],
    ['workflow maintain dark', '', 'dark', async page => { await page.locator('#loop-tab-maintain').click(); await page.waitForTimeout(80); }],
    ['mobile menu light', '', 'light', async page => { await page.locator('.menu-btn').click(); await page.locator('#mobile-menu').waitFor({ state: 'visible' }); }],
    ['contact copied light', '', 'light', async page => { await page.locator('.copy-btn').click(); await page.waitForTimeout(80); }]
  ];
  for (const [label, hash, scheme, extra] of scanViews) {
    const { context, page, errors } = await open({ colorScheme: scheme, viewport: label.startsWith('mobile') ? { width: 375, height: 812 } : { width: 1280, height: 800 } });
    await page.goto(BASE + hash, { waitUntil: 'networkidle' });
    if (extra) await extra(page);
    const scan = await scanPage(page);
    check(`runtime monochrome (${label}): ${scan.checked} rendered elements, all computed colours neutral gray`, scan.bad.length === 0, scan.bad.slice(0, 8));
    check(`runtime monochrome (${label}): no console errors`, errors.length === 0, errors);
    await context.close();
  }

  /* ---------- 3. Theme tokens + meta theme-color ---------- */
  {
    const { context, page, errors } = await open();
    await page.goto(BASE, { waitUntil: 'networkidle' });
    const light = await page.evaluate(() => {
      const cs = getComputedStyle(document.documentElement);
      const pick = () => { const o = {}; ['--bg', '--surface', '--card', '--ink', '--muted', '--line', '--line-strong', '--accent', '--accent-soft', '--header-bg', '--dot', '--shadow-menu'].forEach(k => o[k] = cs.getPropertyValue(k).trim()); return o; };
      return { theme: document.documentElement.dataset.theme, meta: document.querySelector('meta[name=theme-color]').content, tokens: pick() };
    });
    const expectedLight = { '--bg': '#ffffff', '--surface': '#f0f0f0', '--card': '#ffffff', '--ink': '#000000', '--muted': '#5f5f5f', '--line': '#e0e0e0', '--line-strong': '#c4c4c4', '--accent': '#111111', '--accent-soft': '#e8e8e8', '--header-bg': 'rgba(250, 250, 250, 0.88)', '--dot': 'rgba(0, 0, 0, 0.08)', '--shadow-menu': '0 18px 36px -24px rgba(0, 0, 0, 0.35)' };
    check('tokens light: neutral monochrome palette, pure black ink', light.theme === 'light' && light.meta === '#ffffff' && Object.entries(expectedLight).every(([k, v]) => light.tokens[k] === v), light);
    await page.locator('.theme-toggle').click();
    await page.waitForTimeout(250);
    const dark = await page.evaluate(() => {
      const cs = getComputedStyle(document.documentElement);
      const pick = () => { const o = {}; ['--bg', '--surface', '--card', '--ink', '--muted', '--line', '--line-strong', '--accent', '--accent-soft', '--header-bg', '--dot', '--shadow-menu'].forEach(k => o[k] = cs.getPropertyValue(k).trim()); return o; };
      return { theme: document.documentElement.dataset.theme, meta: document.querySelector('meta[name=theme-color]').content, tokens: pick(), bodyBg: getComputedStyle(document.body).backgroundColor, bodyColor: getComputedStyle(document.body).color };
    });
    const expectedDark = { '--bg': '#111111', '--surface': '#191919', '--card': '#1e1e1e', '--ink': '#f5f5f5', '--muted': '#a3a3a3', '--line': '#2b2b2b', '--line-strong': '#464646', '--accent': '#f5f5f5', '--accent-soft': '#2a2a2a', '--header-bg': 'rgba(17, 17, 17, 0.88)', '--dot': 'rgba(255, 255, 255, 0.08)', '--shadow-menu': '0 18px 36px -28px rgba(0, 0, 0, 0.8)' };
    check('tokens dark: neutral monochrome palette, white ink on charcoal black', dark.theme === 'dark' && dark.meta === '#111111' && dark.bodyBg === 'rgb(17, 17, 17)' && dark.bodyColor === 'rgb(245, 245, 245)' && Object.entries(expectedDark).every(([k, v]) => dark.tokens[k] === v), dark);
    check('tokens: no errors', errors.length === 0, errors);
    await context.close();
  }

  /* ---------- 4. Image assets are grayscale (pixel scan via canvas) ---------- */
  {
    const { context, page, errors } = await open();
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const imgScan = await page.evaluate(async () => {
      async function scan(src) {
        const img = new Image(); img.src = src; await img.decode();
        const w = Math.min(img.naturalWidth, 600); const h = Math.round(img.naturalHeight * w / img.naturalWidth);
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0, w, h);
        const d = ctx.getImageData(0, 0, w, h).data; let maxD = 0, nonGray = 0;
        for (let i = 0; i < d.length; i += 4) { const mx = Math.max(d[i], d[i+1], d[i+2]), mn = Math.min(d[i], d[i+1], d[i+2]); const dd = mx - mn; if (dd > maxD) maxD = dd; if (dd > 0) nonGray++; }
        return { src, maxDelta: maxD, nonGray, w: img.naturalWidth, h: img.naturalHeight };
      }
      const out = [];
      for (const s of ['assets/og-cover.png', 'assets/projects/opencode-efficient-agent.webp', 'assets/projects/crowdpass-api.webp', 'assets/projects/remove-console-log.webp', 'assets/projects/dev-xcg.webp', 'assets/portrait.webp']) out.push(await scan(s));
      return out;
    });
    const exact = imgScan.filter(i => !i.src.includes('portrait'));
    check('images: OG cover + all 4 project covers are pixel-exact grayscale', exact.length === 5 && exact.every(i => i.maxDelta === 0 && i.nonGray === 0), imgScan);
    const portrait = imgScan.find(i => i.src.includes('portrait'));
    check('images: portrait is monochrome photography (<=1/255 channel noise)', portrait && portrait.maxDelta <= 1 && portrait.nonGray / (600 * 600) < 0.01, portrait);
    const ogDims = imgScan.find(i => i.src.includes('og-cover'));
    check('images: OG cover is 1200x630', ogDims && ogDims.w === 1200 && ogDims.h === 630, ogDims);
    const loaded = await page.evaluate(() => Array.from(document.querySelectorAll('img')).map(i => ({ src: i.getAttribute('src'), lazy: i.getAttribute('loading') === 'lazy', ok: i.complete && i.naturalWidth > 0 })));
    check('images: every eager image is loaded, lazy images are marked lazy', loaded.filter(i => !i.lazy).every(i => i.ok) && loaded.filter(i => i.lazy).length >= 5, loaded.filter(i => (!i.lazy && !i.ok) || i.lazy).slice(0, 8));
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    let allLoaded = false;
    try { await page.waitForFunction(() => Array.from(document.images).every(i => i.complete && i.naturalWidth > 0), null, { timeout: 10000 }); allLoaded = true; } catch (e) {}
    check('images: every img (incl. lazy) loads after scrolling page', allLoaded, loaded);
    check('images: no errors', errors.length === 0, errors);
    await context.close();
  }

  /* ---------- 5. Hero portrait fills the right column on desktop; leads on top below 720px ---------- */
  const heroWidths = [[320, 568], [360, 740], [375, 812], [414, 896], [480, 800], [600, 900], [719, 900], [720, 900], [768, 1024], [820, 1180], [900, 800], [999, 800], [1024, 768], [1280, 800], [1440, 900]];
  for (const [w, h] of heroWidths) {
    const { context, page, errors } = await open({ viewport: { width: w, height: h } });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    // Measure settled geometry: skip the hero reveal transform in this layout test.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const m = await page.evaluate(() => {
      const grid = document.querySelector('.hero-grid').getBoundingClientRect();
      const copyEl = document.querySelector('.hero-copy');
      const copy = copyEl.getBoundingClientRect();
      const title = document.querySelector('#hero-title').getBoundingClientRect();
      const ph = document.querySelector('.hero-photo');
      const photo = ph.getBoundingClientRect();
      const cs = getComputedStyle(ph);
      return {
        iw: innerWidth, sw: document.documentElement.scrollWidth,
        grid: { x: Math.round(grid.x), w: Math.round(grid.width), right: Math.round(grid.right) },
        copy: { x: Math.round(copy.x), y: Math.round(copy.y), w: Math.round(copy.width), h: Math.round(copy.height), right: Math.round(copy.right), bottom: Math.round(copy.bottom) },
        title: { x: Math.round(title.x), w: Math.round(title.width) },
        copyAlign: getComputedStyle(copyEl).textAlign,
        photo: { x: Math.round(photo.x), y: Math.round(photo.y), w: Math.round(photo.width), h: Math.round(photo.height), right: Math.round(photo.right), bottom: Math.round(photo.bottom) },
        natural: [ph.naturalWidth, ph.naturalHeight], loaded: ph.complete && ph.naturalWidth > 0, fit: cs.objectFit, complete: ph.complete
      };
    });
    const expectedRatio = w < 480 ? 1 : 4 / 3;
    check(`hero ${w}x${h}: no horizontal overflow, photo loaded, covers its frame`, m.sw <= m.iw && m.loaded && m.fit === 'cover', m);
    if (w < 720) {
      check(`hero ${w}x${h}: full-width portrait leads on top at the ${expectedRatio === 1 ? 'square' : '4:3'} ratio, copy follows below`, m.photo.bottom <= m.copy.y + 1 && Math.abs(m.photo.x - m.copy.x) <= 1 && Math.abs(m.photo.w - m.copy.w) <= 1 && m.photo.w >= 200 && Math.abs(m.photo.w / m.photo.h - expectedRatio) < 0.02, m);
    } else {
      check(`hero ${w}x${h}: square portrait fills the right column at full column width; copy is vertically centered and left-aligned beside it`, Math.abs(m.photo.right - m.grid.right) <= 1 && m.photo.x >= m.copy.right && Math.abs(m.photo.w - m.copy.w) <= 1 && Math.abs(m.photo.w - m.photo.h) <= 1 && Math.abs((m.photo.y + m.photo.h / 2) - (m.copy.y + m.copy.h / 2)) <= 1 && Math.abs(m.title.x - m.copy.x) <= 1 && m.copyAlign === 'left', m);
    }
    check(`hero ${w}x${h}: no errors`, errors.length === 0, errors);
    await context.close();
  }

  /* ---------- 6. Screenshots for visual review ---------- */
  const b2 = await chromium.launch({ executablePath: EXE, headless: true, args: ['--no-sandbox', '--font-render-hinting=none'] });
  async function shot(name, w, h, scheme, hash, extra) {
    const ctx = await b2.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    await p.goto(BASE + (hash || ''), { waitUntil: 'networkidle' });
    await p.locator('#workflow-details').evaluate(details => { details.open = true; });
    await p.waitForTimeout(250);
    if (extra) await extra(p);
    await p.waitForTimeout(250);
    await p.screenshot({ path: `/tmp/opencode/test/mono-${name}.png` });
    await ctx.close();
  }
  await shot('1280-top', 1280, 800, 'light', '');
  await shot('1440-top', 1440, 900, 'light', '');
  await shot('768-top', 768, 1024, 'light', '');
  await shot('375-top', 375, 812, 'light', '');
  await shot('320-top', 320, 568, 'light', '');
  await shot('dark-1280-top', 1280, 800, 'dark', '');
  await shot('dark-375-top', 375, 812, 'dark', '');
  await shot('1280-work', 1280, 800, 'light', '', async p => { await p.locator('#work').scrollIntoViewIfNeeded(); });
  await shot('1280-workflow', 1280, 800, 'light', '', async p => { await p.locator('#loop-tab-generate').click(); await p.locator('#workflow .loop-panel').scrollIntoViewIfNeeded(); await p.waitForTimeout(400); });
  await shot('dark-1280-workflow', 1280, 800, 'dark', '', async p => { await p.locator('#loop-tab-maintain').click(); await p.locator('#workflow .loop-panel').scrollIntoViewIfNeeded(); await p.waitForTimeout(400); });
  await shot('detail-1280', 1280, 800, 'light', '#/work/crowdpass-api');
  await shot('essay-375', 375, 812, 'light', '#/writing/what-70000-installs-taught-me');
  await b2.close();

  await browser.close();
  const failed = results.filter(r => !r.ok);
  console.log(`\nMONOCHROME/HERO QA: ${results.length - failed.length}/${results.length} passed`);
  if (failed.length) { console.log('FAILED:'); failed.forEach(f => console.log('-', f.name, JSON.stringify(f.detail))); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
