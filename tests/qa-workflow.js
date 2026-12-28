const { chromium } = require('playwright-core');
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
    deviceScaleFactor: 1
  });
  if (opts.permissions) await context.grantPermissions(opts.permissions, { origin: BASE });
  const page = await context.newPage();
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      const details = document.getElementById("workflow-details");
      if (details) details.open = true;
    });
  });
  const errors = [];
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push('[' + m.type() + '] ' + m.text()); });
  page.on('pageerror', e => errors.push('[pageerror] ' + e.message));
  page.on('requestfailed', r => errors.push('[requestfailed] ' + r.url() + ' ' + (r.failure() && r.failure().errorText)));
  page.on('response', r => { if (r.status() >= 400) errors.push('[http ' + r.status() + '] ' + r.url()); });
  return { context, page, errors };
}
async function direct(page, url) { await page.goto('about:blank'); await page.goto(url, { waitUntil: 'networkidle' }); }
async function settleScroll(page) {
  await page.waitForTimeout(50);
  await page.waitForFunction(() => {
    const detail = document.querySelector('#detail-view');
    return !detail || !detail.classList.contains('is-exiting-back');
  }, null, { timeout: 1500 }).catch(() => {});
  await page.evaluate(async () => { const sleep = ms => new Promise(r => setTimeout(r, 50)); let last = -1; for (let i = 0; i < 40; i++) { if (window.scrollY === last) break; last = window.scrollY; await sleep(50); } });
  await page.waitForTimeout(120);
}

const PROJECTS = [
  { slug: 'opencode-efficient-agent', title: 'OpenCode Efficient Agent', liveLabel: 'View on npm', liveUrl: 'https://www.npmjs.com/package/opencode-efficient-agent', repoUrl: 'https://github.com/dev-himel-0o0/opencode-efficient-agent', stack: ['TypeScript', 'Node.js', 'OpenCode', 'npm'], proof: null },
  { slug: 'crowdpass-api', title: 'CrowdPass API', liveLabel: 'Live API', liveUrl: 'https://eventhive-api-indol.vercel.app/', repoUrl: 'https://github.com/dev-himel-0o0/eventhive-api', stack: ['TypeScript', 'Express 5', 'PostgreSQL', 'Neon'], proof: null },
  { slug: 'remove-console-log', title: 'Remove Console Log', liveLabel: 'VS Code Marketplace', liveUrl: 'https://marketplace.visualstudio.com/items?itemName=c0der-himel.remove-console-log', repoUrl: 'https://github.com/dev-himel-0o0/remove-console-log', stack: ['JavaScript', 'Babel Parser', 'VS Code API', 'Mocha'], proof: '70K+ installs' },
  { slug: 'dev-xcg', title: 'dev-xcg', liveLabel: 'View on npm', liveUrl: 'https://www.npmjs.com/package/dev-xcg', repoUrl: 'https://github.com/dev-himel-0o0/dev-xcg', stack: ['TypeScript', 'Node.js', 'npm'], proof: null }
];
const POSTS = [
  { slug: 'what-70000-installs-taught-me', title: 'What 70,000 installs taught me about building tools people keep', readTime: '5 min read', codes: 3, placeholders: 0, lists: 1 },
  { slug: 'no-silent-paid-fallback', title: 'Why my coding agent isn’t allowed to pick a paid model', readTime: '4 min read', codes: 1, placeholders: 0, lists: 0 },
  { slug: 'from-first-programming-class-to-first-internship', title: 'From my first programming class to my first internship', readTime: '4 min read', codes: 0, placeholders: 0, lists: 1 }
];

