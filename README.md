# portfolio-v0

Personal portfolio for **Shahadat Himel**, AI-Native Full-Stack Software Engineer — a text-first, single-file site with a small data-driven layer for project details, essays, and an interactive build-workflow ledger.

**Live preview:** https://dev-himel-0o0.github.io/portfolio-v0/

## What's inside

- One self-contained `index.html` — inline CSS and vanilla JavaScript, no build step, no framework, and no external requests on load.
- Local `assets/` — self-hosted JetBrains Mono (SIL OFL), monochrome portrait, resume PDF, favicon, Open Graph cover, and illustrated project covers (WebP + editable SVG sources).
- Sections: hero, selected work, **How I Ship with AI** (interactive seven-gate ledger with real receipts from `opencode-efficient-agent` and `remove-console-log`), about, video resume, experience & education, skills, writing, and contact.
- Hash-routed detail views inside the same file:
  - `#/work/<slug>` — project overview, stack, live/source links, challenges, and next improvements.
  - `#/writing/<slug>` — full essays built from structured content blocks.
  - Unknown routes render an in-page 404.
- Monochrome light and dark themes — neutral grays only, pure black ink in light mode and off-white on charcoal in dark mode, no accent hue (saved in `localStorage`, respects `prefers-color-scheme`). Keyboard-accessible mobile menu, scrollspy, copy-email button, and reduced-motion support.
- Minimal monochrome page loader (wordmark + hairline progress, theme-aware, load-driven with a hard failsafe) and subtle fade/lift transitions on router view changes — both skipped or calmed under `prefers-reduced-motion`, and the loader stays hidden without JavaScript.
- Video resume is configured as a click-to-load, privacy-enhanced YouTube embed (`youtube-nocookie.com`). The iframe is only created after the visitor presses play. The embed explicitly sends the page origin as its referrer (avoiding YouTube error 153 when a browser's default referrer policy is restrictive), includes a direct “Watch on YouTube” link, and opens YouTube directly when the file is viewed over `file://`.

## Project layout

```
index.html                  # the whole site
assets/
  Shahadat_Himel_Resume.pdf
  portrait.webp
  favicon.svg
  og-cover.png
  fonts/jetbrains-mono-latin-var.woff2
  fonts/OFL.txt
  projects/*.webp           # rendered covers used by the site
  projects/*.svg            # editable cover sources
.nojekyll                   # serve assets as-is on GitHub Pages
```

## Preview locally

```bash
python3 -m http.server 4173
# open http://127.0.0.1:4173/
```

Any static server works. Hash routes do not need server rewrites.

## Editing content

Everything editable lives inside `index.html`, near the top of the closing `<script>`:

- `PROFILE` — email and GitHub URL.
- `VIDEO` — currently set to the YouTube video resume. Set `type` to `"youtube"` or `"mp4"` with a matching `url`. YouTube links play through a click-to-load privacy-enhanced embed with an explicit referrer policy; MP4 paths use the native player with the portrait as poster. Leave `url` empty to show the static poster.
- `PROJECTS` — project cards and detail views (title, category, summary, cover, stack, links, overview, challenges, improvements).
- `POSTS` — essays as blocks: `p`, `h2`, `code`, `list`, `note`. Inline `` `code` `` becomes `<code>`.
- `LOOP` — the seven-gate How I Ship with AI ledger (stage copy, agent/owner moves, and pinned GitHub receipts).

Static home copy (hero, about, experience, contact, footer) lives in the HTML above the script. Contact details, experience dates, and education are final for this submission. The resume PDF at `assets/Shahadat_Himel_Resume.pdf` is a one-page A4 PDF kept in sync with the site content.
