# Shahadat Himel — Portfolio

A professional portfolio for **Shahadat Himel**, a full-stack software engineer based in Dhaka, Bangladesh.

The site presents selected production work, engineering experience, technical skills, writing, a video resume, and a transparent view of how I use AI coding agents—without turning the process into the headline.

**Live portfolio:** https://dev-himel-0o0.github.io/portfolio-v0/

[View the portfolio](https://dev-himel-0o0.github.io/portfolio-v0/) · [Resume](assets/Shahadat_Himel_Resume.pdf) · [GitHub](https://github.com/dev-himel-0o0) · [LinkedIn](https://www.linkedin.com/in/dev-himel/)

## What this portfolio showcases

- **Full-stack engineering:** production software, REST APIs, databases, developer tools, and maintainable frontend architecture.
- **Selected work:** four project case studies covering AI routing, event ticketing, a VS Code extension, and a developer CLI.
- **Technical depth:** TypeScript, Express, PostgreSQL, Node.js, JavaScript, VS Code APIs, testing, and delivery workflows.
- **Human, auditable process:** a seven-gate workflow ledger with pinned public commits and repository receipts.
- **Professional context:** work history, education, technical skills, essays, video resume, and direct contact options.

## Selected projects

| Project | Built for | Core stack | Links |
| --- | --- | --- | --- |
| [OpenCode Efficient Agent](https://github.com/dev-himel-0o0/opencode-efficient-agent) | Free-model routing for OpenCode | TypeScript, Node.js, OpenCode, npm | [npm](https://www.npmjs.com/package/opencode-efficient-agent) · [Source](https://github.com/dev-himel-0o0/opencode-efficient-agent) |
| [CrowdPass API](https://github.com/dev-himel-0o0/eventhive-api) | Community event and seat-based ticket booking | TypeScript, Express 5, PostgreSQL, Neon | [Live API](https://eventhive-api-indol.vercel.app/) · [Source](https://github.com/dev-himel-0o0/eventhive-api) |
| [Remove Console Log](https://github.com/dev-himel-0o0/remove-console-log) | Safe, syntax-aware cleanup in VS Code | JavaScript, Babel Parser, VS Code API, Mocha | [Marketplace](https://marketplace.visualstudio.com/items?itemName=c0der-himel.remove-console-log) · [Source](https://github.com/dev-himel-0o0/remove-console-log) |
| [dev-xcg](https://github.com/dev-himel-0o0/dev-xcg) | Typed Express module scaffolding | TypeScript, Node.js, npm | [npm](https://www.npmjs.com/package/dev-xcg) · [Source](https://github.com/dev-himel-0o0/dev-xcg) |

## Product and interface features

- Proof-first section order: work, experience, skills, writing, workflow, about, video, and contact.
- Light-first monochrome design with a persistent dark theme.
- Keyboard-accessible mobile navigation, scrollspy, skip link, focus states, and reduced-motion support.
- Lenis-smoothed wheel scrolling and Motion-eased anchor and ledger scrolling, loader-gated hero and slide-up section reveals (0.9s hero lead, 1.15s section cadence), full-page circular theme spread, animated mobile menu, page transitions, and monochrome ripple feedback on buttons, links, and disclosure summaries (hover expands white difference-blended ink that inverts the control beneath it—black buttons read white with black text, white buttons and links read black with white text—while the video portrait and project covers stay untouched, and click, keyboard activation, or pointer leave reverses it without moving or scaling the host) powered by locally vendored Motion and Lenis bundles.
- Hash-based project and essay routes with browser Back support and an in-page 404 view.
- Interactive seven-gate workflow ledger with keyboard tabs and pinned public evidence.
- Click-to-load YouTube resume through `youtube-nocookie.com`—no third-party media loads on arrival.
- Copy-email action, downloadable resume, social links, and a progress-based Back to top control.

## Tech stack

- **Markup:** semantic HTML5
- **Styles:** CSS custom properties, 18 fixed-cascade stylesheets, responsive layouts
- **Behavior:** vanilla JavaScript with classic scripts—no framework or runtime dependencies; Motion and Lenis are vendored locally as classic scripts (`js/vendor/motion.js`, `js/vendor/lenis.js`)
- **Testing:** Playwright Core, HTML validation, visual QA, and repository-specific content checks
- **Hosting:** GitHub Pages

The site is intentionally dependency-free at runtime and works as a static page, including through hash routes and `file://` browsing.

## Project structure

```text
index.html                  Single page, section markup, metadata, and JSON-LD
css/                        18 cascade-ordered stylesheets
  01-tokens.css             Palette and shared design tokens
  02-base.css               Reset and document defaults
  03-components.css         Shared controls and elements
  04..15-*.css              Header through footer sections
  16-detail.css             Project, essay, and 404 views
  17-responsive.css         Responsive adaptations
  18-reduced-motion.css     Reduced-motion overrides
js/
  data-site.js              Profile and video configuration
  data-projects.js          Projects and project detail content
  data-posts.js             Essays and essay detail content
  data-workflow.js          Seven-gate workflow ledger
  ui-motion.js              Motion helpers + delegated ripple feedback for controls
  ui-scroll.js              Lenis smooth-scroll controller + scroll helpers
  ui-*.js                   Theme, navigation, video, workflow, and routing behavior
  vendor/motion.js          Generated classic-script Motion bundle (esbuild IIFE)
  vendor/lenis.js           Generated classic-script Lenis bundle (esbuild IIFE)
  main.js                   Page initialization
assets/                     Portrait, resume, fonts, favicon, OG image, project covers
tests/                      HTML, content, integration, router, monochrome, motion, and visual QA
tools/                      Social-cover rendering tools, source artwork, and Motion/Lenis bundle entries
```

## Run locally

**Prerequisites:** Node.js and Python 3.

```bash
npm install
npm run serve
```

Open http://127.0.0.1:4173/.

Any static server works. Hash routes require no rewrite rules.

## Quality checks

Start the local server, then run:

```bash
npm run validate:html
npm run qa:core
npm run qa:integration
npm run qa:workflow
npm run qa:monochrome
npm run qa:motion
npm run qa:visual
```

Or run the complete suite:

```bash
npm run qa
```

Visual screenshots are written to `/tmp/opencode/test/` and should be reviewed after changes.

## Maintaining content

- **Page copy:** edit the matching section in `index.html`.
- **Contact and video:** edit `PROFILE` and `VIDEO` in `js/data-site.js`.
- **Projects:** edit `PROJECTS` in `js/data-projects.js`.
- **Essays:** edit `POSTS` in `js/data-posts.js`.
- **Workflow receipts:** edit `LOOP` in `js/data-workflow.js`.
- **Colors, spacing, and type:** edit `css/01-tokens.css` and the relevant section stylesheet.
- **Responsive behavior:** edit `css/17-responsive.css`.
- **Vendored bundles:** edit `tools/motion-entry.js` or `tools/lenis-entry.js` if the site needs another Motion or Lenis API, then run `npm run vendor:build` to regenerate `js/vendor/motion.js` and `js/vendor/lenis.js`.
- **Design and product context:** keep `DESIGN.md`, `PRODUCT.md`, and `AGENTS.md` in sync with significant changes.

## Asset and content rules

- Monochrome only: neutral grays, black, and white.
- No third-party requests on load; YouTube loads only after explicit user action.
- No fabricated metrics, testimonials, or placeholder copy.
- Workflow claims must link to real public and pinned evidence.
- Keep the final resume PDF unchanged: `assets/Shahadat_Himel_Resume.pdf`.
- Do not hand-edit generated images; use `npm run render:assets` and ImageMagick tooling.

## Deployment

The site is deployed by GitHub Pages from `main`:

https://dev-himel-0o0.github.io/portfolio-v0/

Pushes to `main` trigger deployment. After a deployment, allow roughly one minute for the live site to update before re-running QA against the public URL.

## Contact

- Email: [dev.himel.0@gmail.com](mailto:dev.himel.0@gmail.com)
- GitHub: https://github.com/dev-himel-0o0
- LinkedIn: https://www.linkedin.com/in/dev-himel/
- Location: Dhaka, Bangladesh

For repository-specific implementation guidance, see [AGENTS.md](AGENTS.md).
