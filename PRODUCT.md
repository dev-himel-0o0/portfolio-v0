# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary:** Technical recruiters and hiring managers evaluating Shahadat Himel for full-stack engineering roles; engineering teams looking for full-stack developers; developers interested in his open-source projects and AI engineering work.
- **Situation:** Visitors arrive to judge professional identity and credibility, inspect real shipped work, review experience and technical depth, and decide whether to reach out.
- **Jobs to be done:** Understand who Shahadat is and what he builds, explore selected projects, writing, skills, experience, and video resume, then download the resume or make contact.

## Product Purpose

Personal developer portfolio for Shahadat Himel, a full-stack software engineer based in Dhaka, Bangladesh (UTC+6). It presents his professional identity, selected projects, experience and education, technical skills, writing, AI-assisted shipping workflow, background, video resume, and contact details in one place.

Success means communicating professional identity clearly, showcasing projects, technical expertise, and experience, demonstrating the ability to build real-world software, and making it easy for visitors to explore the work and get in touch.

## Positioning

Full-stack software engineer who ships reliable web software and developer tools in TypeScript and PostgreSQL — with AI-assisted agent workflows as supporting proof rather than the headline. Reliability is evidenced by shipped open-source tools, strict types, real tests, owner review between draft and production, and workflow receipts pinned to real public commits.

## Operating Context

- Public static site deployed by GitHub Pages from `main`: https://dev-himel-0o0.github.io/portfolio-v0/ (pushes to `main` deploy; live checks follow after roughly one minute).
- One HTML page with in-page hash routes for project and essay detail views (`#/work/<slug>`, `#/writing/<slug>`, and an in-page 404 for unknown `#/...` paths).
- Plain HTML, CSS, and vanilla JavaScript loaded as classic scripts; no framework, no build step, works over `file://`, and all load-time assets are same-origin.
- Evaluated through the resume PDF, YouTube video resume, live project links (npm, VS Code Marketplace, live API), GitHub repositories, essays, and pinned workflow receipts.
- Maintained with dev-only tooling: Playwright QA suites in `tests/`, `html-validate`, and an asset rendering script in `tools/`.

## Capabilities and Constraints

- **Sections and routes:** single home page ordered `#top`, `#work`, `#experience`, `#skills`, `#writing`, `#workflow`, `#about`, `#video`, `#contact`; detail views for four projects and three essays; in-page 404.
- **Interactive behavior:** light/dark theme toggle persisted in `localStorage` and honoring `prefers-color-scheme`; keyboard-accessible mobile menu grouped into Proof, Process & background, and Connect; scrollspy; copy-email button with live status; reduced-motion support; page loader hidden without JavaScript; click-to-load video resume; seven-gate workflow ledger with tabs grouped into Plan/Build/Release phases and pinned receipts; back-to-top progress ring; no button/link CSS hover rules—monochrome difference-blended ripple feedback expands on hover (inverting black buttons to white with black text, and white buttons and links to black with white text, while the video portrait and project covers stay untouched) and reverses on click, keyboard activation, or pointer leave, with controls never moving or scaling.
- **Content model:** `PROFILE` and `VIDEO` in `js/data-site.js`; `PROJECTS` in `js/data-projects.js`; `POSTS` in `js/data-posts.js`; `LOOP` in `js/data-workflow.js`; static section copy in `index.html`; colors/spacing/type tokens in `css/01-tokens.css`; section styles in `css/02..18-*.css` in fixed cascade order; classic scripts loaded in order at the end of `<body>`.
- **Technical constraints:** zero runtime dependencies; no ES modules; no third-party requests on load. YouTube loads only after an explicit click via `youtube-nocookie.com`, preserving `referrerpolicy` to avoid YouTube error 153.
- **Content and asset constraints:** never edit `assets/Shahadat_Himel_Resume.pdf`; no fabricated metrics or placeholder content; every workflow receipt must link a real, pinned, publicly reachable file; do not hand-edit generated binaries (`assets/og-cover.png`, `assets/projects/*.webp`) — regenerate with `tools/render-assets.js` and ImageMagick.
- **Change constraints:** preserve all existing content, project information, links, and functionality; do not invent professional achievements or change factual information; improve the existing site rather than unnecessarily rebuilding everything.
- **Not present / not confirmed:** no analytics, CMS, contact form, user accounts, or backend. No testimonials, press mentions, or standalone case studies exist in the repository; do not fabricate them.

## Brand Commitments

