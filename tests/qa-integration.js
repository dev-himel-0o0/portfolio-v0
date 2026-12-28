const { chromium } = require('playwright-core');
const fs = require('fs');
const { execFileSync } = require('child_process');
const path = require('path');
const BASE = 'http://127.0.0.1:4173/';
const EXE = '/usr/bin/google-chrome-stable';
const ROOT = process.env.PORTFOLIO_ROOT || path.resolve(__dirname, '..');
const results = [];
function check(name, cond, detail) {
  results.push({ name, ok: !!cond, detail: cond ? undefined : detail });
  if (!cond) console.log('FAIL:', name, detail === undefined ? '' : JSON.stringify(detail));
}
const RAW = fs.readFileSync(ROOT + '/index.html', 'utf8');
const SITE_DATA = fs.readFileSync(ROOT + '/js/data-site.js', 'utf8');
const VIDEO_RE = /const VIDEO = \{[\s\S]*?\};/;

async function open(browser, opts = {}) {
  const context = await browser.newContext({
    viewport: opts.viewport || { width: 1280, height: 800 },
    colorScheme: opts.colorScheme || 'light', reducedMotion: opts.reducedMotion || 'no-preference',
    javaScriptEnabled: opts.javaScriptEnabled !== false, deviceScaleFactor: 1
  });
  const page = await context.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push('[' + m.type() + '] ' + m.text()); });
  page.on('pageerror', e => errors.push('[pageerror] ' + e.message));
  page.on('requestfailed', r => errors.push('[requestfailed] ' + r.url() + ' ' + (r.failure() && r.failure().errorText)));
  page.on('response', r => { if (r.status() >= 400) errors.push('[http ' + r.status() + '] ' + r.url()); });
  return { context, page, errors };
}
async function videoVariant(browser, replacement, extraRoute) {
  const { context, page, errors } = await open(browser);
  let iframeRequested = null;
  await page.route('**/*', async route => {
    const url = route.request().url();
    if (url === BASE || url === BASE + 'index.html') {
      return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: RAW });
    }
    if (/(^|\/)js\/data-site\.js(\?|$)/.test(url)) {
      const body = replacement === null || replacement === undefined ? SITE_DATA : SITE_DATA.replace(VIDEO_RE, replacement);
      return route.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body });
    }
    if (url.startsWith('https://www.youtube-nocookie.com/')) { iframeRequested = url; return route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>stub</title>' }); }
    if (extraRoute && extraRoute.match.test(url)) return extraRoute.handle(route);
    return route.continue();
  });
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__loaderDone === true, null, { timeout: 4000 });
  await page.waitForTimeout(100);
  return { context, page, errors, iframeRequested: () => iframeRequested };
}

