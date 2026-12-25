/* Renders the Open Graph cover (assets/og-cover.png) and the project cover
   PNGs from their SVG sources, using the same self-hosted font as the site.

   Usage:  node tools/render-assets.js

   - OG cover:      tools/og-cover.svg + tools/og-portrait.png -> assets/og-cover.png (1200x630)
   - Project cards: assets/projects/<name>.svg -> /tmp/opencode/render/<name>.png (1600x1000)

   Convert a rendered project card to the webp the site actually serves:
   magick /tmp/opencode/render/crowdpass-api.png -quality 86 assets/projects/crowdpass-api.webp
*/
const { chromium } = require('playwright-core');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = '/tmp/opencode/render';
const FONT = fs
  .readFileSync(path.join(ROOT, 'assets/fonts/jetbrains-mono-latin-var.woff2'))
  .toString('base64');
const fontCss = `@font-face { font-family: 'JetBrains Mono'; font-style: normal; font-weight: 400 700; src: url(data:font/woff2;base64,${FONT}) format('woff2'); }`;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome-stable',
    headless: true,
    args: ['--no-sandbox', '--font-render-hinting=none'],
  });
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });

  async function render(svg, w, h, out) {
    const html = `<!doctype html><html><head><style>${fontCss}
      html, body { margin: 0; padding: 0; width: ${w}px; height: ${h}px; overflow: hidden; background: #fff; }
      svg { display: block; width: ${w}px; height: ${h}px; }
    </style></head><body>${svg}</body></html>`;
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(200);
    await page.screenshot({ path: out, clip: { x: 0, y: 0, width: w, height: h } });
  }

  for (const name of ['opencode-efficient-agent', 'crowdpass-api', 'remove-console-log', 'dev-xcg']) {
    const svg = fs.readFileSync(path.join(ROOT, 'assets/projects', `${name}.svg`), 'utf8');
    await render(svg, 1600, 1000, path.join(OUT, `render-${name}.png`));
    console.log('rendered cover', name);
  }

  let og = fs.readFileSync(path.join(__dirname, 'og-cover.svg'), 'utf8');
  const portrait = fs.readFileSync(path.join(__dirname, 'og-portrait.png')).toString('base64');
  og = og.replace('href="portrait.png"', `href="data:image/png;base64,${portrait}"`);
  await render(og, 1200, 630, path.join(ROOT, 'assets/og-cover.png'));
  console.log('rendered og -> assets/og-cover.png');

  await browser.close();
})();
