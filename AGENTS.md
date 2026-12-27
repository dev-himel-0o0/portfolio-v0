# AGENTS.md

Static personal portfolio for Shahadat Himel. Plain HTML + CSS + vanilla
JavaScript — **no framework, no build step, no third-party requests on load**.
Deployed by GitHub Pages from `main`: https://dev-himel-0o0.github.io/portfolio-v0/
(pushing `main` deploys; wait ~1 min, then re-check the live URL).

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
  `utils.js` → `data-site.js` (PROFILE, VIDEO) → `data-projects.js` (PROJECTS) →
  `data-posts.js` (POSTS) → `data-workflow.js` (LOOP) → `ui-core.js` →
  `ui-workflow.js` → `ui-video.js` → `ui-router.js` → `main.js` (init calls).
  **No ES modules** — the site must keep working when opened over `file://`.
- `assets/` — `portrait.webp` (hero + MP4 poster + OG source), `og-cover.png`,
  `favicon.svg`, `Shahadat_Himel_Resume.pdf`, `fonts/`, `projects/` covers
  (webp used by the site + svg sources).
- `tests/` — Playwright QA suites (see below). `tools/` — OG/cover render script
  (`node tools/render-assets.js`) + `og-cover.svg`/`og-portrait.png` sources.
- Root `package.json` — dev-only tooling for tests/tools. The site itself has
  zero dependencies.

## Where common edits go

| Change                          | File                                      |
| ------------------------------- | ----------------------------------------- |
| Section copy (hero, about, ...) | that `<section>` in `index.html`          |
| Contact email / GitHub URL      | `js/data-site.js` (`PROFILE`)             |
| Video resume source             | `js/data-site.js` (`VIDEO`)               |
| Add/edit a project              | `js/data-projects.js`                     |
| Add/edit an essay              | `js/data-posts.js`                        |
| Workflow ledger gates/receipts  | `js/data-workflow.js`                     |
| Colors, spacing, type           | `css/01-tokens.css`                       |
| One section's styling           | `css/NN-<section>.css`                    |
| Responsive rules                | `css/17-responsive.css`                   |
| Motion / animations             | `css/18-reduced-motion.css` + `js/ui-*.js`|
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
- Keep interactions/reveals subtle: use the shared `--ease` token, the radius
  tokens, and preserve the `prefers-reduced-motion` override.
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
this checkout). Expect 145 + 54 + 155 + 82 + 37 = 473 checks to pass.