(async () => {
  const browser = await chromium.launch({ executablePath: EXE, headless: true, args: ['--no-sandbox', '--font-render-hinting=none'] });

  /* ================= 1. No-JS ================= */
  for (const [label, vp] of [['desktop', { width: 1280, height: 800 }], ['mobile', { width: 375, height: 812 }]]) {
    const { context, page, errors } = await open(browser, { viewport: vp, javaScriptEnabled: false });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    const nojs = await page.evaluate(() => {
      const vis = sel => { const el = document.querySelector(sel); return !!el && el.getClientRects().length > 0; };
      const reveals = Array.from(document.querySelectorAll('[data-reveal]'));
      return {
        htmlClass: document.documentElement.className,
        sectionsVisible: ['top', 'work', 'workflow', 'about', 'video', 'experience', 'skills', 'writing', 'contact'].every(id => document.getElementById(id).getBoundingClientRect().height > 50),
        revealsHidden: reveals.filter(e => getComputedStyle(e).opacity !== '1' || getComputedStyle(e).transform !== 'none').length,
        fallback: document.querySelector('#loop-stage').textContent.includes('Interactive ledger needs JavaScript'),
        fallbackGates: document.querySelectorAll('#loop-stage .loop-fallback-list li').length,
        fallbackVisible: document.querySelector('.loop-fallback').getClientRects().length > 0,
        railHidden: document.querySelector('.loop-rail').getClientRects().length === 0,
        workflowSteps: document.querySelectorAll('.workflow-step').length,
        detailsClosed: !document.querySelector('#workflow-details').open,
        detailsSummaryVisible: vis('#workflow-details > summary'),
        detailsEmpty: document.querySelector('#detail-view').children.length === 0,
        sw: document.documentElement.scrollWidth, iw: innerWidth,
        heroH1: vis('#hero-title'), imgs: Array.from(document.images).every(i => i.complete && i.naturalWidth > 0)
      };
    });
    check(`no-js ${label}: clear workflow summary; detailed ledger stays optional`, !nojs.htmlClass.includes('js') && nojs.sectionsVisible && nojs.revealsHidden === 0 && nojs.workflowSteps === 4 && nojs.detailsClosed && nojs.detailsSummaryVisible && nojs.fallback && nojs.fallbackGates === 7 && nojs.detailsClosed && nojs.detailsSummaryVisible && nojs.railHidden && nojs.heroH1 && nojs.imgs, nojs);
    check(`no-js ${label}: no overflow, no errors`, nojs.sw <= nojs.iw && errors.length === 0, { nojs, errors });
    await context.close();
  }

  /* ================= 2. Video branches ================= */
  {
    const { context, page, errors, iframeRequested } = await videoVariant(browser, null);
    const before = await page.evaluate(() => {
      const poster = document.querySelector('#video-poster');
      return {
        poster: !!poster,
        posterText: poster ? poster.textContent.replace(/\s+/g, ' ').trim() : '',
        inLink: document.querySelector('.vp-inner').closest('button, a') !== null,
        pill: !!document.querySelector('#vp-pill'),
        note: !!document.querySelector('#video-note'),
        playBtn: !!document.querySelector('.video-play-btn'),
        btnLabel: document.querySelector('.video-play-btn') && document.querySelector('.video-play-btn').getAttribute('aria-label'),
        watch: (() => { const a = document.querySelector('#video-watch'); return a ? { hidden: a.hidden, href: a.getAttribute('href'), target: a.target, rel: a.getAttribute('rel'), visible: a.getClientRects().length > 0 } : null; })(),
        video: !!document.querySelector('#video-media video'),
        iframe: !!document.querySelector('#video-media iframe')
      };
    });
    const beforeRequest = iframeRequested();
    check('video configured: click-to-load YouTube poster, no Coming soon, no iframe before click', before.poster && !before.inLink && !before.pill && !before.note && !before.video && !before.iframe && before.playBtn && before.btnLabel === 'Play video resume' && /Video resume/.test(before.posterText) && !/Coming soon/.test(before.posterText) && beforeRequest === null && before.watch && !before.watch.hidden && before.watch.visible && before.watch.href === 'https://www.youtube.com/watch?v=_Y8b5sBj6Zc' && before.watch.target === '_blank' && /noopener/.test(before.watch.rel || ''), { before, beforeRequest });
    await page.locator('.video-play-btn').click();
    await page.waitForTimeout(400);
    const after = await page.evaluate(() => {
      const f = document.querySelector('#video-media iframe');
      return { iframe: !!f, src: f && f.getAttribute('src'), title: f && f.title, allow: f && f.getAttribute('allow'), referrerpolicy: f && f.getAttribute('referrerpolicy'), fullscreen: f && f.hasAttribute('allowfullscreen'), focused: document.activeElement === f, poster: !!document.querySelector('#video-poster') };
    });
    const wantSrc = 'https://www.youtube-nocookie.com/embed/_Y8b5sBj6Zc?autoplay=1&rel=0';
    check('video configured: click swaps to privacy-enhanced YouTube iframe with explicit referrer policy', after.iframe && after.src === wantSrc && after.title === 'Video resume — Shahadat Himel' && /autoplay/.test(after.allow) && after.referrerpolicy === 'strict-origin-when-cross-origin' && after.fullscreen && after.focused && !after.poster, after);
    check('video configured: iframe requested only after click', !!iframeRequested() && iframeRequested() === wantSrc, iframeRequested());
    check('video configured: no console/page errors', errors.length === 0, errors);
    await context.close();
  }
  {
    const { context, page, errors } = await videoVariant(browser, 'const VIDEO = { type: "", url: "", title: "Video resume — Shahadat Himel" };');
    const v = await page.evaluate(() => ({ poster: !!document.querySelector('#video-poster'), inLink: document.querySelector('.vp-inner').closest('button, a') !== null, pill: !!document.querySelector('#vp-pill'), note: !!document.querySelector('#video-note'), playBtn: !!document.querySelector('.video-play-btn'), watchHidden: document.querySelector('#video-watch') && document.querySelector('#video-watch').hidden, video: !!document.querySelector('#video-media video'), iframe: !!document.querySelector('#video-media iframe'), staticIcon: !!document.querySelector('#video-poster > .vp-play'), cursor: getComputedStyle(document.querySelector('#video-poster')).cursor }));
    check('video empty config: static poster, no play button or iframe', v.poster && !v.inLink && !v.pill && !v.note && !v.playBtn && !v.video && !v.iframe && v.watchHidden && v.staticIcon && v.cursor !== 'pointer', v);
    check('video empty config: no console errors', errors.length === 0, errors);
    await context.close();
  }
  {
    const { context, page, errors, iframeRequested } = await videoVariant(browser, 'const VIDEO = { type: "youtube", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s", title: "Video resume — Shahadat Himel" };');
    const before = await page.evaluate(() => ({ iframe: !!document.querySelector('#video-media iframe'), btn: !!document.querySelector('.video-play-btn'), btnLabel: document.querySelector('.video-play-btn') && document.querySelector('.video-play-btn').getAttribute('aria-label'), pill: !!document.querySelector('#vp-pill'), note: !!document.querySelector('#video-note'), watchHref: document.querySelector('#video-watch') && document.querySelector('#video-watch').getAttribute('href') }));
    check('video youtube: click-to-load button, no iframe before click', !before.iframe && before.btn && before.btnLabel === 'Play video resume' && !before.pill && !before.note && before.watchHref === 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' && !iframeRequested(), before);
    await page.locator('.video-play-btn').click();
    await page.waitForTimeout(400);
    const after = await page.evaluate(() => { const f = document.querySelector('#video-media iframe'); return { iframe: !!f, src: f && f.src, title: f && f.title, allow: f && f.getAttribute('allow'), referrerpolicy: f && f.getAttribute('referrerpolicy'), fullscreen: f && f.hasAttribute('allowfullscreen'), focused: document.activeElement === f, poster: !!document.querySelector('#video-poster') }; });
    check('video youtube: click swaps to nocookie privacy iframe', after.iframe && after.src === 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0' && after.title === 'Video resume — Shahadat Himel' && /autoplay/.test(after.allow) && after.referrerpolicy === 'strict-origin-when-cross-origin' && after.fullscreen && after.focused && !after.poster, after);
    check('video youtube: iframe requested only after click', !!iframeRequested(), iframeRequested());
    check('video youtube: no console/page errors', errors.length === 0, errors);
    await context.close();
  }
  {
    // youtu.be short link parsing
    const { context, page, errors } = await videoVariant(browser, 'const VIDEO = { type: "youtube", url: "https://youtu.be/abc123XYZ_-", title: "Video resume — Shahadat Himel" };');
    await page.locator('.video-play-btn').click();
    await page.waitForTimeout(250);
    const src = await page.evaluate(() => { const f = document.querySelector('#video-media iframe'); return f && f.getAttribute('src'); });
    check('video youtube: short youtu.be link parsed', src === 'https://www.youtube-nocookie.com/embed/abc123XYZ_-?autoplay=1&rel=0', src);
    check('video youtube short: no console errors', errors.length === 0, errors);
    await context.close();
  }
  {
    let mp4Hits = 0;
    const { context, page, errors } = await videoVariant(browser, 'const VIDEO = { type: "mp4", url: "assets/video-resume.mp4", title: "Video resume — Shahadat Himel" };', { match: /assets\/video-resume\.mp4$/, handle: route => { mp4Hits++; return route.fulfill({ status: 200, contentType: 'video/mp4', body: Buffer.alloc(0) }); } });
    const mp4 = await page.evaluate(() => { const v = document.querySelector('#video-media video'); const s = v && v.querySelector('source'); return { exists: !!v, controls: v && v.hasAttribute('controls'), playsinline: v && v.hasAttribute('playsinline'), poster: v && v.getAttribute('poster'), aria: v && v.getAttribute('aria-label'), src: s && s.getAttribute('src'), type: s && s.getAttribute('type'), fallback: v && v.textContent, posterDiv: !!document.querySelector('#video-poster') }; });
    check('video mp4: native player rendered from config', mp4.exists && mp4.controls && mp4.playsinline && mp4.poster === 'assets/portrait.webp' && mp4.aria === 'Video resume — Shahadat Himel' && mp4.src === 'assets/video-resume.mp4' && mp4.type === 'video/mp4' && /Download the video/.test(mp4.fallback) && !mp4.posterDiv, mp4);
    check('video mp4: source requested', mp4Hits >= 1, mp4Hits);
    check('video mp4: no console errors', errors.length === 0, errors);
    await context.close();
  }

  /* ================= 2b. Video poster responsiveness ================= */
  {
    const { context, page, errors } = await open(browser);
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__loaderDone === true, null, { timeout: 4000 });
    await page.locator('#video').scrollIntoViewIfNeeded();
    const rows = [];
    for (const [width, height] of [[320, 568], [375, 812], [414, 896], [480, 800], [667, 375], [768, 1024], [900, 800], [1024, 768], [1440, 900], [1920, 1080]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(80);
      rows.push(await page.evaluate(() => {
        const q = s => document.querySelector(s);
        const R = el => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; };
        const mediaEl = q('.video-media');
        const media = R(mediaEl), poster = R(q('.video-poster')), photo = R(q('.vp-photo')), play = R(q('.video-play-btn .vp-play')), copy = R(q('.vp-copy'));
        const copyKids = Array.from(q('.vp-copy').children).map(R);
        const textLeft = Math.min(...copyKids.map(k => k.l));
        const textRight = Math.max(...copyKids.map(k => k.r));
        const outerLeft = textLeft - poster.l;
        const middle = photo.l - textRight;
        const outerRight = poster.r - photo.r;
        const within = (inner, outer) => inner.l >= outer.l - 0.5 && inner.r <= outer.r + 0.5 && inner.t >= outer.t - 0.5 && inner.b <= outer.b + 0.5;
        const overlap = (a, b) => !(a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t);
        return {
          width: innerWidth,
          gaps: [Math.round(outerLeft), Math.round(middle), Math.round(outerRight)],
          photo: Math.round(photo.w),
          overflow: document.documentElement.scrollWidth > innerWidth || mediaEl.scrollWidth > mediaEl.clientWidth + 1 || mediaEl.scrollHeight > mediaEl.clientHeight + 1 || copy.scrollWidth > copy.w + 1 || copy.scrollHeight > copy.h + 1,
          contained: within(photo, poster) && within(play, poster) && within(copy, poster) && copyKids.every(k => within(k, poster)),
          overlap: overlap(photo, play) || copyKids.some(k => overlap(k, play)),
          sizesOk: photo.w >= 88 && photo.w <= 202 && photo.h <= poster.h * 0.7 && play.w >= 43 && play.w <= 57,
          balanceOk: middle <= Math.max(outerLeft, outerRight) + 8 && middle >= 8 && outerLeft >= 10 && outerRight >= 10,
        };
      }));
    }
    check('video responsive: poster copy and portrait stay balanced and contained across viewports', rows.every(r => !r.overflow && r.contained && !r.overlap && r.sizesOk && r.balanceOk), rows);
    check('video responsive: no console errors', errors.length === 0, errors);
    await context.close();
  }

  /* ================= 3. Submission content audit ================= */
  {
    const { context, page, errors } = await open(browser);
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__loaderDone === true, null, { timeout: 3000 });
    const content = await page.evaluate(() => {
      const norm = s => (s || '').replace(/\s+/g, ' ').trim();
      const text = document.body.innerText;
      const about = document.querySelector('#about .about-prose');
      const aboutWrap = about.closest('.wrap');
      const aboutCS = getComputedStyle(about);
      const aboutText = about.querySelector('p');
      const aboutStrongCount = about.querySelectorAll('strong').length;
      const footerCS = getComputedStyle(document.querySelector('.site-footer'));
      const exp = Array.from(document.querySelectorAll('#experience .xp-item')).map(el => ({
        role: norm(el.querySelector('.xp-role') && el.querySelector('.xp-role').textContent),
        org: norm(el.querySelector('.xp-org') && el.querySelector('.xp-org').textContent),
        period: norm(el.querySelector('.xp-period') && el.querySelector('.xp-period').textContent),
        points: Array.from(el.querySelectorAll('.xp-points li')).map(li => norm(li.textContent))
      }));
      const contact = {};
      document.querySelectorAll('#contact .contact-item').forEach(item => {
        const label = norm(item.querySelector('.contact-label') && item.querySelector('.contact-label').textContent);
        const link = item.querySelector('.contact-value a');
        contact[label] = { text: norm(item.querySelector('.contact-value') && item.querySelector('.contact-value').textContent), href: link ? link.getAttribute('href') : null, target: link ? link.target : null, rel: link ? link.getAttribute('rel') : null };
      });
      return {
        placeholders: document.querySelectorAll('.placeholder').length,
        inert: document.querySelectorAll('.is-placeholder').length,
        placeholderTitles: document.querySelectorAll('[title*="Placeholder"]').length,
        oldPrompts: /\[(Add |Hobby|Start|Degree|Completed|how you got|One line|LinkedIn URL)|Coming soon|1XXX-XXXXXX|Placeholder —/.test(text),
        aboutText: norm(about && about.textContent),
        aboutWordCount: norm(about && about.textContent).split(/\s+/).length,
        aboutWidth: Math.round(about.getBoundingClientRect().width),
        aboutWrapWidth: Math.round(aboutWrap.getBoundingClientRect().width),
        aboutMaxWidth: aboutCS.maxWidth,
        aboutTextWidth: Math.round(aboutText.getBoundingClientRect().width),
        aboutTextMaxWidth: getComputedStyle(aboutText).maxWidth,
        aboutStrongCount,
        footerPaddingTop: footerCS.paddingTop,
        footerPaddingBottom: footerCS.paddingBottom,
        offClock: norm(Array.from(document.querySelectorAll('#about .fact')).find(f => norm(f.querySelector('dt') && f.querySelector('dt').textContent) === 'Off the clock')?.querySelector('dd')?.textContent),
        exp,
        contact,
        socials: Array.from(document.querySelectorAll('.socials > *')).map(el => ({ tag: el.tagName, text: norm(el.textContent), href: el.getAttribute('href'), target: el.target, rel: el.getAttribute('rel') })),
        footerLinks: document.querySelectorAll('.site-footer a').length,
        footerTopHref: document.querySelector('.site-footer .footer-top')?.getAttribute('href'),
        floatingTopHref: document.querySelector('.back-to-top')?.getAttribute('href'),
        floatingTopLabel: document.querySelector('.back-to-top')?.getAttribute('aria-label'),
        footerCopy: norm(document.querySelector('.footer-build') && document.querySelector('.footer-build').innerText),
        footerEmojiLabels: Array.from(document.querySelectorAll('.footer-build [role="img"]')).map(el => el.getAttribute('aria-label')),
        videoHeading: norm(document.querySelector('#video-title') && document.querySelector('#video-title').textContent),
        videoPosterText: norm(document.querySelector('#video-poster') && document.querySelector('#video-poster').textContent),
        heroRole: norm(document.querySelector('.hero-role') && document.querySelector('.hero-role').textContent),
        heroIntro: norm(document.querySelector('.hero-intro') && document.querySelector('.hero-intro').textContent),
        workflowEyebrow: norm(document.querySelector('#workflow .eyebrow') && document.querySelector('#workflow .eyebrow').textContent),
        workflowTitle: norm(document.querySelector('#workflow-title') && document.querySelector('#workflow-title').textContent),
        workflowSub: norm(document.querySelector('#workflow .sec-sub') && document.querySelector('#workflow .sec-sub').textContent),
        sectionTitlesAndSubs: Array.from(document.querySelectorAll('#home-view > section.section')).map(section => ({
          id: section.id,
          title: norm(section.querySelector('.sec-head .sec-title')?.textContent),
          subtitle: norm(section.querySelector('.sec-head .sec-sub')?.textContent)
        })),
        workflowAside: norm(document.querySelector('#workflow .sec-aside') && document.querySelector('#workflow .sec-aside').textContent),
        workflowSteps: Array.from(document.querySelectorAll('.workflow-step')).map(step => norm(step.textContent)),
        workflowDetailsOpen: document.querySelector('#workflow-details').open,
        workflowDetailsSummary: norm(document.querySelector('#workflow-details > summary').textContent),
        proofHeading: norm(document.querySelector('#workflow-proof .eyebrow') && document.querySelector('#workflow-proof .eyebrow').textContent),
        proofStats: Array.from(document.querySelectorAll('#workflow-proof .stat')).map(el => ({ num: norm(el.querySelector('.stat-num')?.textContent), label: norm(el.querySelector('.stat-label')?.textContent) })),
        sectionOrder: Array.from(document.querySelectorAll('#home-view > section.section')).map(section => section.id),
        sectionEyebrows: Array.from(document.querySelectorAll('#home-view > section.section .eyebrow-index')).map(el => norm(el.textContent)),
        navLabels: Array.from(document.querySelectorAll('.nav-desktop .nav-link, #mobile-menu .mobile-link')).map(a => ({ text: norm(a.textContent), href: a.getAttribute('href'), nav: a.getAttribute('data-nav') })),
        desktopNav: Array.from(document.querySelectorAll('.nav-desktop .nav-link')).map(a => ({ text: norm(a.textContent), href: a.getAttribute('href'), nav: a.getAttribute('data-nav') })),
        mobileGroups: Array.from(document.querySelectorAll('#mobile-menu .mobile-group')).map(g => ({ title: norm(g.querySelector('.mobile-group-title')?.textContent), links: Array.from(g.querySelectorAll('.mobile-link')).map(a => norm(a.textContent)) })),
        factoryLeaks: /software factory/i.test([
          document.title,
          ...Array.from(document.querySelectorAll('meta[content]')).map(m => m.content),
          ...Array.from(document.querySelectorAll('h1, h2, .nav-link, .mobile-link, .hero-role, .hero-intro, .eyebrow')).map(el => el.textContent)
        ].join(' | ')),
        skillIconCount: document.querySelectorAll('#skills .skill-chip-icon').length,
        missingSkillIcons: Array.from(document.querySelectorAll('#skills .skill-chip-icon')).filter(icon => !icon.complete || !icon.naturalWidth).map(icon => icon.getAttribute('src')),
        oldSkillGlyphs: document.querySelectorAll('#skills .chip-glyph').length,
        design: (() => {
          const card = document.querySelector('.project-card');
          const media = document.querySelector('.video-media');
          const reveal = document.querySelector('#work .sec-head');
          const videoGrid = document.querySelector('.video-grid');
          const videoMedia = document.querySelector('.video-media').getBoundingClientRect();
          const videoSide = document.querySelector('.video-side').getBoundingClientRect();
          const postList = document.querySelector('.post-list');
          const postCard = document.querySelector('.post-row');
          return {
            scroll: getComputedStyle(document.documentElement).scrollBehavior,
            easing: getComputedStyle(document.documentElement).getPropertyValue('--ease').trim(),
            cardRadius: getComputedStyle(card).borderRadius,
            mediaRadius: getComputedStyle(media).borderRadius,
            cardTransition: getComputedStyle(card).transitionDuration,
            cardTransitionProperty: getComputedStyle(card).transitionProperty,
            revealTransition: getComputedStyle(reveal).transitionDuration,
            revealTransitionProperty: getComputedStyle(reveal).transitionProperty,
            videoAlign: getComputedStyle(videoGrid).alignItems,
            videoCenterDelta: Math.abs((videoMedia.top + videoMedia.height / 2) - (videoSide.top + videoSide.height / 2)),
            writingDisplay: getComputedStyle(postList).display,
            writingCardCount: postList.querySelectorAll('.post-row').length,
            writingCardRadius: getComputedStyle(postCard).borderRadius,
            writingCardTransition: getComputedStyle(postCard).transitionDuration,
            writingCardTransitionProperty: getComputedStyle(postCard).transitionProperty,
            motion: !!(window.Motion && typeof window.Motion.animate === 'function' && typeof motionAvailable === 'function' && motionAvailable())
          };
        })()
      };
    });
    check('content: zero placeholders / inert shells / old prompts anywhere on home', content.placeholders === 0 && content.inert === 0 && content.placeholderTitles === 0 && !content.oldPrompts, { placeholders: content.placeholders, inert: content.inert, titles: content.placeholderTitles, oldPrompts: content.oldPrompts });
    check('design: skills, radii, Motion interactions, centered video, writing cards, simple AI workflow', content.skillIconCount === 23 && content.missingSkillIcons.length === 0 && content.oldSkillGlyphs === 0 && content.design.scroll === 'smooth' && !!content.design.easing && content.design.cardRadius === '16px' && content.design.mediaRadius === '20px' && content.design.motion && content.design.cardTransition.includes('0.2s') && !/transform/.test(content.design.cardTransitionProperty) && content.design.revealTransition === '0s' && !/transform/.test(content.design.revealTransitionProperty) && content.design.videoAlign === 'center' && content.design.videoCenterDelta <= 1 && content.design.writingDisplay === 'grid' && content.design.writingCardCount === 3 && content.design.writingCardRadius === '20px' && content.design.writingCardTransition.includes('0.2s') && !/transform/.test(content.design.writingCardTransitionProperty) && content.workflowSteps.length === 4 && !content.workflowDetailsOpen && /examples from real projects/.test(content.workflowDetailsSummary), { icons: content.skillIconCount, missing: content.missingSkillIcons, oldGlyphs: content.oldSkillGlyphs, workflowSteps: content.workflowSteps, workflowDetailsOpen: content.workflowDetailsOpen, design: content.design });
    await page.locator('#skills [data-skill="react"]').click();
    const reactEvidence = await page.evaluate(() => ({
      selected: document.querySelector('#skills [data-skill="react"]').getAttribute('aria-pressed'),
      name: document.querySelector('#skills .skill-evidence-name').textContent,
      projects: Array.from(document.querySelectorAll('#skills .skill-project-name'), item => item.textContent)
    }));
    check('interaction: selecting a skill shows its project evidence', reactEvidence.selected === 'true' && reactEvidence.name === 'React' && reactEvidence.projects.length === 1 && reactEvidence.projects[0] === 'h.dev-portfolio-v0', reactEvidence);
    await page.locator('#skills [data-skill="react"]').press('ArrowRight');
    const nextEvidence = await page.evaluate(() => ({
      focused: document.activeElement.getAttribute('data-skill'),
      selected: document.querySelector('#skills [data-skill="nextjs"]').getAttribute('aria-pressed'),
      name: document.querySelector('#skills .skill-evidence-name').textContent,
      projects: Array.from(document.querySelectorAll('#skills .skill-project-name'), item => item.textContent)
    }));
    check('interaction: arrow keys move through skills and update evidence', nextEvidence.focused === 'nextjs' && nextEvidence.selected === 'true' && nextEvidence.name === 'Next.js' && nextEvidence.projects.length === 2, nextEvidence);
    await page.locator('#skills [data-skill="typescript"]').click();
    check('content: concise about keeps career arc, engineering values, and personality', /first year at university/i.test(content.aboutText) && /ICPC/.test(content.aboutText) && /NCPC/.test(content.aboutText) && /hackathons/i.test(content.aboutText) && /DHEO/.test(content.aboutText) && /four years at TechnoNext/.test(content.aboutText) && /CartUp features/.test(content.aboutText) && /open-source tools/.test(content.aboutText) && /small tool people trust/.test(content.aboutText) && /good question early/.test(content.aboutText) && /curious by habit/.test(content.aboutText) && /small thrill/.test(content.aboutText) && content.aboutWordCount <= 140 && content.aboutStrongCount >= 8 && content.aboutStrongCount <= 24 && !/friendly guy/.test(content.aboutText) && content.offClock === 'Traveling · Cooking · Building useful things' && content.aboutMaxWidth === 'none' && content.aboutTextMaxWidth === 'none' && Math.abs(content.aboutWidth - content.aboutWrapWidth) <= 1 && Math.abs(content.aboutTextWidth - content.aboutWrapWidth) <= 1, { text: content.aboutText, words: content.aboutWordCount, strongCount: content.aboutStrongCount, offClock: content.offClock, width: content.aboutWidth, textWidth: content.aboutTextWidth, wrap: content.aboutWrapWidth, max: content.aboutTextMaxWidth });
    check('layout: footer top and bottom padding are equal', content.footerPaddingTop === content.footerPaddingBottom, { top: content.footerPaddingTop, bottom: content.footerPaddingBottom });
    const techno = content.exp.find(e => /TechnoNext/.test(e.org));
    const dheo = content.exp.find(e => /DHEO/.test(e.org));
    const edu = content.exp.find(e => /University of Asia Pacific/.test(e.role));
    check('content: experience + education dates, DHEO internship, CSE degree', techno && techno.period === 'Mar 2022 – Jul 2026' && dheo && dheo.period === 'Aug – Oct 2021' && dheo.role === 'Software Engineering Intern' && /Delivery service company/.test(dheo.org) && dheo.points.length === 3 && /delivery operations/.test(dheo.points[0]) && /REST API endpoints/.test(dheo.points[1]) && /code reviews/.test(dheo.points[2]) && edu && edu.period === '2015 – 2019' && /Computer Science & Engineering \(CSE\)/.test(edu.org) && !/Completed|Ongoing/.test(JSON.stringify(content.exp)), content.exp);
    const normPhone = s => (s || '').replace(/\u00a0/g, ' ').replace(/\u2011/g, '-').replace(/\s+/g, ' ').trim();
    check('content: contact phone, WhatsApp, LinkedIn final links', content.contact.Phone && content.contact.Phone.href === 'tel:+8801600601199' && normPhone(content.contact.Phone.text) === '+880 1600-601199' && content.contact.WhatsApp && content.contact.WhatsApp.href === 'https://wa.me/8801600601199' && content.contact.WhatsApp.target === '_blank' && /noopener/.test(content.contact.WhatsApp.rel || '') && normPhone(content.contact.WhatsApp.text).startsWith('+880 1600-601199') && content.contact.LinkedIn && content.contact.LinkedIn.href === 'https://www.linkedin.com/in/dev-himel/' && content.contact.LinkedIn.target === '_blank' && /noopener/.test(content.contact.LinkedIn.rel || ''), content.contact);
    check('content: LinkedIn in hero/contact; floating Back to top replaces footer link', content.socials.length === 3 && content.socials.every(s => s.tag === 'A') && content.socials.some(s => s.tag === 'A' && s.href === 'https://www.linkedin.com/in/dev-himel/' && s.target === '_blank' && /noopener/.test(s.rel || '')) && content.footerLinks === 0 && !content.footerTopHref && content.floatingTopHref === '#top' && content.floatingTopLabel === 'Back to top' && /Built with.*🖤/.test(content.footerCopy) && content.footerEmojiLabels.includes('love'), { socials: content.socials, footerLinks: content.footerLinks, footerTopHref: content.footerTopHref, floatingTopHref: content.floatingTopHref, floatingTopLabel: content.floatingTopLabel, footerCopy: content.footerCopy, footerEmojiLabels: content.footerEmojiLabels });
    check('content: video heading + poster have no Coming soon copy', content.videoHeading === 'In My Own Words' && content.videoPosterText.includes('Video resume') && !/Coming soon|timestamps/.test(content.videoPosterText), { videoHeading: content.videoHeading, videoPosterText: content.videoPosterText });
    check('content: full-stack engineering leads hero + intro; AI agents framed as drafts', content.heroRole === 'Full-Stack Software Engineer' && /^I build reliable web software and developer tools in TypeScript and PostgreSQL/.test(content.heroIntro) && /strict types, real tests/.test(content.heroIntro) && /my own review between AI-agent drafts and production/.test(content.heroIntro) && !/^I use AI agents/.test(content.heroIntro) && !content.factoryLeaks, { heroRole: content.heroRole, intro: content.heroIntro, factoryLeaks: content.factoryLeaks });
    check('content: proof-first section order + sequential eyebrows', JSON.stringify(content.sectionOrder) === JSON.stringify(['work', 'experience', 'skills', 'writing', 'workflow', 'about', 'video', 'contact']) && JSON.stringify(content.sectionEyebrows) === JSON.stringify(['01', '02', '03', '04', '05', '06', '07', '08']) && content.sectionOrder.indexOf('workflow') > content.sectionOrder.indexOf('skills') && content.sectionOrder.indexOf('workflow') > content.sectionOrder.indexOf('writing'), { order: content.sectionOrder, eyebrows: content.sectionEyebrows });
    check('content: every section has a clear, concise subtitle', content.sectionTitlesAndSubs.length === 8 && content.sectionTitlesAndSubs.every(section => section.title.length > 0 && section.title.length <= 32 && section.subtitle.length >= 20 && section.subtitle.length <= 130), content.sectionTitlesAndSubs);
    check('content: plain-language AI workflow summary', content.workflowEyebrow === '05 / What sets me apart' && content.workflowTitle === 'How I Ship with AI' && /AI helps me draft/.test(content.workflowSub) && /approve every release/.test(content.workflowSub) && /See the results/.test(content.workflowAside) && /Set the goal/.test(content.workflowSteps[0]) && /Draft with AI/.test(content.workflowSteps[1]) && /Check the work/.test(content.workflowSteps[2]) && /Approve and improve/.test(content.workflowSteps[3]) && !content.workflowDetailsOpen, { eyebrow: content.workflowEyebrow, title: content.workflowTitle, sub: content.workflowSub, steps: content.workflowSteps, detailsOpen: content.workflowDetailsOpen, aside: content.workflowAside });
    check('content: primary nav stays at five proof-first destinations in evaluation order', JSON.stringify(content.desktopNav.map(n => [n.nav, n.text, n.href])) === JSON.stringify([['work', 'Work', '#work'], ['experience', 'Experience', '#experience'], ['skills', 'Skills', '#skills'], ['writing', 'Writing', '#writing'], ['contact', 'Contact', '#contact']]), content.desktopNav);
    check('content: mobile menu groups all eight sections under three headings; no Lab left', JSON.stringify(content.mobileGroups.map(g => g.title)) === JSON.stringify(['Proof', 'Process & background', 'Connect']) && JSON.stringify(content.mobileGroups.flatMap(g => g.links.map(t => t.replace(/\s*\d+$/, '')))) === JSON.stringify(['Work', 'Experience', 'Skills', 'Writing', 'Workflow', 'About', 'Video', 'Contact']) && content.navLabels.filter(n => n.href === '#workflow' && n.nav === 'workflow' && /^Workflow/.test(n.text)).length === 1 && content.navLabels.filter(n => n.href === '#lab' || n.nav === 'lab' || /\bLab\b/.test(n.text)).length === 0, { groups: content.mobileGroups, nav: content.navLabels });
    check('content: plain-language workflow results remain factual', content.proofHeading === 'Tools already in use' && content.proofStats.length === 2 && content.proofStats.map(s => s.num).join(',') === '160k+,2' && /downloads across my VS Code tools/.test(content.proofStats[0].label) && /developer tools published/.test(content.proofStats[1].label), content.proofStats);
    const essayTokens = {};
    for (const slug of ['what-70000-installs-taught-me', 'no-silent-paid-fallback', 'from-first-programming-class-to-first-internship']) {
      await page.goto('about:blank');
      await page.goto(BASE + '#/writing/' + slug, { waitUntil: 'networkidle' });
      await page.waitForFunction(() => window.__loaderDone === true, null, { timeout: 3000 });
      essayTokens[slug] = await page.evaluate(() => {
        const body = document.querySelector('#detail-view .post-body');
        const text = body ? body.innerText : '';
        return { placeholders: document.querySelectorAll('#detail-view .placeholder').length, addPrompt: /\[Add |Placeholder —/.test(text), oldBracket: /\[(Add|Hobby|Start|Degree|Completed|how you got|One line)/.test(text) };
      });
    }
    check('content: essays final, no [Add ...] prompts or placeholders', Object.values(essayTokens).every(v => v.placeholders === 0 && !v.addPrompt && !v.oldBracket), essayTokens);
    check('content audit: no console errors', errors.length === 0, errors);
    await context.close();
  }

  /* ================= 4. Assets, metadata, links ================= */
  {
    const { context, page, errors } = await open(browser);
    await page.goto(BASE, { waitUntil: 'networkidle' });
    const meta = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      title: document.title,
      desc: document.querySelector('meta[name=description]').content,
      canonical: document.querySelector('link[rel=canonical]').href,
      og: Array.from(document.querySelectorAll('meta[property^="og:"]')).map(m => [m.getAttribute('property'), m.content]),
      tw: Array.from(document.querySelectorAll('meta[name^="twitter:"]')).map(m => [m.name, m.content]),
      colorScheme: document.querySelector('meta[name=color-scheme]').content,
      themeColor: document.querySelector('meta[name=theme-color]').content,
      referrer: document.querySelector('meta[name=referrer]') && document.querySelector('meta[name=referrer]').content,
      icon: document.querySelector('link[rel=icon]').getAttribute('href'),
      preload: document.querySelector('link[rel=preload][as=font]').getAttribute('href'),
      ld: JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent),
      viewport: document.querySelector('meta[name=viewport]').content,
      h1Hero: document.querySelector('#hero-title').textContent.replace(/\s+/g, ' ').trim(),
      heroRemoved: document.querySelectorAll('.hero .hero-hi, .hero .proof, .hero .proof-item').length,
      resumeLinks: Array.from(document.querySelectorAll('a[href*="Shahadat_Himel_Resume.pdf"]')).map(a => ({ text: a.textContent.replace(/\s+/g, ' ').trim(), download: a.getAttribute('download'), target: a.target, type: a.getAttribute('type') })),
      socials: Array.from(document.querySelectorAll('.socials > *')).map(a => ({ tag: a.tagName, text: a.textContent.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href'), target: a.target, rel: a.getAttribute('rel') }))
    }));
    check('meta: title/description/canonical/OG/Twitter', meta.lang === 'en' && meta.title === 'Shahadat Himel — Full-Stack Software Engineer' && meta.desc === 'Full-stack software engineer in Dhaka building reliable web software and developer tools in TypeScript and PostgreSQL.' && meta.canonical === 'https://dev-himel-0o0.github.io/portfolio-v0/' && meta.og.length >= 8 && meta.og.find(([k]) => k === 'og:title')?.[1] === 'Shahadat Himel — Full-Stack Software Engineer' && meta.og.find(([k]) => k === 'og:description')?.[1] === meta.desc && meta.og.find(([k]) => k === 'og:image:alt')?.[1] === 'Shahadat Himel — Full-Stack Software Engineer' && meta.tw.length === 4 && meta.tw.find(([k]) => k === 'twitter:title')?.[1] === 'Shahadat Himel — Full-Stack Software Engineer' && meta.tw.find(([k]) => k === 'twitter:description')?.[1] === meta.desc && meta.colorScheme === 'light dark' && meta.themeColor === '#ffffff' && meta.referrer === 'strict-origin-when-cross-origin' && meta.viewport.includes('width=device-width'), meta);
    check('meta: favicon, font preload, JSON-LD Person', meta.icon === 'assets/favicon.svg' && meta.preload === 'assets/fonts/jetbrains-mono-latin-var.woff2' && meta.ld['@type'] === 'Person' && meta.ld.name === 'Shahadat Himel' && meta.ld.jobTitle === 'Full-Stack Software Engineer' && meta.ld.sameAs.length === 2 && meta.ld.sameAs.includes('https://github.com/dev-himel-0o0') && meta.ld.sameAs.includes('https://www.linkedin.com/in/dev-himel/') && meta.ld.email === 'mailto:dev.himel.0@gmail.com' && meta.ld.telephone === '+8801600601199', { icon: meta.icon, preload: meta.preload, ld: meta.ld });
    check('hero: h1 + resume links (download x3 + preview)', meta.h1Hero === 'Shahadat Himel' && meta.heroRemoved === 0 && meta.resumeLinks.length === 5 && meta.resumeLinks.filter(a => a.download === 'Shahadat_Himel_Resume.pdf' && a.type === 'application/pdf').length === 4 && meta.resumeLinks.filter(a => a.target === '_blank').length === 1, meta.resumeLinks);
    check('socials: GitHub, LinkedIn, mailto are all real links', meta.socials.length === 3 && meta.socials.every(s => s.tag === 'A') && meta.socials.some(s => s.href === 'https://github.com/dev-himel-0o0') && meta.socials.some(s => s.href === 'https://www.linkedin.com/in/dev-himel/' && s.target === '_blank' && /noopener/.test(s.rel || '')) && meta.socials.some(s => s.href === 'mailto:dev.himel.0@gmail.com'), meta.socials);
    check('meta/home: no errors', errors.length === 0, errors);
    await context.close();
  }
  // Static asset fetch checks
  {
    const refs = new Set();
    for (const m of RAW.matchAll(/(?:href|src)="(assets\/[^"#]+)"/g)) refs.add(m[1]);
    for (const dir of ['css', 'js']) {
      for (const f of fs.readdirSync(ROOT + '/' + dir).filter(x => /\.(css|js)$/.test(x)).sort()) {
        const text = fs.readFileSync(`${ROOT}/${dir}/${f}`, 'utf8');
        for (const m of text.matchAll(/["']((?:\.\.\/)?assets\/[^"']+)["']/g)) refs.add(m[1].replace(/^(\.\.\/)+/, ''));
      }
    }
    const bad = [];
    for (const ref of refs) {
      const res = await fetch(BASE + ref);
      if (res.status !== 200) bad.push({ ref, status: res.status });
    }
    check(`assets: all ${refs.size} referenced local assets return 200`, bad.length === 0, bad);
    const pdf = await fetch(BASE + 'assets/Shahadat_Himel_Resume.pdf');
    const buf = Buffer.from(await pdf.arrayBuffer());
    check('assets: resume is served as application/pdf and valid PDF header', pdf.status === 200 && /application\/pdf/.test(pdf.headers.get('content-type') || '') && buf.slice(0, 5).toString() === '%PDF-', { status: pdf.status, ct: pdf.headers.get('content-type'), head: buf.slice(0, 8).toString() });
    const pdfText = execFileSync('pdftotext', ['-layout', ROOT + '/assets/Shahadat_Himel_Resume.pdf', '-'], { encoding: 'utf8' });
    const pdfNorm = pdfText.replace(/\s+/g, ' ');
    const pdfOk = !/\[Add |Placeholder|Completed \/ Ongoing|\[LinkedIn URL\]|\[Degree\]/.test(pdfText) &&
      pdfText.includes('+880 1600-601199') && pdfText.includes('dev.himel.0@gmail.com') && pdfText.includes('Portfolio') &&
      /TECHNONEXT \| SOFTWARE ENGINEER/.test(pdfNorm) && /Mar 2022 – Jul 2026/.test(pdfNorm) &&
      /DHEO \| SOFTWARE ENGINEERING INTERN/.test(pdfNorm) && /Delivery service company/.test(pdfNorm) && /Aug – Oct 2021/.test(pdfNorm) &&
      /delivery operations/.test(pdfNorm) && /REST API endpoints/.test(pdfNorm) && /code reviews/.test(pdfNorm) &&
      /UNIVERSITY OF ASIA PACIFIC \| Computer Science & Engineering \(CSE\)/.test(pdfNorm) && /2015 – 2019/.test(pdfNorm);
    check('resume PDF: final contact, dates, DHEO internship, CSE degree, no placeholders', pdfOk, { head: pdfNorm.slice(0, 420), tail: pdfNorm.slice(-320) });
    const font = await fetch(BASE + 'assets/fonts/jetbrains-mono-latin-var.woff2');
    check('assets: font served woff2', font.status === 200 && (font.headers.get('content-type') || '').includes('font'), font.headers.get('content-type'));
  }

  /* ================= 5. Accessibility sanity ================= */
  {
    const { context, page, errors } = await open(browser);
    await page.goto(BASE, { waitUntil: 'networkidle' });
    const a11y = await page.evaluate(() => {
      const visible = el => !!(el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
      const focusables = Array.from(document.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')).filter(el => el.tabIndex >= 0 && visible(el));
      const unnamed = focusables.filter(el => {
        if (el.getAttribute('aria-label')) return false;
        const labelled = el.getAttribute('aria-labelledby') && document.getElementById(el.getAttribute('aria-labelledby'));
        if (labelled) return false;
        if (el.labels && el.labels.length) return false;
        if ((el.textContent || '').trim()) return false;
        if (el.tagName === 'INPUT' && (el.type === 'radio' || el.type === 'checkbox')) return false;
        if (el.querySelector && el.querySelector('img[alt]:not([alt=""])')) return false;
        return true;
      }).map(el => ({ tag: el.tagName, cls: el.className }));
      const svgsNoHidden = Array.from(document.querySelectorAll('svg')).filter(s => s.getAttribute('aria-hidden') !== 'true' && !s.getAttribute('role') && !s.closest('[aria-hidden="true"]')).length;
      const imgsNoAlt = Array.from(document.querySelectorAll('img')).filter(i => !i.hasAttribute('alt')).length;
      const imgAlt = Array.from(document.querySelectorAll('img')).map(i => ({ src: i.getAttribute('src').split('/').pop(), alt: i.getAttribute('alt') }));
      return {
        unnamed, svgsNoHidden, imgsNoAlt, imgAlt,
        landmarks: { header: document.querySelectorAll('header').length, main: document.querySelectorAll('main').length, footer: document.querySelectorAll('footer').length, nav: Array.from(document.querySelectorAll('nav')).map(n => n.getAttribute('aria-label')) },
        skipTarget: document.querySelector('.skip-link').getAttribute('href'),
        extWithoutHint: Array.from(document.querySelectorAll('a[target="_blank"]')).filter(a => !a.querySelector('.sr-only') && !a.getAttribute('aria-label')).length,
        titleAttrButtons: Array.from(document.querySelectorAll('button')).map(b => ({ label: b.getAttribute('aria-label'), title: b.getAttribute('title') }))
      };
    });
    check('a11y: all visible focusables have names', a11y.unnamed.length === 0, a11y.unnamed);
    check('a11y: decorative SVGs hidden + images have alt', a11y.svgsNoHidden === 0 && a11y.imgsNoAlt === 0, { svgs: a11y.svgsNoHidden, imgs: a11y.imgsNoAlt });
    check('a11y: portrait alt meaningful, covers decorative', a11y.imgAlt.find(i => i.src === 'portrait.webp' && i.alt === 'Portrait of Shahadat Himel') && a11y.imgAlt.filter(i => i.src.endsWith('.webp') && i.src !== 'portrait.webp').every(i => i.alt === ''), a11y.imgAlt);
    check('a11y: landmarks + skip target + external hints', a11y.landmarks.header === 1 && a11y.landmarks.main === 1 && a11y.landmarks.footer === 1 && a11y.landmarks.nav.includes('Primary') && a11y.landmarks.nav.includes('Mobile') && a11y.skipTarget === '#main' && a11y.extWithoutHint === 0, a11y.landmarks);
    // The full ledger is intentionally collapsed by default; open it for its ARIA checks.
    await page.locator('#workflow-details > summary').click();
    // ARIA roles / names via Playwright locators
    const tabs = await page.getByRole('tab').count();
    const namedTabs = (await Promise.all(['Frame', 'Context', 'Generate', 'Test', 'Review', 'Ship', 'Maintain'].map(name => page.getByRole('tab', { name: new RegExp(name + '$') }).count()))).reduce((a, b) => a + b, 0);
    const selectedTabs = await page.getByRole('tab', { selected: true }).count();
    const tabpanel = await page.getByRole('tabpanel').count();
    const tablist = await page.locator('#workflow [role="tablist"]').count();
    const copyBtn = await page.getByRole('button', { name: 'Copy email address' }).count();
    const themeBtn = await page.getByRole('button', { name: 'Switch to dark theme' }).count();
    const menuBtn = await page.locator('.menu-btn[aria-label="Open menu"]').count();
    const linkCount = await page.locator('.project-card').count();
    check('a11y: ledger tabs all named + selected + tabpanel, icon buttons, cards findable', tabs === 7 && namedTabs === 7 && selectedTabs === 1 && tabpanel === 1 && tablist === 1 && copyBtn === 1 && themeBtn === 1 && menuBtn === 1 && linkCount === 4, { tabs, namedTabs, selectedTabs, tabpanel, tablist, copyBtn, themeBtn, menuBtn, linkCount });
    const snap = await page.locator('.copy-btn').ariaSnapshot();
    check('a11y: aria snapshot for copy button', snap.includes('button "Copy email address"'), snap);
    check('a11y: no console errors', errors.length === 0, errors);
    await context.close();
  }

  /* ================= 6. Contrast token spot-check ================= */
  {
    function lum(hex) { const c = hex.replace('#', '').match(/../g).map(x => parseInt(x, 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
    function ratio(a, b) { const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x); return (l1 + 0.05) / (l2 + 0.05); }
    const pairs = [
      ['light ink/bg', '#000000', '#ffffff', 4.5], ['light ink/surface', '#000000', '#f0f0f0', 4.5], ['light ink/card', '#000000', '#ffffff', 4.5],
      ['light muted/bg', '#5f5f5f', '#ffffff', 4.5], ['light muted/surface', '#5f5f5f', '#f0f0f0', 4.5], ['light muted/card', '#5f5f5f', '#ffffff', 4.5],
      ['light accent/bg', '#111111', '#ffffff', 4.5], ['light accent/surface', '#111111', '#f0f0f0', 4.5], ['light accent/card', '#111111', '#ffffff', 4.5],
      ['light btn text', '#ffffff', '#000000', 4.5],
      ['dark ink/bg', '#f5f5f5', '#111111', 4.5], ['dark ink/surface', '#f5f5f5', '#191919', 4.5], ['dark ink/card', '#f5f5f5', '#1e1e1e', 4.5],
      ['dark muted/bg', '#a3a3a3', '#111111', 4.5], ['dark muted/surface', '#a3a3a3', '#191919', 4.5], ['dark muted/card', '#a3a3a3', '#1e1e1e', 4.5],
      ['dark accent/bg', '#f5f5f5', '#111111', 4.5], ['dark accent/surface', '#f5f5f5', '#191919', 4.5], ['dark accent/card', '#f5f5f5', '#1e1e1e', 4.5],
      ['dark btn text', '#111111', '#f5f5f5', 4.5], ['dark muted surface2', '#a3a3a3', '#191919', 4.5]
    ];
    const report = pairs.map(([n, a, b, min]) => ({ n, ratio: +ratio(a, b).toFixed(2), min, ok: ratio(a, b) >= min }));
    check('contrast: all key token pairs >= 4.5:1', report.every(r => r.ok), report.filter(r => !r.ok));
    console.log('Contrast ratios:', report.map(r => `${r.n}=${r.ratio}`).join(', '));
  }

  /* ================= 7. External link inventory ================= */
  {
    const { context, page } = await open(browser);
    await page.goto(BASE, { waitUntil: 'networkidle' });
    const hrefs = await page.evaluate(() => Array.from(new Set(Array.from(document.querySelectorAll('a[href]')).map(a => a.getAttribute('href')).filter(h => !h.startsWith('#') && !h.startsWith('mailto:')))));
    console.log('Non-hash links:', JSON.stringify(hrefs, null, 1));
    check('links: no placeholder hrefs or javascript: URLs', hrefs.every(h => !/^javascript:|^#$/.test(h) && h.length > 3), hrefs);
    await context.close();
  }

  await browser.close();
  const failed = results.filter(r => !r.ok);
  console.log(`\nINTEGRATION QA: ${results.length - failed.length}/${results.length} passed`);
  if (failed.length) { console.log('FAILED:'); failed.forEach(f => console.log('-', f.name, JSON.stringify(f.detail))); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
