# portfolio-v0

Personal portfolio for **Shahadat Himel**, Full-Stack Software Engineer — a text-first, single-file site with a small data-driven layer for project details, essays, and an interactive model-routing demo.

**Live preview:** https://dev-himel-0o0.github.io/portfolio-v0/

## What's inside

- One self-contained `index.html` — inline CSS and vanilla JavaScript, no build step, no framework, and no external requests on load.
- Local `assets/` — self-hosted JetBrains Mono (SIL OFL), monochrome portrait, resume PDF, favicon, Open Graph cover, and illustrated project covers (WebP + editable SVG sources).
- Sections: hero, selected work, **The Routing Room** (interactive illustration of the OpenCode Efficient Agent routing rules), about, video resume, experience & education, skills, writing, and contact.
- Hash-routed detail views inside the same file:
  - `#/work/<slug>` — project overview, stack, live/source links, challenges, and next improvements.
  - `#/writing/<slug>` — full essays built from structured content blocks.
  - Unknown routes render an in-page 404.
- Monochrome light and dark themes — neutral grays only, pure black ink in light mode and off-white on charcoal in dark mode, no accent hue (saved in `localStorage`, respects `prefers-color-scheme`). Keyboard-accessible mobile menu, scrollspy, copy-email button, and reduced-motion support.
- Minimal monochrome page loader (wordmark + hairline progress, theme-aware, load-driven with a hard failsafe) and subtle fade/lift transitions on router view changes — both skipped or calmed under `prefers-reduced-motion`, and the loader stays hidden without JavaScript.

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
- `VIDEO` — leave `url` empty to show the "Coming soon" poster. When the video is ready, set it to either:
  - `{ type: "youtube", url: "https://www.youtube.com/watch?v=VIDEO_ID", title: "Video resume — Shahadat Himel" }` (click-to-load privacy-enhanced embed), or
  - `{ type: "mp4", url: "assets/video-resume.mp4", title: "Video resume — Shahadat Himel" }`.
- `PROJECTS` — project cards and detail views (title, category, summary, cover, stack, links, overview, challenges, improvements).
- `POSTS` — essays as blocks: `p`, `h2`, `code`, `list`, `note`. Inline `` `code` `` becomes `<code>`.
- `MODELS` / `SCENARIOS` — illustrative Routing Room catalog and prompt scenarios.

Static home copy (hero, about, experience, contact, footer) lives in the HTML above the script. Placeholder spans use the `.placeholder` class; inert placeholder pills use `.is-placeholder`.

## Still to supply before final submission

Search `index.html` for `Placeholder —` and the `.placeholder` class. The preview intentionally leaves these visible:

- Phone and WhatsApp numbers; confirmed email; LinkedIn URL (hero, contact, footer).
- TechnoNext start/end dates; degree name, education dates, and completion status.
- About origin story, three hobbies, and a short personality line.
- Personal moments in the essays — three `[Add ...]` prompts in *What 70,000 installs taught me…* and one in *Why my coding agent isn't allowed to pick a paid model*.
- Real video resume (then update `VIDEO` and remove the poster note).
- Updated resume PDF — the current `assets/Shahadat_Himel_Resume.pdf` still contains internal placeholder text.
- Confirm the project name **CrowdPass API** (the repo/live host are EventHive).

After the content pass, remove unused placeholder markup/styles and re-run a placeholder audit before considering the site final.