- **Name and role:** Shahadat Himel — full-stack software engineer; portfolio voice is plain-spoken, honest about unknowns, curious, and focused on dependable software over cleverness.
- **Monochrome visual direction:** white, black, and neutral grays only; no hues anywhere (checked by `tests/qa-monochrome.js`).
- **Feel and craft:** editorial, minimal, sophisticated, and technically distinctive — strong typography, intentional whitespace, precise alignment, and clear visual hierarchy.
- **Avoid:** generic AI-generated aesthetics, excessive cards, unnecessary gradients, and decorative animations.
- **Theming:** light-first with `#ffffff` theme color, a dark toggle, and reduced-motion support.
- **Formatting and quality:** keep Prettier formatting (`--single-attribute-per-line` for HTML) and keep the QA suites and HTML validation passing.

## Evidence on Hand

- **Projects (`js/data-projects.js`):**
  - OpenCode Efficient Agent — AI developer tool; npm: https://www.npmjs.com/package/opencode-efficient-agent; repo: https://github.com/dev-himel-0o0/opencode-efficient-agent; stack: TypeScript, Node.js, OpenCode, npm.
  - CrowdPass API (EventHive API) — backend/ticketing; live API: https://eventhive-api-indol.vercel.app/; repo: https://github.com/dev-himel-0o0/eventhive-api; stack: TypeScript, Express 5, PostgreSQL, Neon.
  - Remove Console Log — VS Code extension; Marketplace: https://marketplace.visualstudio.com/items?itemName=c0der-himel.remove-console-log; repo: https://github.com/dev-himel-0o0/remove-console-log; stated milestone: 70K+ installs; stack: JavaScript, Babel Parser, VS Code API, Mocha.
  - dev-xcg — developer CLI; npm: https://www.npmjs.com/package/dev-xcg; repo: https://github.com/dev-himel-0o0/dev-xcg; stack: TypeScript, Node.js, npm.
  - Covers: `assets/projects/opencode-efficient-agent.webp`, `crowdpass-api.webp`, `remove-console-log.webp`, `dev-xcg.webp`.
- **Writing (`js/data-posts.js`, all dated Dec 2026):**
  - “What 70,000 installs taught me about building tools people keep”
  - “Why my coding agent isn’t allowed to pick a paid model”
  - “From my first programming class to my first internship”
- **Workflow receipts (`js/data-workflow.js`):** seven gates — Frame, Context, Generate, Test, Review, Ship, Maintain — linked to pinned public files and commits in `opencode-efficient-agent` (`16dac42`) and `remove-console-log` (`33ff263`).
- **Video resume:** https://www.youtube.com/watch?v=_Y8b5sBj6Zc (`VIDEO` in `js/data-site.js`).
- **Resume:** `assets/Shahadat_Himel_Resume.pdf` (final for this submission — do not edit).
- **Other assets:** `assets/portrait.webp` (hero, video poster, OG source), `assets/og-cover.png`, `assets/favicon.svg`, `assets/fonts/jetbrains-mono-latin-var.woff2`.
- **Experience and education shown on site:** Software Engineer at TechnoNext, Dhaka (Mar 2022 – Jul 2026); Software Engineering Intern at DHEO (Aug – Oct 2021); B.Sc. in Computer Science & Engineering, University of Asia Pacific (2015 – 2019).
- **Figures displayed on site:** 4+ years production software; 160k+ VS Code installs / downloads across VS Code tools; 2 npm packages; 70K+ installs for Remove Console Log.
- **Contact:** dev.himel.0@gmail.com; +880 1600-601199 (phone and WhatsApp); https://github.com/dev-himel-0o0; https://www.linkedin.com/in/dev-himel/.
- **Absences to respect:** no testimonials, press coverage, independent benchmarks, or client logos in the repository.

## Product Principles

1. **Lead with full-stack engineering proof.** Present the work, experience, and shipped software first; AI-native workflow is supporting evidence, not the headline.
2. **Preserve truth and existing work.** Keep all existing content, project information, links, and functionality accurate; never invent achievements or alter facts.
3. **Make evaluation effortless.** Help recruiters, hiring managers, engineering teams, and developers quickly understand fit, explore the work, and reach out or download the resume.
4. **Show receipts for reliability.** Back claims with real public tools, tests, and pinned workflow evidence rather than adjectives.
5. **Improve, don’t churn.** Evolve the existing site deliberately instead of rebuilding it unnecessarily.

## Accessibility & Inclusion

No formal WCAG audit or certification is claimed; preserve the repository’s current bar — semantic landmarks, a skip link to `#main`, keyboard-accessible mobile menu (Escape closes and returns focus), accessible names for controls and meaningful image alternatives, 4.5:1 contrast for key text token pairs, touch targets of at least 44px on mobile controls, `prefers-reduced-motion` support, and light/dark themes honoring system preference.
