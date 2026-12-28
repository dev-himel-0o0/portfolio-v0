const { chromium } = require('playwright-core');
const BASE = 'http://127.0.0.1:4173/';
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable', headless: true, args: ['--no-sandbox', '--font-render-hinting=none'] });
  async function grab(name, w, h, theme, hash, scrollSel, extra) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(BASE + (hash || ''), { waitUntil: 'networkidle' });
    if (scrollSel && scrollSel.includes('.loop-panel')) {
      await page.locator('#workflow-details').evaluate(details => { details.open = true; });
    }
    await page.waitForTimeout(350);
    if (scrollSel === 'bottom') await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    else if (scrollSel) { await page.locator(scrollSel).first().scrollIntoViewIfNeeded(); await page.waitForTimeout(250); }
    if (extra) await extra(page);
    await page.waitForTimeout(1400);
    await page.screenshot({ path: `/tmp/opencode/test/v-${name}.png` });
    await ctx.close();
  }
  await grab('320-top', 320, 568, 'light', '', null);
  await grab('320-work', 320, 568, 'light', '', '#work .sec-head');
  await grab('320-workflow', 320, 568, 'light', '', '#workflow .loop-panel');
  await grab('320-workflow-gate7', 320, 568, 'light', '', '#workflow .loop-panel', async p => { await p.locator('#loop-tab-maintain').click(); await p.waitForTimeout(350); });
  await grab('320-video', 320, 568, 'light', '', '#video .video-grid');
  await grab('320-contact', 320, 568, 'light', '', '#contact .contact-email');
  await grab('768-top', 768, 1024, 'light', '', null);
  await grab('768-work', 768, 1024, 'light', '', '#work .sec-head');
  await grab('375-workflow', 375, 812, 'light', '', '#workflow .loop-panel');
  await grab('768-workflow', 768, 1024, 'light', '', '#workflow .loop-panel');
  await grab('1024-top', 1024, 768, 'light', '', null);
  await grab('1024-work', 1024, 768, 'light', '', '#work .sec-head');
  await grab('1440-top', 1440, 900, 'light', '', null);
  await grab('1440-work', 1440, 900, 'light', '', '#work .sec-head');
  await grab('1440-skills', 1440, 900, 'light', '', '#skills .sec-head');
  await grab('375-skills', 375, 812, 'light', '', '#skills .sec-head');
  await grab('dark-1280-skills', 1280, 800, 'dark', '', '#skills .sec-head');
  await grab('landscape-top', 667, 375, 'light', '', null);
  await grab('landscape-menu', 667, 375, 'light', '', null, async p => { await p.locator('.menu-btn').click(); await p.waitForTimeout(250); });
  await grab('light-1280-load-fold', 1280, 800, 'light', '', null);
  await grab('dark-1280-load-fold', 1280, 800, 'dark', '', null);
  await grab('dark-1280-workflow', 1280, 800, 'dark', '', '#workflow .loop-panel');
  await grab('dark-375-top', 375, 812, 'dark', '', null);
  await grab('writing-1280', 1280, 800, 'light', '', '#writing');
  await grab('writing-375', 375, 812, 'light', '', '#writing');
  await grab('essay-375-top', 375, 812, 'light', '#/writing/what-70000-installs-taught-me', null);
  await grab('essay-375-code', 375, 812, 'light', '#/writing/what-70000-installs-taught-me', '.code-block');
  await grab('detail-375-top', 375, 812, 'light', '#/work/dev-xcg', null);
  await browser.close();
})();
