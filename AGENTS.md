# AGENTS.md

Static personal portfolio for Shahadat Himel. Plain HTML + CSS + vanilla
JavaScript — **no framework, no runtime build step, no third-party requests on
load**. Motion and Lenis are vendored as classic scripts
(`js/vendor/motion.js`, `js/vendor/lenis.js`, rebuilt only by dev tooling with
`npm run vendor:build`). Deployed by GitHub Pages from
`main`: https://dev-himel-0o0.github.io/portfolio-v0/ (pushing `main` deploys;
wait ~1 min, then re-check the live URL).

## Map (read this before editing)

- `index.html` — the one page. Contains: `<head>` meta + 18 stylesheet links + an
  inline theme script (FOUC guard — keep it inline) + JSON-LD; then header, home
  sections (`#work`, `#experience`, `#skills`, `#writing`, `#workflow`, `#about`,
  `#video`, `#contact`), footer, and `<script src>` tags at the end of `<body>`.
- `css/01..18-*.css` — one file per stylesheet section. **Numbers = cascade
  order; never reorder the links.** `01-tokens.css` holds every color/spacing
  variable; `17-responsive.css` holds the media queries; `18-reduced-motion.css`
  the motion overrides.
- `js/` — classic scripts sharing globals, loaded in order at the end of `<body>`:
  `vendor/motion.js` (window.Motion, generated) → `vendor/lenis.js`
  (window.Lenis, generated) → `utils.js` → `ui-motion.js` (Motion manager +
  ripple feedback) → `ui-scroll.js` (Lenis smooth-scroll controller + scroll
  helpers) → `data-site.js` (PROFILE, VIDEO) → `data-projects.js` (PROJECTS) →
  `data-skills.js` (skill/project evidence) → `data-posts.js` (POSTS) →
  `data-workflow.js` (LOOP) → `ui-core.js` → `ui-workflow.js` → `ui-video.js` →
  `ui-skills.js` → `ui-router.js` → `main.js` (init calls). **No ES modules** —
  the site must keep working when opened over `file://`. Never hand-edit
  `js/vendor/motion.js` or `js/vendor/lenis.js`; rebuild them from
  `tools/motion-entry.js` / `tools/lenis-entry.js` with `npm run vendor:build`.
- `assets/` — `portrait.webp` (hero + MP4 poster + OG source), `og-cover.png`,
  `favicon.svg`, `Shahadat_Himel_Resume.pdf`, `fonts/`, `projects/` covers
  (webp used by the site + svg sources), and `skills/` local technology logos.
- `tests/` — Playwright QA suites (see below). `tools/` — OG/cover render script
  (`node tools/render-assets.js`) + `og-cover.svg`/`og-portrait.png` sources,
  plus `motion-entry.js` and `lenis-entry.js` (the vendored bundle entries).
- Root `package.json` — dev-only tooling for tests, asset rendering, and the
  Motion/Lenis vendor bundles (`esbuild` + `motion` + `lenis`). The site itself
  has zero runtime dependencies and no deploy-time build step.

## Where common edits go

| Change                          | File                                      |
| ------------------------------- | ----------------------------------------- |
| Section copy (hero, about, ...) | that `<section>` in `index.html`          |
| Contact email / GitHub URL      | `js/data-site.js` (`PROFILE`)             |
| Video resume source             | `js/data-site.js` (`VIDEO`)               |
| Add/edit a project              | `js/data-projects.js`                     |
| Skills and project evidence     | `js/data-skills.js` + `index.html`        |
| Skill explorer interaction      | `js/ui-skills.js`                         |
| Add/edit an essay              | `js/data-posts.js`                        |
| Workflow ledger gates/receipts  | `js/data-workflow.js`                     |
| Colors, spacing, type           | `css/01-tokens.css`                       |
| One section's styling           | `css/NN-<section>.css`                    |
| Responsive rules                | `css/17-responsive.css`                   |
| Motion / animations             | `js/ui-motion.js` + `js/ui-*.js` (rebuild `js/vendor/motion.js` via `npm run vendor:build` if `tools/motion-entry.js` changes) |
| Smooth scrolling (Lenis)        | `js/ui-scroll.js` (rebuild `js/vendor/lenis.js` via `npm run vendor:build` if `tools/lenis-entry.js` changes) |
| Detail pages (work/writing/404) | templates in `js/ui-router.js`            |