(async () => {
  const browser = await chromium.launch({ executablePath: EXE, headless: true, args: ['--no-sandbox', '--font-render-hinting=none'] });

  /* ================= HOW I SHIP WITH AI (workflow ledger) ================= */
  const GATES = [
    {
      id: 'frame', num: '01', label: 'Frame', title: 'Frame the build.',
      labelNeedle: 'PROJECT_CONTEXT.md',
      links: ['https://github.com/dev-himel-0o0/opencode-efficient-agent/blob/16dac42/PROJECT_CONTEXT.md'],
      kind: 'quote', points: 0, code: 0,
      needles: ['never fall back to a paid model', 'The project owner makes architecture and engineering decisions']
    },
    {
      id: 'context', num: '02', label: 'Context', title: 'Load the real constraints.',
      labelNeedle: 'AGENTS.md',
      links: ['https://github.com/dev-himel-0o0/opencode-efficient-agent/blob/16dac42/AGENTS.md'],
      kind: 'points', points: 3, code: 0,
      needles: ['npm test', 'npm run typecheck', 'npm pack --dry-run', 'no any anywhere']
    },
    {
      id: 'generate', num: '03', label: 'Generate', title: 'Draft inside the rails.',
      labelNeedle: 'routing.ts',
      links: ['https://github.com/dev-himel-0o0/opencode-efficient-agent/blob/16dac42/src/routing.ts'],
      kind: 'code', points: 0, code: 1,
      needles: ['isVerifiedFreeModel', 'model.costs.every(isZeroCost)', 'opencode/auto']
    },
    {
      id: 'test', num: '04', label: 'Test', title: 'Prove the refusal paths.',
      labelNeedle: 'routing.test.ts',
      links: ['https://github.com/dev-himel-0o0/opencode-efficient-agent/blob/16dac42/test/routing.test.ts'],
      kind: 'code', points: 0, code: 1,
      needles: ['preserves incomplete pricing as ineligible', '3 files, 13 tests passed']
    },
    {
      id: 'review', num: '05', label: 'Review', title: 'Review against the rules.',
      labelNeedle: 'PROJECT_CONTEXT.md',
      links: [
        'https://github.com/dev-himel-0o0/opencode-efficient-agent/blob/16dac42/PROJECT_CONTEXT.md',
        'https://github.com/dev-himel-0o0/opencode-efficient-agent/blob/16dac42/AGENTS.md'
      ],
      kind: 'points', points: 4, code: 0,
      needles: ['No any — explicit types', 'No invented APIs', 'No inferred capabilities', 'No silent paid fallback']
    },
    {
      id: 'ship', num: '06', label: 'Ship', title: 'Make the release boring.',
      labelNeedle: 'package.json',
      links: [
        'https://github.com/dev-himel-0o0/opencode-efficient-agent/blob/16dac42/package.json',
        'https://github.com/dev-himel-0o0/remove-console-log/blob/33ff263/.github/workflows/ci.yml',
        'https://github.com/dev-himel-0o0/remove-console-log/blob/33ff263/.github/workflows/publish.yml'
      ],
      kind: 'points', points: 2, code: 0,
      needles: ['prepack', 'prepublishOnly', 'vsce publish --oidc', '42 unit tests passing']
    },
    {
      id: 'maintain', num: '07', label: 'Maintain', title: 'Turn the bug into a rule.',
      labelNeedle: 'CHANGELOG.md',
      links: [
        'https://github.com/dev-himel-0o0/remove-console-log/blob/33ff263/CHANGELOG.md',
        'https://github.com/dev-himel-0o0/opencode-efficient-agent/commit/16dac4286b0ae391086404f5e996615885724acc'
      ],
      kind: 'points', points: 2, code: 0,
      needles: ['v1.6.0', 'AST detection', '16dac42', 'WorkspaceEdit']
    }
  ];

  function ledgerState() {
    const norm = s => (s || '').replace(/\s+/g, ' ').trim();
    const stage = document.querySelector('#loop-stage');
    const tabs = Array.from(document.querySelectorAll('.loop-tab'));
    const selected = tabs.filter(t => t.getAttribute('aria-selected') === 'true');
    const stageTitle = stage.querySelector('.loop-stage-title');
    const nextBtn = stage.querySelector('.loop-next');
    const ids = Array.from(document.querySelectorAll('[id]')).map(e => e.id);
    return {
      tabIds: tabs.map(t => t.id),
      tabLabels: tabs.map(t => norm(t.querySelector('.loop-tab-label').textContent)),
      tabNums: tabs.map(t => norm(t.querySelector('.loop-tab-num').textContent)),
      selectedIds: selected.map(t => t.id),
      selectedData: selected.map(t => t.getAttribute('data-loop')),
      tabIndexes: tabs.map(t => t.tabIndex),
      tabControls: tabs.map(t => t.getAttribute('aria-controls')),
      tabRoles: tabs.map(t => t.getAttribute('role')),
      stageRole: stage.getAttribute('role'),
      stageLabelledBy: stage.getAttribute('aria-labelledby'),
      stageKicker: norm(stage.querySelector('.loop-kicker') && stage.querySelector('.loop-kicker').textContent),
      stageTitle: norm(stageTitle && stageTitle.textContent),
      pov: norm(stage.querySelector('.loop-pov') && stage.querySelector('.loop-pov').textContent),
      moves: Array.from(stage.querySelectorAll('.loop-move')).map(m => ({ label: norm(m.querySelector('.loop-move-label').textContent), text: norm(m.querySelector('.loop-move-text').textContent), owner: m.classList.contains('is-owner') })),
      receiptLabel: norm(stage.querySelector('.loop-receipt-label') && stage.querySelector('.loop-receipt-label').textContent),
      links: Array.from(stage.querySelectorAll('.loop-receipt-links a')).map(a => ({ href: a.getAttribute('href'), target: a.target, rel: a.getAttribute('rel'), hint: norm(a.querySelector('.sr-only') && a.querySelector('.sr-only').textContent), label: norm(a.textContent.replace(/↗/g, '').replace(/on GitHub \(opens in a new tab\)/g, '')) })),
      quote: norm(stage.querySelector('.loop-quote') && stage.querySelector('.loop-quote').textContent),
      codeBlocks: Array.from(stage.querySelectorAll('.loop-code')).map(c => ({ tag: c.tagName, tabindex: c.getAttribute('tabindex'), aria: c.getAttribute('aria-label'), text: c.textContent })),
      points: Array.from(stage.querySelectorAll('.loop-points li')).map(li => norm(li.textContent)),
      note: norm(stage.querySelector('.loop-receipt-note') && stage.querySelector('.loop-receipt-note').textContent),
      gateLabel: norm(stage.querySelector('.loop-gate-label') && stage.querySelector('.loop-gate-label').textContent),
      gateText: norm(stage.querySelector('.loop-gate-text') && stage.querySelector('.loop-gate-text').textContent),
      nextLabel: norm(nextBtn && nextBtn.textContent.replace(/[→↺]/g, '')),
      nextAria: nextBtn && nextBtn.getAttribute('aria-label'),
      nextTarget: nextBtn && nextBtn.getAttribute('data-loop-next'),
      status: norm(document.querySelector('#loop-status').textContent),
      statusRole: document.querySelector('#loop-status').getAttribute('role'),
      statusLive: document.querySelector('#loop-status').getAttribute('aria-live'),
      dupIds: ids.filter((id, i) => ids.indexOf(id) !== i),
      text: norm(stage.textContent),
      rawBackticks: stage.textContent.includes('`'),
      activeId: document.activeElement && document.activeElement.id,
      railOrder: Array.from(document.querySelectorAll('.loop-rail > .loop-phase, .loop-rail > .loop-tab')).map(el => el.classList.contains('loop-phase') ? 'phase:' + norm(el.textContent) : 'tab:' + el.getAttribute('data-loop')),
      panelText: norm(document.querySelector('.loop-panel').textContent)
    };
  }

  async function stateWith(page, fn) {
    const state = await page.evaluate(ledgerState);
    const extra = fn ? await page.evaluate(fn) : {};
    return { state, ...extra };
  }

  {
    const { context, page, errors } = await open(browser);
    await page.goto(BASE, { waitUntil: 'networkidle' });
    const initial = await page.evaluate(ledgerState);
    check('workflow: seven tabs Frame..Maintain, roles, controls, roving tabindex', JSON.stringify(initial.tabLabels) === JSON.stringify(GATES.map(g => g.label)) && JSON.stringify(initial.tabNums) === JSON.stringify(GATES.map(g => g.num)) && initial.tabRoles.every(r => r === 'tab') && initial.tabControls.every(c => c === 'loop-stage') && JSON.stringify(initial.tabIndexes) === JSON.stringify([0, -1, -1, -1, -1, -1, -1]), initial);
    check('workflow: seven gates grouped into Plan/Build/Release phases', JSON.stringify(initial.railOrder) === JSON.stringify(['phase:Plan', 'tab:frame', 'tab:context', 'phase:Build', 'tab:generate', 'tab:test', 'tab:review', 'phase:Release', 'tab:ship', 'tab:maintain']), initial.railOrder);
    check('workflow: initial state is Gate 01 Frame with linked tabpanel', initial.selectedIds.join(',') === 'loop-tab-frame' && initial.stageRole === 'tabpanel' && initial.stageLabelledBy === 'loop-tab-frame' && initial.stageKicker === 'Gate 01 / 07' && initial.stageTitle === 'Frame the build.' && !initial.rawBackticks && initial.dupIds.length === 0, initial);
    check('workflow: initial Frame content, quote, AI/owner moves, gate line', /PROJECT_CONTEXT\.md/.test(initial.receiptLabel) && /owner makes architecture and engineering decisions/i.test(initial.quote) && initial.moves.length === 2 && initial.moves[0].label === 'AI’s move' && !initial.moves[0].owner && initial.moves[1].label === 'My move' && initial.moves[1].owner && initial.gateLabel === 'Gate' && /written goal, hard limits/i.test(initial.gateText) && initial.quote.length > 80 && initial.pov.startsWith('Point of view'), initial);
    check('workflow: initial receipt link + next control + live status', initial.links.length === 1 && initial.links[0].href === GATES[0].links[0] && initial.links[0].target === '_blank' && /noopener/.test(initial.links[0].rel || '') && /on GitHub \(opens in a new tab\)/.test(initial.links[0].hint || '') && initial.nextLabel === 'Next gate' && initial.nextAria === 'Next gate: 02 Context' && initial.nextTarget === 'context' && initial.status === 'Gate 01 of 07: Frame. Frame the build.' && initial.statusRole === 'status' && initial.statusLive === 'polite', initial);
    check('workflow: concise panel framing (delivery-loop, legend, footer repos, risk line)', /delivery-loop \/ 7 gates/.test(initial.panelText) && /AGENT DRAFTS · I DECIDE/.test(initial.panelText) && /Checks scale with risk\. Auth and user data always get the full loop\./.test(initial.panelText) && /opencode-efficient-agent/.test(initial.panelText) && /remove-console-log/.test(initial.panelText), initial.panelText.slice(0, 300));
    const railDesktop = await page.evaluate(() => {
      const rail = document.querySelector('.loop-rail');
      const stage = document.querySelector('#loop-stage');
      const cs = getComputedStyle(rail);
      const rr = rail.getBoundingClientRect();
      const sr = stage.getBoundingClientRect();
      const note = document.querySelector('.loop-rail-note');
      return { orient: rail.getAttribute('aria-orientation'), dir: cs.flexDirection, noteVisible: !!note && note.getClientRects().length > 0, sideBySide: sr.left >= rr.right - 1 && Math.abs(sr.top - rr.top) <= 1, railW: Math.round(rr.width) };
    });
    check('workflow desktop: vertical stage rail beside workbench', railDesktop.orient === 'vertical' && railDesktop.dir === 'column' && railDesktop.noteVisible && railDesktop.sideBySide && railDesktop.railW >= 200, railDesktop);

    // Click through every gate and verify real receipts + state wiring
    for (let i = 0; i < GATES.length; i++) {
      const g = GATES[i];
      if (i > 0) await page.locator(`#loop-tab-${g.id}`).click();
      const st = await page.evaluate(ledgerState);
      const nextGate = GATES[(i + 1) % GATES.length];
      const isLast = i === GATES.length - 1;
      check(`workflow gate ${g.num} ${g.label}: selection, focus, label wiring, status`, st.selectedIds.join(',') === `loop-tab-${g.id}` && st.selectedData.join(',') === g.id && st.tabIndexes.filter(x => x === 0).length === 1 && st.tabIndexes[i] === 0 && st.stageLabelledBy === `loop-tab-${g.id}` && st.stageKicker === `Gate ${g.num} / 07` && st.stageTitle === g.title && (i === 0 || st.activeId === `loop-tab-${g.id}`) && st.status === `Gate ${g.num} of 07: ${g.label}. ${g.title}` && st.dupIds.length === 0 && !st.rawBackticks, st);
      check(`workflow gate ${g.num} ${g.label}: receipt label + pinned GitHub links + hints`, st.receiptLabel.includes(g.labelNeedle) && st.links.length === g.links.length && JSON.stringify(st.links.map(l => l.href)) === JSON.stringify(g.links) && st.links.every(l => l.target === '_blank' && /noopener/.test(l.rel || '') && /on GitHub \(opens in a new tab\)/.test(l.hint || '')) && st.links.every(l => /^https:\/\/github\.com\/dev-himel-0o0\/(opencode-efficient-agent|remove-console-log)\/(blob|commit)\//.test(l.href)), st.links);
      check(`workflow gate ${g.num} ${g.label}: content, receipt body shape, move columns`, g.needles.every(n => st.text.includes(n)) && (g.kind === 'quote' ? st.quote.length > 60 && st.codeBlocks.length === 0 && st.points.length === 0 : true) && (g.kind === 'points' ? st.points.length === g.points && st.codeBlocks.length === 0 && st.quote === '' : true) && (g.kind === 'code' ? st.codeBlocks.length === g.code && st.points.length === 0 && st.codeBlocks[0].tag === 'PRE' && st.codeBlocks[0].tabindex === '0' && /source excerpt/.test(st.codeBlocks[0].aria || '') && st.quote === '' : true) && st.moves.length === 2 && st.moves[1].owner && st.moves.every(m => m.text.length > 20) && st.gateText.length > 30 && (g.id === 'review' || st.note.length > 20), st);
      check(`workflow gate ${g.num} ${g.label}: next control loops forward`, st.nextLabel === (isLast ? 'Back to Frame' : 'Next gate') && st.nextTarget === nextGate.id && st.nextAria === (isLast ? 'Back to Frame' : `Next gate: ${nextGate.num} ${nextGate.label}`) && st.text.includes(isLast ? '↺' : '→'), { label: st.nextLabel, aria: st.nextAria, target: st.nextTarget });
    }

    // No auto-rotation: hold on a gate (Generate) and confirm it stays selected.
    await page.locator('#loop-tab-generate').click();
    await page.waitForTimeout(1300);
    const held = await page.evaluate(ledgerState);
    check('workflow: no auto-rotation', held.selectedData.join(',') === 'generate' && held.stageTitle === GATES[2].title, { selected: held.selectedData, title: held.stageTitle });

    // Non-reduced motion: stage content animates in via Motion (no CSS keyframes)
    await page.locator('#loop-tab-test').click();
    await page.waitForTimeout(80);
    const animNow = await page.evaluate(() => { const b = document.querySelector('.loop-body'); const cs = getComputedStyle(b); return { anim: cs.animationName, opacity: parseFloat(cs.opacity), transform: cs.transform }; });
    check('workflow motion: stage swap uses subtle Motion entrance', animNow.anim === 'none' && (animNow.transform !== 'none' || animNow.opacity < 1), animNow);
    await page.waitForTimeout(400);
    const animDone = await page.evaluate(() => { const b = document.querySelector('.loop-body'); return { opacity: getComputedStyle(b).opacity, transform: getComputedStyle(b).transform }; });
    check('workflow motion: animation settles to fully visible', animDone.opacity === '1' && (animDone.transform === 'none' || animDone.transform === 'matrix(1, 0, 0, 1, 0, 0)'), animDone);

    // Keyboard: arrows / Home / End / wrapping, roving focus, visible focus ring
    await page.locator('#loop-tab-frame').focus();
    await page.keyboard.press('ArrowDown');
    const k1 = await stateWith(page, () => ({ outline: (() => { const cs = getComputedStyle(document.activeElement); return { width: cs.outlineWidth, style: cs.outlineStyle, offset: cs.outlineOffset }; })(), focusVisible: document.activeElement.matches(':focus-visible') }));
    check('workflow keyboard: ArrowDown moves selection + focus to Context with visible focus', k1.state.selectedData.join(',') === 'context' && k1.state.activeId === 'loop-tab-context' && k1.state.tabIndexes.join(',') === '-1,0,-1,-1,-1,-1,-1' && k1.state.stageTitle === GATES[1].title && k1.focusVisible && k1.outline.style === 'solid' && k1.outline.width === '2px', k1);
    await page.keyboard.press('End');
    const kEnd = await page.evaluate(ledgerState);
    check('workflow keyboard: End jumps to Maintain', kEnd.selectedData.join(',') === 'maintain' && kEnd.activeId === 'loop-tab-maintain' && kEnd.stageTitle === GATES[6].title && kEnd.nextLabel === 'Back to Frame', { selected: kEnd.selectedData, active: kEnd.activeId, next: kEnd.nextLabel });
    await page.keyboard.press('Home');
    const kHome = await page.evaluate(ledgerState);
    check('workflow keyboard: Home jumps to Frame', kHome.selectedData.join(',') === 'frame' && kHome.activeId === 'loop-tab-frame' && kHome.stageTitle === GATES[0].title, { selected: kHome.selectedData, active: kHome.activeId });
    await page.keyboard.press('ArrowUp');
    const kWrapUp = await page.evaluate(ledgerState);
    check('workflow keyboard: ArrowUp wraps Frame to Maintain', kWrapUp.selectedData.join(',') === 'maintain' && kWrapUp.activeId === 'loop-tab-maintain', { selected: kWrapUp.selectedData, active: kWrapUp.activeId });
    await page.keyboard.press('ArrowDown');
    const kWrapDown = await page.evaluate(ledgerState);
    check('workflow keyboard: ArrowDown wraps Maintain to Frame', kWrapDown.selectedData.join(',') === 'frame' && kWrapDown.activeId === 'loop-tab-frame', { selected: kWrapDown.selectedData, active: kWrapDown.activeId });
    await page.keyboard.press('ArrowRight');
    const kRight = await page.evaluate(ledgerState);
    await page.keyboard.press('ArrowLeft');
    const kLeft = await page.evaluate(ledgerState);
    check('workflow keyboard: Left/Right also step gates', kRight.selectedData.join(',') === 'context' && kLeft.selectedData.join(',') === 'frame', { right: kRight.selectedData, left: kLeft.selectedData });

    // Enter + Space activate tabs natively
    await page.locator('#loop-tab-test').focus();
    await page.keyboard.press('Enter');
    const kEnter = await page.evaluate(ledgerState);
    check('workflow keyboard: Enter activates focused tab', kEnter.selectedData.join(',') === 'test' && kEnter.stageTitle === GATES[3].title && kEnter.activeId === 'loop-tab-test', { selected: kEnter.selectedData, active: kEnter.activeId });
    await page.locator('#loop-tab-ship').focus();
    await page.keyboard.press('Space');
    const kSpace = await page.evaluate(ledgerState);
    check('workflow keyboard: Space activates focused tab', kSpace.selectedData.join(',') === 'ship' && kSpace.stageTitle === GATES[5].title && kSpace.activeId === 'loop-tab-ship', { selected: kSpace.selectedData, active: kSpace.activeId });

    // Next gate + Back to Frame buttons move selection and focus to the new tab
    await page.locator('#loop-tab-frame').focus();
    await page.keyboard.press('Enter');
    await page.locator('.loop-next').click();
    const nextClick = await page.evaluate(ledgerState);
    check('workflow next: Next gate click selects Context and moves focus to its tab', nextClick.selectedData.join(',') === 'context' && nextClick.activeId === 'loop-tab-context' && nextClick.stageTitle === GATES[1].title, { selected: nextClick.selectedData, active: nextClick.activeId });
    await page.locator('.loop-next').focus();
    await page.keyboard.press('Enter');
    const nextEnter = await page.evaluate(ledgerState);
    check('workflow next: Enter on Next gate selects Generate + focuses tab', nextEnter.selectedData.join(',') === 'generate' && nextEnter.activeId === 'loop-tab-generate', { selected: nextEnter.selectedData, active: nextEnter.activeId });
    await page.locator('#loop-tab-maintain').click();
    const lastState = await page.evaluate(ledgerState);
    check('workflow last gate: Maintain shows Back to Frame → Frame', lastState.selectedData.join(',') === 'maintain' && lastState.nextLabel === 'Back to Frame' && lastState.nextAria === 'Back to Frame' && lastState.nextTarget === 'frame' && /Back to Frame ↺/.test(lastState.panelText), { next: lastState.nextLabel, target: lastState.nextTarget });
    await page.locator('.loop-next').click();
    const wrapped = await page.evaluate(ledgerState);
    check('workflow loop: Back to Frame returns to Gate 01 and focuses Frame tab', wrapped.selectedData.join(',') === 'frame' && wrapped.activeId === 'loop-tab-frame' && wrapped.stageKicker === 'Gate 01 / 07' && wrapped.stageTitle === GATES[0].title && wrapped.status === 'Gate 01 of 07: Frame. Frame the build.', { selected: wrapped.selectedData, active: wrapped.activeId, kicker: wrapped.stageKicker });

    // Aside link lands on proof strip without breaking ledger state
    await page.locator('#loop-tab-review').click();
    await page.locator('#workflow .sec-aside').scrollIntoViewIfNeeded();
    await page.locator('#workflow .sec-aside').click();
    await settleScroll(page);
    const proof = await page.evaluate(() => ({ hash: location.hash, top: Math.round(document.getElementById('workflow-proof').getBoundingClientRect().top), selected: Array.from(document.querySelectorAll('.loop-tab[aria-selected="true"]')).map(t => t.getAttribute('data-loop')), stats: Array.from(document.querySelectorAll('#workflow-proof .stat')).map(s => s.textContent.replace(/\s+/g, ' ').trim()) }));
    check('workflow: "See the results" anchor reaches proof strip and keeps gate state', proof.hash === '#workflow-proof' && Math.abs(proof.top - 64) <= 6 && proof.selected.join(',') === 'review' && proof.stats.length === 2 && /160k\+/.test(proof.stats[0]) && /developer tools published/.test(proof.stats[1]), proof);

    // Desktop screenshots for visual review
    await page.locator('#workflow .loop-panel').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('#workflow .loop-panel').classList.contains('is-revealed'), null, { timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(1600);
    await page.locator('#loop-tab-frame').click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: '/tmp/opencode/test/review-workflow-desktop-light.png' });
    await page.locator('#loop-tab-generate').click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: '/tmp/opencode/test/review-workflow-desktop-code.png' });
    await page.locator('#loop-tab-review').click();
    await page.waitForTimeout(350);
    await page.screenshot({ path: '/tmp/opencode/test/review-workflow-desktop-review.png' });

    // Open a project detail from home, then return to Workflow: ledger resets to Frame
    await page.locator('.project-card').first().scrollIntoViewIfNeeded();
    await settleScroll(page);
    await page.waitForTimeout(1750);
    await page.locator('.project-card').first().click();
    await page.waitForTimeout(300);
    const onDetail = await page.evaluate(() => ({ homeHidden: document.querySelector('#home-view').hidden, h1: document.querySelector('#detail-view h1').textContent }));
    check('workflow: project card opens detail', onDetail.homeHidden && onDetail.h1 === 'OpenCode Efficient Agent', onDetail);
    await page.evaluate(() => { location.hash = '#workflow'; });
    await settleScroll(page);
    const reset = await stateWith(page, () => ({ hash: location.hash, homeHidden: document.querySelector('#home-view').hidden, workflowTop: Math.round(document.getElementById('workflow').getBoundingClientRect().top) }));
    check('workflow: returning from detail resets ledger to Frame and lands on #workflow', reset.hash === '#workflow' && !reset.homeHidden && reset.state.selectedData.join(',') === 'frame' && reset.state.stageTitle === GATES[0].title && reset.state.tabIndexes.join(',') === '0,-1,-1,-1,-1,-1,-1' && reset.state.status === 'Gate 01 of 07: Frame. Frame the build.' && Math.abs(reset.workflowTop - 64) <= 6, { hash: reset.hash, top: reset.workflowTop, selected: reset.state.selectedData, status: reset.state.status });
    check('workflow desktop: no errors', errors.length === 0, errors);
    await context.close();
  }

  // Dark desktop screenshot + readability
  {
    const { context, page, errors } = await open(browser, { colorScheme: 'dark' });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    const theme = await page.evaluate(() => ({ theme: document.documentElement.dataset.theme, bg: getComputedStyle(document.body).backgroundColor }));
    await page.locator('#workflow .loop-panel').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('#workflow .loop-panel').classList.contains('is-revealed'), null, { timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(1600);
    await page.locator('#loop-tab-ship').click();
    await page.waitForTimeout(400);
    const darkState = await page.evaluate(ledgerState);
    await page.screenshot({ path: '/tmp/opencode/test/review-workflow-desktop-dark.png' });
    check('workflow dark: dark theme + gate 06 renders', theme.theme === 'dark' && theme.bg === 'rgb(17, 17, 17)' && darkState.selectedData.join(',') === 'ship' && /vsce publish --oidc/.test(darkState.text), { theme, selected: darkState.selectedData });
    check('workflow dark: no errors', errors.length === 0, errors);
    await context.close();
  }

  // Mobile + tablet layout: horizontal scroll rail, no overflow, tap through
  for (const [label, w, h] of [['320', 320, 568], ['375', 375, 812], ['768', 768, 1024]]) {
    const { context, page, errors } = await open(browser, { viewport: { width: w, height: h }, hasTouch: w < 720, isMobile: w < 720 });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    const layout = await page.evaluate(() => {
      const rail = document.querySelector('.loop-rail');
      const stage = document.querySelector('#loop-stage');
      const panel = document.querySelector('.loop-panel');
      const cs = getComputedStyle(rail);
      const rr = rail.getBoundingClientRect();
      const sr = stage.getBoundingClientRect();
      const moves = Array.from(document.querySelectorAll('.loop-move')).map(m => m.getBoundingClientRect());
      const tab = document.querySelector('.loop-tab').getBoundingClientRect();
      return {
        orient: rail.getAttribute('aria-orientation'), dir: cs.flexDirection, overflowX: cs.overflowX,
        scrollable: rail.scrollWidth > rail.clientWidth + 1,
        stageBelow: sr.top >= rr.bottom - 1 && Math.abs(sr.left - rr.left) <= 1,
        sw: document.documentElement.scrollWidth, iw: innerWidth,
        panelFits: panel.getBoundingClientRect().right <= innerWidth + 1 && panel.getBoundingClientRect().left >= -1,
        movesStacked: moves[1].top >= moves[0].bottom - 1,
        noteHidden: getComputedStyle(document.querySelector('.loop-rail-note')).display === 'none',
        tabH: Math.round(tab.height), tabW: Math.round(tab.width)
      };
    });
    check(`workflow ${label}px: horizontal scroll rail above stage, no page overflow, stacked moves`, layout.orient === 'horizontal' && layout.dir === 'row' && layout.overflowX === 'auto' && layout.scrollable && layout.stageBelow && layout.sw <= layout.iw && layout.panelFits && (w < 720 ? layout.movesStacked : !layout.movesStacked) && layout.noteHidden && layout.tabH >= (w < 720 ? 44 : 40), layout);
    await page.locator('#loop-tab-maintain').click();
    await page.waitForTimeout(120);
    const tapped = await stateWith(page, () => ({
      scrollLeft: Math.round(document.querySelector('.loop-rail').scrollLeft),
      stageVisible: document.querySelector('.loop-stage-title').getBoundingClientRect().width > 0,
      sw: document.documentElement.scrollWidth, iw: innerWidth
    }));
    check(`workflow ${label}px: tapping Maintain selects gate 07, rail scrolls, no overflow`, tapped.state.selectedData.join(',') === 'maintain' && tapped.state.stageTitle === GATES[6].title && tapped.state.nextLabel === 'Back to Frame' && tapped.scrollLeft > 0 && tapped.stageVisible && tapped.sw <= tapped.iw, { selected: tapped.state.selectedData, scrollLeft: tapped.scrollLeft, sw: tapped.sw, iw: tapped.iw });
    if (w === 375) {
      await page.locator('#loop-tab-generate').click();
      await page.locator('#workflow .loop-panel').scrollIntoViewIfNeeded();
      await page.waitForFunction(() => document.querySelector('#workflow .loop-panel').classList.contains('is-revealed'), null, { timeout: 2000 }).catch(() => {});
      await page.waitForTimeout(1600);
      await page.screenshot({ path: '/tmp/opencode/test/review-workflow-mobile-light.png' });
    }
    check(`workflow ${label}px: no errors`, errors.length === 0, errors);
    await context.close();
  }

  // 821px just above the rail breakpoint stays vertical
  {
    const { context, page, errors } = await open(browser, { viewport: { width: 821, height: 900 } });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    const l = await page.evaluate(() => { const rail = document.querySelector('.loop-rail'); const cs = getComputedStyle(rail); const rr = rail.getBoundingClientRect(); const sr = document.querySelector('#loop-stage').getBoundingClientRect(); return { orient: rail.getAttribute('aria-orientation'), dir: cs.flexDirection, side: sr.left >= rr.right - 1, sw: document.documentElement.scrollWidth, iw: innerWidth }; });
    check('workflow 821px: vertical rail beside stage at >820px', l.orient === 'vertical' && l.dir === 'column' && l.side && l.sw <= l.iw, l);
    check('workflow 821px: no errors', errors.length === 0, errors);
    await context.close();
  }

  // Reduced motion: gate swaps instant, no stage animation, no smooth scroll
  {
    const { context, page, errors } = await open(browser, { reducedMotion: 'reduce' });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    const rm = await page.evaluate(() => ({
      smooth: getComputedStyle(document.documentElement).scrollBehavior,
      unrevealed: document.querySelectorAll('[data-reveal]:not(.is-revealed)').length,
      opacities: Array.from(document.querySelectorAll('[data-reveal]')).map(e => getComputedStyle(e).opacity).filter(o => o !== '1').length,
      anim: getComputedStyle(document.querySelector('.loop-body')).animationName
    }));
    await page.locator('#loop-tab-generate').click();
    await page.waitForTimeout(30);
    const rmAfter = await stateWith(page, () => ({ anim: getComputedStyle(document.querySelector('.loop-body')).animationName, opacity: getComputedStyle(document.querySelector('.loop-body')).opacity }));
    check('reduced motion: reveals instant, smooth scroll off, stage animation none', rm.smooth === 'auto' && rm.unrevealed === 0 && rm.opacities === 0 && rm.anim === 'none', rm);
    check('reduced motion: gate swaps instantly to Generate', rmAfter.state.selectedData.join(',') === 'generate' && rmAfter.state.stageTitle === GATES[2].title && /isVerifiedFreeModel/.test(rmAfter.state.text) && rmAfter.anim === 'none' && rmAfter.opacity === '1', { selected: rmAfter.state.selectedData, anim: rmAfter.anim, opacity: rmAfter.opacity });
    check('reduced motion: no errors', errors.length === 0, errors);
    await context.close();
  }

  /* ================= DETAIL ROUTES ================= */
  {
    const { context, page, errors } = await open(browser);
    for (const p of PROJECTS) {
      await direct(page, BASE + '#/work/' + p.slug);
      const d = await page.evaluate(() => {
        const q = s => document.querySelector(s);
        const cover = q('.detail-cover img');
        return {
          homeHidden: q('#home-view').hidden, homeDisplay: getComputedStyle(q('#home-view')).display, detailHidden: q('#detail-view').hidden,
          title: document.title, meta: q('meta[name=description]').content,
          h1: q('#detail-view h1').textContent, h1Focus: document.activeElement === q('#detail-view h1'), h1Tab: q('#detail-view h1').getAttribute('tabindex'),
          summary: q('.detail-summary').textContent,
          actions: Array.from(document.querySelectorAll('.detail-actions a')).map(a => ({ text: a.textContent.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href'), target: a.target, rel: a.rel })),
          stack: Array.from(document.querySelectorAll('.detail-stack .chip')).map(c => c.textContent.trim()),
          overview: document.querySelectorAll('.detail-body > p').length, challenges: document.querySelectorAll('.challenge').length, improves: document.querySelectorAll('.improve-list li').length,
          nav: Array.from(document.querySelectorAll('.detail-nav a')).map(a => ({ href: a.getAttribute('href'), text: a.textContent.trim() })),
          coverOk: cover.complete && cover.naturalWidth > 0, coverAlt: cover.alt,
          h1Count: Array.from(document.querySelectorAll('h1')).filter(h => h.getClientRects().length > 0).length, active: Array.from(document.querySelectorAll('[aria-current="location"]')).map(a => a.getAttribute('data-nav')),
          placeholders: document.querySelectorAll('#detail-view .placeholder').length, scrollY: window.scrollY, cta: q('.detail-cta').getAttribute('href'), footerVisible: !!q('.site-footer') && getComputedStyle(q('.site-footer')).display !== 'none'
        };
      });
      check(`project ${p.slug}: detail view shown, home hidden`, d.homeHidden && d.homeDisplay === 'none' && !d.detailHidden, d);
      check(`project ${p.slug}: title + meta updated`, d.title === p.title + ' — Shahadat Himel' && d.meta.length > 30, d);
      check(`project ${p.slug}: h1 text + focused + scroll top`, d.h1 === p.title && d.h1Focus && d.h1Tab === '-1' && d.h1Count === 1 && d.scrollY === 0, d);
      check(`project ${p.slug}: action links`, d.actions.length === 2 && d.actions[0].href === p.liveUrl && d.actions[0].text.startsWith(p.liveLabel) && d.actions[1].href === p.repoUrl && d.actions.every(a => a.target === '_blank' && /noopener/.test(a.rel)), d.actions);
      check(`project ${p.slug}: stack chips`, p.stack.every(s => d.stack.includes(s)) && (!p.proof || d.stack.includes(p.proof)), d.stack);
      check(`project ${p.slug}: overview/challenges/improvements`, d.overview === 2 && d.challenges === 3 && d.improves === 3, d);
      const idx = PROJECTS.findIndex(x => x.slug === p.slug);
      const prev = PROJECTS[(idx + PROJECTS.length - 1) % PROJECTS.length].slug;
      const next = PROJECTS[(idx + 1) % PROJECTS.length].slug;
      check(`project ${p.slug}: prev/next links`, d.nav[0].href === '#/work/' + prev && d.nav[1].href === '#/work/' + next && d.nav[2].href === '#work', d.nav);
      check(`project ${p.slug}: cover loaded w/ alt`, d.coverOk && d.coverAlt.length > 20, { ok: d.coverOk, alt: d.coverAlt });
      check(`project ${p.slug}: nav Work active, no placeholders`, d.active.includes('work') && d.placeholders === 0 && d.cta === '#contact', d);
      check(`project ${p.slug}: footer stays visible`, d.footerVisible, d);
    }
    for (const p of POSTS) {
      await direct(page, BASE + '#/writing/' + p.slug);
      const d = await page.evaluate(() => {
        const q = s => document.querySelector(s);
        const body = q('.post-body');
        const h1 = q('#detail-view h1');
        return {
          homeHidden: q('#home-view').hidden, detailHidden: q('#detail-view').hidden, title: document.title, meta: q('meta[name=description]').content,
          h1: h1.textContent, h1Focus: document.activeElement === h1, metaLine: q('.post-head .post-meta').textContent.replace(/\s+/g, ' ').trim(),
          summary: q('.detail-summary').textContent,
          paras: body.querySelectorAll('p').length, h2s: body.querySelectorAll('h2').length, codes: body.querySelectorAll('.code-block').length, lists: body.querySelectorAll('ul').length,
          placeholders: body.querySelectorAll('.placeholder').length, rawBackticks: body.textContent.includes('`'), rawBrackets: (() => { const c = body.cloneNode(true); c.querySelectorAll('.placeholder, code, pre').forEach(n => n.remove()); return /\[[^\]]+\]/.test(c.textContent); })(),
          nav: Array.from(document.querySelectorAll('.detail-nav a')).map(a => ({ href: a.getAttribute('href'), text: a.textContent.trim() })),
          active: Array.from(document.querySelectorAll('[aria-current="location"]')).map(a => a.getAttribute('data-nav')), scrollY: window.scrollY, h1Count: Array.from(document.querySelectorAll('h1')).filter(h => h.getClientRects().length > 0).length
        };
      });
      const other = POSTS[(POSTS.findIndex(x => x.slug === p.slug) + 1) % POSTS.length];
      check(`post ${p.slug}: view + title/meta + focus`, d.homeHidden && !d.detailHidden && d.title === p.title + ' — Shahadat Himel' && d.meta.length > 30 && d.h1 === p.title && d.h1Focus && d.h1Count === 1 && d.scrollY === 0, d);
      check(`post ${p.slug}: meta line + content structure`, d.metaLine.includes('Dec 2026') && d.metaLine.includes(p.readTime) && d.paras >= 8 && d.h2s === 4 && d.codes === p.codes && d.lists === p.lists, d);
      check(`post ${p.slug}: no placeholders, no raw markdown`, d.placeholders === 0 && !d.rawBackticks && !d.rawBrackets, d);
      check(`post ${p.slug}: next essay + active Writing`, d.nav[0].href === '#/writing/' + other.slug && d.nav[1].href === '#writing' && d.active.includes('writing'), d.nav);
    }
    // 404 routes
    for (const bad of ['#/work/nope', '#/writing/nope', '#/whatever', '#/work/', '#/work/%E0%A4%A', '#/']) {
      await direct(page, BASE + bad);
      const nf = await page.evaluate(() => ({ hidden: document.querySelector('#detail-view').hidden, h1: document.querySelector('#detail-view h1') ? document.querySelector('#detail-view h1').textContent : '', title: document.title, focus: document.activeElement === document.querySelector('#detail-view h1'), home: document.querySelector('#home-view').hidden, btn: document.querySelector('#detail-view .btn') ? document.querySelector('#detail-view .btn').getAttribute('href') : '', active: document.querySelectorAll('[aria-current="location"]').length }));
      check(`404: ${bad}`, !nf.hidden && nf.home && nf.h1 === 'Nothing here.' && nf.title === 'Page not found — Shahadat Himel' && nf.focus && nf.btn === '#top' && nf.active === 0, nf);
    }
    // 404 back home
    await direct(page, BASE + '#/nope');
    await page.locator('#detail-view .btn').click();
    await settleScroll(page);
    const backHome = await page.evaluate(() => ({ homeHidden: document.querySelector('#home-view').hidden, detailHidden: document.querySelector('#detail-view').hidden, hash: location.hash, y: window.scrollY, title: document.title, focus: document.activeElement.id }));
    check('404: Back home restores home, resets title', !backHome.homeHidden && backHome.detailHidden && backHome.hash === '#top' && backHome.y === 0 && backHome.title === 'Shahadat Himel — Full-Stack Software Engineer' && backHome.focus === 'main', backHome);
    check('router: no console errors on detail/essay/404 routes', errors.length === 0, errors);
    await context.close();
  }

  /* ================= NAVIGATION FLOWS ================= */
  {
    const { context, page, errors } = await open(browser);
    await page.goto(BASE, { waitUntil: 'networkidle' });
    // home scroll -> card -> back restore + focus
    const card = page.locator('.project-card').first();
    await card.scrollIntoViewIfNeeded();
    await settleScroll(page);
    await page.waitForTimeout(1750); // let 1.15s reveals + 270ms sibling stagger settle
    const before = await page.evaluate(() => window.scrollY);
    await card.click();
    await page.waitForTimeout(300);
    const opened = await page.evaluate(() => ({ hash: location.hash, detail: !document.querySelector('#detail-view').hidden, y: window.scrollY, h1focus: document.activeElement === document.querySelector('#detail-view h1') }));
    check('flow: card click opens detail at top', opened.hash === '#/work/opencode-efficient-agent' && opened.detail && opened.y === 0 && opened.h1focus && before > 200, { before, opened });
    await page.goBack();
    await settleScroll(page);
    const restored = await page.evaluate(() => ({ hash: location.hash, home: !document.querySelector('#home-view').hidden, detailHidden: document.querySelector('#detail-view').hidden, y: window.scrollY, focus: document.activeElement.className, href: document.activeElement.getAttribute && document.activeElement.getAttribute('href'), title: document.title }));
    check('flow: browser Back restores home scroll and focus', restored.home && restored.detailHidden && restored.hash === '' && Math.abs(restored.y - before) <= 2 && restored.focus.includes('project-card') && restored.href === '#/work/opencode-efficient-agent' && restored.title === 'Shahadat Himel — Full-Stack Software Engineer', { before, restored });
    // keyboard Enter on card
    await page.locator('.project-card').nth(1).focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    check('flow: keyboard Enter opens focused project card', await page.evaluate(() => location.hash === '#/work/crowdpass-api' && document.querySelector('#detail-view h1').textContent === 'CrowdPass API'));
    // cross-view section link from detail
    await page.locator('.nav-desktop [data-nav="skills"]').click();
    await settleScroll(page);
    const skills = await page.evaluate(() => ({ home: !document.querySelector('#home-view').hidden, hash: location.hash, top: Math.round(document.getElementById('skills').getBoundingClientRect().top), focus: document.activeElement.id, active: Array.from(document.querySelectorAll('[aria-current="location"]')).map(a => a.getAttribute('data-nav')) }));
    check('flow: header section link from detail returns home + scrolls + focuses heading', skills.home && skills.hash === '#skills' && Math.abs(skills.top - 64) <= 6 && skills.focus === 'skills-title' && skills.active.includes('skills'), skills);
    // detail CTA to contact from another project
    await page.locator('.project-card').nth(0).click();
    await page.waitForTimeout(250);
    await page.locator('.detail-cta').click();
    await settleScroll(page);
    const contact = await page.evaluate(() => ({ home: !document.querySelector('#home-view').hidden, hash: location.hash, top: Math.round(document.getElementById('contact').getBoundingClientRect().top), focus: document.activeElement.id, maxed: window.scrollY >= document.documentElement.scrollHeight - window.innerHeight - 1 }));
    check('flow: detail CTA returns home to contact', contact.home && contact.hash === '#contact' && ((Math.abs(contact.top - 64) <= 6) || (contact.maxed && contact.top > 64)) && contact.focus === 'contact-title', contact);
    // prev/next from detail
    await page.locator('.project-card').nth(0).click();
    await page.waitForTimeout(250);
    await page.locator('.detail-nav a').nth(1).click();
    await page.waitForTimeout(300);
    const next = await page.evaluate(() => ({ hash: location.hash, h1: document.querySelector('#detail-view h1').textContent, y: window.scrollY, focus: document.activeElement === document.querySelector('#detail-view h1'), title: document.title }));
    check('flow: next project link updates detail + meta', next.hash === '#/work/crowdpass-api' && next.h1 === 'CrowdPass API' && next.y === 0 && next.focus && next.title.startsWith('CrowdPass API'), next);
    // wordmark from detail
    await page.locator('.wordmark').click();
    await settleScroll(page);
    const top = await page.evaluate(() => ({ hash: location.hash, home: !document.querySelector('#home-view').hidden, y: window.scrollY, focus: document.activeElement.id, detailHidden: document.querySelector('#detail-view').hidden }));
    check('flow: wordmark from detail returns home top', top.home && top.hash === '#top' && top.y === 0 && top.focus === 'main' && top.detailHidden, top);
    // writing rows -> essay -> next essay -> all writing
    await page.locator('.post-row').first().click();
    await page.waitForTimeout(250);
    const essay = await page.evaluate(() => ({ hash: location.hash, h1: document.querySelector('#detail-view h1').textContent, focus: document.activeElement === document.querySelector('#detail-view h1') }));
    check('flow: writing row opens essay', essay.hash === '#/writing/what-70000-installs-taught-me' && essay.h1.startsWith('What 70,000 installs') && essay.focus, essay);
    await page.locator('.detail-nav a').first().click();
    await page.waitForTimeout(250);
    const essay2 = await page.evaluate(() => ({ hash: location.hash, h1: document.querySelector('#detail-view h1').textContent, focus: document.activeElement === document.querySelector('#detail-view h1') }));
    check('flow: next essay link works', essay2.hash === '#/writing/no-silent-paid-fallback' && essay2.h1.startsWith('Why my coding agent') && essay2.focus, essay2);
    await page.locator('.detail-nav a').nth(1).click();
    await settleScroll(page);
    const writing = await page.evaluate(() => ({ hash: location.hash, home: !document.querySelector('#home-view').hidden, top: Math.round(document.getElementById('writing').getBoundingClientRect().top), focus: document.activeElement.id }));
    check('flow: back to all writing lands at #writing', writing.home && writing.hash === '#writing' && Math.abs(writing.top - 64) <= 6 && writing.focus === 'writing-title', writing);
    // keyboard Enter on post row
    await page.locator('.post-row').nth(1).focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(250);
    check('flow: keyboard Enter opens focused essay', await page.evaluate(() => location.hash === '#/writing/no-silent-paid-fallback' && !document.querySelector('#detail-view').hidden));
    // back button
    await page.goBack();
    await settleScroll(page);
    check('flow: browser Back from essay returns home', await page.evaluate(() => !document.querySelector('#home-view').hidden && document.querySelector('#detail-view').hidden));
    check('flow: no errors', errors.length === 0, errors);
    await context.close();
  }

  /* ================= COPY EMAIL + SKIP LINK ================= */
  {
    const { context, page, errors } = await open(browser, { permissions: ['clipboard-read', 'clipboard-write'] });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.locator('#contact').scrollIntoViewIfNeeded();
    const copyBtn = page.locator('.copy-btn');
    await copyBtn.click();
    await page.waitForTimeout(150);
    const copied = await page.evaluate(async () => ({ status: document.querySelector('#copy-status').textContent, visible: document.querySelector('#copy-status').classList.contains('is-visible'), btnClass: document.querySelector('.copy-btn').classList.contains('is-copied'), label: document.querySelector('.copy-btn').getAttribute('aria-label'), clip: await navigator.clipboard.readText() }));
    check('copy: writes email + shows Copied state', copied.status === 'Copied' && copied.visible && copied.btnClass && copied.label === 'Email address copied' && copied.clip === 'dev.himel.0@gmail.com', copied);
    await page.waitForTimeout(2100);
    const reset = await page.evaluate(() => ({ status: document.querySelector('#copy-status').textContent, visible: document.querySelector('#copy-status').classList.contains('is-visible'), btnClass: document.querySelector('.copy-btn').classList.contains('is-copied'), label: document.querySelector('.copy-btn').getAttribute('aria-label') }));
    check('copy: state resets after 2s', reset.status === '' && !reset.visible && !reset.btnClass && reset.label === 'Copy email address', reset);
    // skip link keyboard on home
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.keyboard.press('Tab');
    await page.waitForTimeout(220);
    const firstFocus = await page.evaluate(() => ({ cls: document.activeElement.className, text: document.activeElement.textContent.trim() }));
    check('skip: first Tab focuses skip link', firstFocus.cls.includes('skip-link'), firstFocus);
    const beforeSkip = await page.evaluate(() => ({ hash: location.hash, visibleBox: (() => { const r = document.querySelector('.skip-link').getBoundingClientRect(); return { top: Math.round(r.top), h: Math.round(r.height) }; })() }));
    check('skip: becomes visible on focus', beforeSkip.visibleBox.top >= 0 && beforeSkip.visibleBox.h >= 30, beforeSkip);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
    const skipped = await page.evaluate(() => ({ active: document.activeElement.id, hash: location.hash, home: !document.querySelector('#home-view').hidden }));
    check('skip: Enter focuses main without view change', skipped.active === 'main' && skipped.home && skipped.hash === '', skipped);
    // skip link on detail
    await direct(page, BASE + '#/work/dev-xcg');
    await page.locator('.skip-link').focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(150);
    const skipDetail = await page.evaluate(() => ({ active: document.activeElement.id, detailVisible: !document.querySelector('#detail-view').hidden, homeHidden: document.querySelector('#home-view').hidden, hash: location.hash }));
    check('skip: on detail focuses main and keeps detail view', skipDetail.active === 'main' && skipDetail.detailVisible && skipDetail.homeHidden && skipDetail.hash === '#/work/dev-xcg', skipDetail);
    check('copy/skip: no errors', errors.length === 0, errors);
    await context.close();
  }

  /* ================= DETAIL MOBILE OVERFLOW + SCREENSHOTS ================= */
  {
    const { context, page, errors } = await open(browser, { viewport: { width: 375, height: 812 } });
    await direct(page, BASE + '#/work/remove-console-log');
    const dp = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, focus: document.activeElement === document.querySelector('#detail-view h1') }));
    check('detail mobile 375: no overflow, h1 focused', dp.sw <= dp.iw && dp.focus, dp);
    await page.screenshot({ path: '/tmp/opencode/test/shot-detail-project-375.png', fullPage: true });
    await direct(page, BASE + '#/writing/what-70000-installs-taught-me');
    const ep = await page.evaluate(() => {
      const blocks = Array.from(document.querySelectorAll('.code-block')).map(b => ({ cw: b.clientWidth, sw: b.scrollWidth, fits: b.scrollWidth <= b.clientWidth + 1 }));
      return { sw: document.documentElement.scrollWidth, iw: innerWidth, blocks };
    });
    check('essay mobile 375: no page overflow, code scrolls inside', ep.sw <= ep.iw, ep);
    await page.screenshot({ path: '/tmp/opencode/test/shot-detail-essay-375.png', fullPage: true });
    await direct(page, BASE + '#/nope');
    const nf = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, focus: document.activeElement === document.querySelector('#detail-view h1') }));
    check('404 mobile 375: no overflow, focused', nf.sw <= nf.iw && nf.focus, nf);
    await page.screenshot({ path: '/tmp/opencode/test/shot-404-375.png', fullPage: true });
    check('detail mobile: no errors', errors.length === 0, errors);
    await context.close();
  }
  {
    const { context, page, errors } = await open(browser, { viewport: { width: 1280, height: 800 } });
    await direct(page, BASE + '#/work/opencode-efficient-agent');
    await page.screenshot({ path: '/tmp/opencode/test/shot-detail-project-1280.png', fullPage: true });
    await direct(page, BASE + '#/nope');
    await page.screenshot({ path: '/tmp/opencode/test/shot-404-1280.png', fullPage: true });
    check('detail desktop: no errors', errors.length === 0, errors);
    await context.close();
  }

  await browser.close();
  const failed = results.filter(r => !r.ok);
  console.log(`\nWORKFLOW/ROUTER QA: ${results.length - failed.length}/${results.length} passed`);
  if (failed.length) { console.log('FAILED:'); failed.forEach(f => console.log('-', f.name, JSON.stringify(f.detail))); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
