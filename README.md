# portfolio-v0

Personal portfolio for **Shahadat Himel**, AI-Native Full-Stack Software
Engineer — a monochrome, dependency-free static site: plain HTML, CSS, and
vanilla JavaScript served as-is. No framework, no build step.

**Live:** https://dev-himel-0o0.github.io/portfolio-v0/

## Structure

```
index.html                  # the single page: head meta, header, home sections, footer
css/                        # 18 stylesheets; numbers = cascade order (never reorder)
  01-tokens.css             # font + light/dark design tokens (the only place for colors)
  02-base.css               # reset & base elements
  03-components.css         # buttons, chips, forms, shared pieces
  04..15-*.css              # one file per section (header, hero, work, workflow, about,
                            #   video, experience, skills, writing, contact, footer)
  16-detail.css             # project/essay/404 detail views
  17-responsive.css         # media queries for all sections
  18-reduced-motion.css     # prefers-reduced-motion overrides
js/                         # plain scripts, loaded in order at the end of <body>
  utils.js                  # shared helpers ($, $$, esc, fmt, prefersReduced)
  data-site.js              # PROFILE + VIDEO config
  data-projects.js          # PROJECTS (cards + detail views)
  data-posts.js             # POSTS (essays)
  data-workflow.js          # LOOP (seven-gate "How I Ship with AI" ledger)
  ui-core.js                # loader, reveals, theme, menu, scrollspy, copy email
  ui-workflow.js            # ledger interactions
  ui-video.js               # click-to-load video resume
  ui-router.js              # hash router + detail page templates
  main.js                   # init calls (loaded last)
assets/                     # portrait, OG cover, favicon, resume PDF, fonts, project covers
tests/                      # Playwright QA suites + html-validate config
tools/                      # OG/cover render script + SVG sources
AGENTS.md                   # concise guide for AI coding agents working in this repo
```

## How the page works

- One HTML page. `#/work/<slug>`, `#/writing/<slug>`, and unknown `#/...`
  routes render detail views in-page via `js/ui-router.js` (in-page 404).
- Content is data-driven: `PROJECTS`, `POSTS`, and `LOOP` in `js/data-*.js`
  drive the cards, detail pages, and the interactive **How I Ship with AI**
  ledger with pinned GitHub receipts.
- Monochrome light/dark themes (saved in `localStorage`, respects
  `prefers-color-scheme`), keyboard-accessible mobile menu, scrollspy,
  copy-email button, reduced-motion support, and a minimal page loader that
  stays hidden without JavaScript.
- The video resume is a click-to-load, privacy-enhanced `youtube-nocookie.com`
  embed: the iframe is created only after pressing play, and it sends the page
  origin as referrer (avoiding YouTube error 153 under strict referrer
  policies). Set `VIDEO` in `js/data-site.js` to switch to an MP4 or a static
  poster.
- All CSS, JS, fonts, and images are same-origin files; nothing third-party
  loads until you press play.

## Preview locally

```bash
python3 -m http.server 4173
# open http://127.0.0.1:4173/
```

Any static server works. Hash routes need no server rewrites.

## Editing content

- Static section copy (hero, about, experience, contact, footer) → the
  matching `<section>` in `index.html`.
- `PROFILE` (email, GitHub) and `VIDEO` → `js/data-site.js`.
- Projects → `js/data-projects.js`; essays → `js/data-posts.js` (block types:
  `p`, `h2`, `code`, `list`, `note`; `` `inline code` `` becomes `<code>`).
- Workflow ledger gates → `js/data-workflow.js`.
- Colors/spacing/type → `css/01-tokens.css` (neutral grays only).
- One section's styling → `css/NN-<section>.css`; breakpoints →
  `css/17-responsive.css`.

The resume PDF at `assets/Shahadat_Himel_Resume.pdf` is final for this
submission — do not edit it.

## QA

`npm install` once, then with the local server running:

```bash
node tests/qa-core.js
node tests/qa-integration.js
node tests/qa-workflow.js
node tests/qa-monochrome.js
node tests/qa-motion.js
node tests/qa-visual.js
npx html-validate --config tests/htmlvalidate.json index.html
```

Working in this repo with an AI agent? Have it read `AGENTS.md` first.