## Hard rules

- **Never commit or push without explicit permission.** Do not run `git commit`,
  `git push`, or any command that rewrites or publishes history unless the user
  explicitly asks for that command in the current request. Being asked to
  implement changes, finishing code, or passing tests is never permission to
  commit or push. Leave all changes uncommitted for review.
- **Monochrome only** — neutral grays, black, white. No hues anywhere;
  `tests/qa-monochrome.js` checks computed styles and image pixels.
- Light-first theming: keep `#ffffff` light `theme-color` meta, the dark toggle,
  and `prefers-reduced-motion` support working.
- No third-party requests on load. YouTube loads only after an explicit click
  (click-to-load `youtube-nocookie.com` embed; keep `referrerpolicy` — it
  avoids YouTube error 153).
- Never edit `assets/Shahadat_Himel_Resume.pdf`.
- No fabricated metrics or placeholder content; every workflow receipt must
  link a real, pinned, publicly reachable file.
- Keep interactions/reveals subtle: drive JS animations through Motion
  (`js/ui-motion.js` helpers) using its shared curves — `MOTION_EASE` /
  `--ease` for ripple feedback, loader fade, ledger stages, disclosure, and
  menu close, `MOTION_REVEAL_EASE` for 0.65s hero and 0.8s section slide-up
  reveals (70ms sibling stagger capped at 210ms), `MOTION_SCROLL_EASE` for
  eased anchor/ledger scrolls (and Lenis programmatic scrolls via
  `motionCubicBezier(MOTION_SCROLL_EASE)`), `MOTION_WHEEL_EASE` for Lenis
  wheel scrolling, and `MOTION_VIEW_EASE` for menu, theme, and page
  transitions — keep the radius tokens, and preserve the
  `prefers-reduced-motion` override (Motion paths must skip in JS and jump to
  end states; CSS handles focus and small state transitions).
- Smooth scrolling is Lenis (`js/vendor/lenis.js`, controlled by
  `js/ui-scroll.js`) over native scroll; wheel input uses a fixed 0.7s
  duration on `MOTION_WHEEL_EASE` (a gentle ease-out, not an exponential lerp
  tail). Skip Lenis entirely under reduced motion, and route programmatic
  scrolling through the
  `ui-scroll.js` helpers (`scrollToY`, `scrollInstant`, `scrollToElementInstant`)
  so Lenis stays in sync with route changes and layout shifts.
- Buttons, links, and disclosure summaries have no CSS `:hover` rules and
  never translate, scale, or shift their layout box. Hovering expands a white
  monochrome ripple (`.ripple-ink`, `mix-blend-mode: difference`) clipped
  inside the host, inverting the control beneath it: black buttons read white
  with black text, while white buttons and links read black with white text.
  Muted labels lift to `--ink` while hosting the ripple so inversion resolves
  cleanly; clicking/activating reverses that ripple, and leaving reverses it
  too. Media art (video portrait, project covers) stays layered above the ink
  while card chrome and text invert, and the video poster's copy and portrait
  use even horizontal spacing with container-scaled sizes. CSS owns focus,
  selected, and copied states.
- Gate reveal playback on the page loader (`portfolio:loader-done`) so the hero
  and other in-view elements animate after the overlay clears; keep reduced
  motion and no-JS states immediately visible.
- Keep Prettier formatting (HTML uses `--single-attribute-per-line`).
- Don't hand-edit generated binaries (`assets/og-cover.png`,
  `assets/projects/*.webp`) — regenerate with `tools/render-assets.js` +
  ImageMagick instead.

## Verify before pushing (all must pass)

```bash
npm install                 # once; dev tooling only
python3 -m http.server 4173 # from the repo root, in the background
npx html-validate --config tests/htmlvalidate.json index.html
node --check js/*.js
node tests/qa-core.js
node tests/qa-integration.js
node tests/qa-workflow.js
node tests/qa-monochrome.js
node tests/qa-motion.js
node tests/qa-visual.js      # writes screenshots to /tmp/opencode/test/ — review them
```

To re-check the live site after a deploy, copy a suite and change its `BASE`
const to `https://dev-himel-0o0.github.io/portfolio-v0/` (and pin `ROOT` to
this checkout). Expect 147 + 58 + 155 + 82 + 98 = 540 checks to pass.
