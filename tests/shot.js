const { chromium } = require('playwright-core');
const path = require('path');

(async () => {
  const [, , name = 'desktop', width = '1280', height = '900', url = 'http://127.0.0.1:4173/', theme = 'light'] = process.argv;
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome-stable',
    headless: true,
    args: ['--no-sandbox', '--font-render-hinting=none']
  });
  const context = await browser.newContext({ viewport: { width: +width, height: +height }, deviceScaleFactor: 1, colorScheme: theme });
  const page = await context.newPage();
  const errors = [];
  page.on('console', msg => { if (msg.type() === 'error' || msg.type() === 'warning') errors.push('[' + msg.type() + '] ' + msg.text()); });
  page.on('pageerror', err => errors.push('[pageerror] ' + err.message));
  page.on('requestfailed', req => errors.push('[requestfailed] ' + req.url() + ' ' + (req.failure() && req.failure().errorText)));
  page.on('response', res => { if (res.status() >= 400) errors.push('[http ' + res.status() + '] ' + res.url()); });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  const out = path.join('/tmp/opencode/test', name + '.png');
  await page.screenshot({ path: out, fullPage: true });
  const metrics = await page.evaluate(() => ({
    title: document.title,
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    bodyHeight: document.body.scrollHeight,
    activeNav: Array.from(document.querySelectorAll('[aria-current="location"]')).map(e => e.getAttribute('data-nav')),
    placeholders: document.querySelectorAll('.placeholder').length,
    reveals: document.querySelectorAll('[data-reveal]').length,
    revealed: document.querySelectorAll('[data-reveal].is-revealed').length,
    theme: document.documentElement.dataset.theme
  }));
  console.log(JSON.stringify({ name, metrics, errors }, null, 2));
  await browser.close();
})().catch(err => { console.error(err); process.exit(1); });
