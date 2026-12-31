---
name: Shahadat Himel Portfolio
description: Monochrome, single-typeface portfolio for a full-stack software engineer.
colors:
  bg: "#ffffff"
  surface: "#f0f0f0"
  card: "#ffffff"
  ink: "#000000"
  muted: "#5f5f5f"
  line: "#e0e0e0"
  line-strong: "#c4c4c4"
  accent: "#111111"
  accent-soft: "#e8e8e8"
  header-bg: "rgba(255, 255, 255, 0.72)"
  dot: "rgba(0, 0, 0, 0.08)"
typography:
  display:
    fontFamily: 'JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace'
    fontSize: "clamp(2rem, 5vw, 2.85rem)"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.035em"
  headline:
    fontFamily: 'JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace'
    fontSize: "clamp(1.65rem, 3.2vw, 2.15rem)"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  title:
    fontFamily: 'JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace'
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-0.015em"
  body:
    fontFamily: 'JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace'
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.7
    letterSpacing: "0em"
  label:
    fontFamily: 'JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace'
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.7
    letterSpacing: "0.09em"
rounded:
  pill: "999px"
  xl: "24px"
  lg: "20px"
  md: "16px"
  sm: "12px"
  xs: "8px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  "2xl": "32px"
  gutter: "20px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.bg}"
    rounded: "{rounded.pill}"
    padding: "0 18px"
    height: "40px"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 18px"
    height: "40px"
  button-icon:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    size: "36px"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "4px 11px"
  chip-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.pill}"
    padding: "4px 11px"
  project-card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "12px"
  post-card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "24px"
  workflow-step:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "18px"
  skill-card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "18px"
  loop-tab:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.sm}"
    padding: "8px 10px"
  loop-tab-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.bg}"
  loop-receipt:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
  site-header:
    backgroundColor: "{colors.header-bg}"
    textColor: "{colors.ink}"
    height: "64px"
  video-frame:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
  back-to-top:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    size: "52px"
---

# Design System: Shahadat Himel Portfolio

## Overview

**Creative North Star: "The Proof Ledger"**

This site is a monochrome engineering ledger: a working document where every claim sits beside its evidence and every section is ruled like an entry in a well-kept notebook. Black ink sits on white paper, a single monospace voice speaks throughout, and navigation, work, writing, and workflow all obey the same quiet grid. It treats the portfolio as a technical dossier a recruiter can audit in under a minute — clear enough to skim, precise enough to trust.

The system earns its sophistication through restraint, not decoration: a strict grayscale ramp, hairline dividers, six rounded-corner steps, and generous vertical breathing room do the structural work; 600-weight headings, tight negative tracking on display type, and wide tracking on 13px uppercase labels set the hierarchy. Light is the default sheet, with a complete dark inversion that swaps paper and ink without renaming a single semantic token. The seven-gate "How I Ship with AI" ledger is the signature moment where the ledger metaphor becomes interactive proof, with pinned receipts one tab away.

It deliberately rejects the visual habits named in the product brief — generic AI-generated aesthetics (colorful gradients, stacked glass panels, icon-card marketing grids), excessive cards, unnecessary gradients, and decorative animations — with one functional exception: the sticky navigation bar uses a transparent blurred-glass ground so scrolling content passes beneath it. Interaction stays functional: a monochrome difference-blended ripple that expands on hover, inverts the control beneath it, and reverses on click or leave, clipped inside the control, plus a short reveal and a small family of shared easing curves — and no CSS `:hover` rules, movement, or scaling of the host.

**Key Characteristics:**

- **One voice:** self-hosted variable JetBrains Mono (400–700) carries display, body, and labels.
- **No hue anywhere:** white, black, and neutral grays only; every token flips cleanly under `data-theme="dark"`.
- **Ruled structure:** 1px `--line` hairlines separate rows, card feet, and ledger receipts.
- **Ledger rhythm:** sections breathe at `clamp(56px, 9vw, 96px)` inside a 1080px column shared with the 64px sticky glass header.
- **Glass navigation:** a 64px sticky header with a transparent ground and 20px backdrop blur; once scrolled it adds a 72% page-tone veil and bottom hairline.
- **Pill controls, tonal cards:** six-step radius family from `8px` to `999px`; flat tonal layering instead of shadows.
- **Quiet motion, shared curves:** Motion drives every JS animation: `MOTION_EASE` (`cubic-bezier(0.22, 0.61, 0.36, 1)`) for hover ripples, loader fade, ledger stages, disclosure, and menu close; `MOTION_REVEAL_EASE` (`cubic-bezier(0.22, 0.61, 0.36, 1)`) for 0.65s hero and 0.8s section slide-up reveals, with the hero's reveal held until the loader clears; `MOTION_SCROLL_EASE` (`cubic-bezier(0.45, 0, 0.55, 1)`) for eased anchor and ledger scrolling; `MOTION_WHEEL_EASE` (`cubic-bezier(0.25, 0.46, 0.45, 0.92)`) for Lenis wheel momentum; and `MOTION_VIEW_EASE` (`cubic-bezier(0.22, 1, 0.36, 1)`) for menu open, theme spread, and page transitions. Lenis adds fluid wheel scrolling over native scroll (`duration: 0.7` on `MOTION_WHEEL_EASE`), leaving sticky positioning, scrollbars, scrollspy, reveals, touch, and keyboard scrolling untouched. CSS keeps focus, selected, and copied state transitions plus the skip-link and copy-status feedback fades. Controls have no CSS `:hover` rules and never move or scale; hover color inversion comes from the clipped ripple ink. All motion, including Lenis, is fully disabled under reduced motion.
- **Receipts as interface:** the interactive seven-gate ledger with tabs, AI-versus-owner moves, and pinned public evidence.

## Colors

A pure grayscale palette — literal white paper and black ink with a tight neutral ramp — that inverts to a matching dark sheet. The frontmatter records the light-first canonical values from `css/01-tokens.css`; every token flips under `:root[data-theme="dark"]`.

### Primary

- **Action Ink** (#111111, `--accent`): active navigation, focus rings, form/step marker dots, the hero role dash, bullet markers, copy-success border and text, and small attention accents. In dark theme it flips to #f5f5f5 and #ffffff.

### Neutral

- **Paper** (#ffffff, `--bg`): page ground and inverted text on solid-ink controls; dark #111111.
- **Mist** (#f0f0f0, `--surface`): recessed code and icon tiles, keyboard-focus card grounds, and ledger/video fields; dark #191919.
- **Card** (#ffffff, `--card`): card and panel faces resting on surfaces; dark #1e1e1e.
- **Ink** (#000000, `--ink`): body copy, headings, primary button ground, icon strokes; dark #f5f5f5.
- **Muted Copy** (#5f5f5f, `--muted`): secondary copy, eyebrows, metadata, inactive navigation, labels, and descriptions; dark #a3a3a3.
- **Hairline** (#e0e0e0, `--line`): section, row, card, and receipt borders, list dividers, and progress tracks; dark #2b2b2b.
- **Hairline Strong** (#c4c4c4, `--line-strong`): outline-button borders, emphasized dividers, receipts, and quote rules; dark #464646.
- **Accent Soft** (#e8e8e8, `--accent-soft`): text-selection background and subtle inverted states; dark #2a2a2a.
- **Header Veil** (rgba(255, 255, 255, 0.72), `--header-bg`): translucent sticky-header ground once the page is scrolled, layered over the header's 20px `--header-blur`; at the top the header is transparent and the blur alone frosts content passing beneath it. Dark rgba(17, 17, 17, 0.72).
- **Dot Grid** (rgba(0, 0, 0, 0.08), `--dot`): 1px radial dots on a 20px grid inside the ledger panel and video frame; dark rgba(255, 255, 255, 0.08).

### Named Rules

**The Monochrome Rule.** Every color must be neutral gray (R = G = B), including focus states, ripple ink, text selection, and generated assets; `tests/qa-monochrome.js` audits CSS declarations, inline styles, JS templates, the favicon, and rendered pixels. Emphasis comes from weight, scale, and tonal steps, never hue.

**The Token Ledger Rule.** Every color enters through a custom property declared in `css/01-tokens.css` and mirrored under `:root[data-theme="dark"]`; section stylesheets never hard-code a gray, and `#ffffff` stays the light `theme-color` default.

## Typography

**Display / Body / Label-Mono Fonts:** JetBrains Mono (self-hosted variable latin WOFF2, weights 400–700, `font-display: swap`) with `ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace` fallback. One family carries every role; the monospace voice reads like a terminal or specification sheet rather than a decorative accent, leaning on tight negative tracking for large headings and open positive tracking for small uppercase labels.

### Hierarchy

- **Display** (600, `clamp(2rem, 5vw, 2.85rem)`, line-height 1.08, tracking -0.035em): the hero name only, with no kicker line above it.
- **Headline** (600, `clamp(1.65rem, 3.2vw, 2.15rem)`, line-height 1.2, tracking -0.025em): section titles; detail-page h1 steps up to `clamp(1.95rem, 4.5vw, 2.65rem)` at 1.15 line-height and -0.03em tracking, and the ledger stage title uses 22px at 1.3/-0.02em. Headings balance with `text-wrap: balance`.
- **Title** (600, 20px, line-height 1.4, tracking -0.015em; essay titles `clamp(19px, 1.8vw, 22px)`; experience roles 19px; sub-heads 16–22px): project cards, essays, experience entries, skills, and workflow steps.
- **Body** (400, 16px, line-height 1.7; muted summaries 14–16px at 1.55–1.75; essay prose 17px/1.8; detail prose 16px/1.75): running copy with `text-wrap: pretty`, capped at measures of 52–68ch.
- **Label** (600, 13px, line-height 1.7, tracking 0.09em, uppercase): eyebrows, card metadata, facts, contact labels, and block titles; chip text runs 13px/1.5 and chapter numerals 13px/700 at 0.06em in the accent color. Proof numbers step up to 26px at 600 weight with -0.025em tracking.

### Named Rules

**The One Voice Rule.** JetBrains Mono is the only family on the page, self-hosted with `font-display: swap`; no second typeface and no third-party font requests. Hierarchy comes from weight (400–600), size, and tracking alone.

**The Tight-Headline Rule.** Headings tighten as they grow (-0.015em at 20px, -0.025em at section scale, -0.035em at hero scale) while 13px uppercase labels open to 0.08–0.09em; body text stays at normal tracking.

## Layout

The page lives in a centered 1080px content column (`min(100% - 40px, var(--content-max))`, tightening to 16px side gutters below 720px) shared with the sticky-header inner rail so the wordmark, navigation, and every section align to the same edges. A sticky 64px header anchors navigation, and every home section uses `clamp(56px, 9vw, 96px)` vertical padding with a 64px scroll margin and no section divider hairline. Density is calm and scannable: 13–14px labels and 14–16px summaries sit inside generous card padding, while primary actions stay 40px tall (44px on coarse pointers).

The hero opens on a two-column grid — a vertically centered, left-aligned copy block on the left beside a square portrait on the right that fills the full width of its column with a 24px radius — separated by `clamp(28px, 5vw, 56px)`; below 720px the grid stacks with the image leading on top (4:3, square below 480px) and the left-aligned copy following below. Section headers pair a numbered eyebrow and title on the left with an optional text link on the right. Selected work is a two-column grid (26px row gap, 20px column gap); workflow steps are four columns (two at 820px, one at 479px); writing is three columns (two at 999px, one at 719px); skills sit in two columns; facts and contact details form two-column ruled tables with a center divider; video uses a 1.5fr/1fr split; the ledger splits into a 240px rail and a fluid stage. Advancing with Next gate lands the ledger panel top under the sticky header while keeping focus on the selected gate tab.

Reading measures are capped in `ch`: introductions and subheads at 60ch, card summaries at 52ch, detail summaries at 64ch, and experience bullets, essays, and project detail bodies at 68ch. The concise About narrative uses the full 1080px content column. Spacing follows a 4px rhythm (recurring steps of 4, 8, 12, 16, 20, 24, 32px; 20px content gutter; 12px project-card padding, 18px skill and workflow padding, 24px essay padding, 32px video gap, 40px work-grid top margin).

Responsive shifts happen at 1175px (footer groups pack left to clear the fixed back-to-top), 1099px (desktop nav tightens), 999px (desktop nav and header resume collapse into the mobile menu), 820px (workflow steps to two columns, the ledger rail becomes a horizontal scroll strip, video stacks with the container-scaled poster), 719px (16px gutters, single-column work/skills/facts/contact, image-first stacked hero with 4:3 portrait, stacked experience rows), 519px (column footer), 479px (single-column steps, full-width primary hero CTA, square image-first hero portrait, compact hero spacing, stacked detail actions, 200px minimum video-frame height with 14px poster padding), and 359px (tighter hero spacing so the primary resume action stays above the fold on small phones). Coarse pointers raise button, icon-button, social, and ledger-tab targets to 44px. The z-index ladder is back-to-top 50, header 60, detail view 80, skip link 100, page loader 200.

## Elevation & Depth

The system is deliberately flat, closer to a printed ledger than a layered interface. Depth is expressed through three tonal planes — page (`--bg`) → recessed surface (`--surface`) → card face (`--card`) — plus 1px hairlines and a monochrome hover ripple clipped inside controls that inverts the pixels beneath it. Cards and buttons never shift, scale, or gain a shadow; the only atmosphere comes from the sticky header's transparent 20px backdrop blur (adding a 72% page-tone veil once scrolled) and a 1px dot grid (`--dot` at 20px spacing) inside the ledger panel and video frame.

**Shadow Vocabulary**

- **Menu veil** (`--shadow-menu`: `0 18px 36px -24px rgba(0, 0, 0, 0.35)` light, `0 18px 36px -28px rgba(0, 0, 0, 0.8)` dark): the mobile dropdown panel only.

**The Flat Sheet Rule.** Panels, cards, buttons, and inputs never cast shadows; hierarchy comes from tonal steps, 1px borders (`--line`, `--line-strong`), and a clipped monochrome ripple that expands on hover, inverts the control beneath it, and reverses on click or leave, with no position shifts or scaling. The single `--shadow-menu` shadow exists only to separate the mobile dropdown from the page it covers.

## Shapes

Corners follow a six-step token scale whose shape signals scale: pill (`999px`) for every control and round badge; extra-large (`24px`) for portraits; large (`20px`) for essay cards and the video frame; medium (`16px`) for project cards, skill cards, workflow steps, the ledger panel, and detail covers; small (`12px`) for project covers, ledger tabs/moves/receipts, code blocks, and skill-icon tiles; extra-small (`8px`) for inline code chips, gate labels, and the right edge of post notes. True circles mark status dots, numbered counters, play buttons, copy buttons, and the back-to-top ring; ruled tables (facts, contact) stay square with no radius.

Borders are 1px by default: `--line` for structural hairlines and resting controls, `--line-strong` for interactive edges, emphasized dividers, receipts, and quote rules. Dashed `--line-strong` borders distinguish AI-drafted or exploratory items (ghost chips, the ledger's AI move box) from owner-approved solid ones. A 2px solid accent bar marks the left rules of quotes and post notes. Links never carry text underlines; their state is expressed through color and border/fill changes on focus or selection, plus a clipped difference-blended ripple that expands on hover, turns the link ground black with white text, and reverses on click or leave — never CSS `:hover` rules, movement, or scaling. Media is clipped with `overflow: hidden` in fixed ratios — 8:5 project covers, 16:9 video frame, 1:1 desktop portrait, 4:3 stacked portrait (square below 480px) — and controls never mix radii inside one button.

## Components

### Buttons

Quiet pill controls with a precise, tactile response. The base button is an inline-flex label (15px/500, line-height 1) with an 8px icon gap, 40px minimum height, 0 18px padding, a 1px transparent border, 16px inline SVG icons, and pill corners. **Primary** fills with `--ink` and text `--bg`; **outline** is transparent with a `--line-strong` border; **small** drops to 34px tall, 0 14px padding, and 14px text (header Resume); **icon** is a 36px transparent circle with a `--line` border (theme toggle, mobile menu). No button has CSS `:hover` rules, and nothing translates or scales; hovering expands the shared white `.ripple-ink` clipped inside the control, clicking or leaving reverses it while its box stays fixed, and keyboard activation plays a centered reverse ripple. The ink uses `mix-blend-mode: difference`, so it inverts the control beneath it: black primary buttons read white with black text, while white outlined buttons read black with white text. Muted labels lift to `--ink` while hosting the ripple so inversion resolves to clean black/white text. All inherit the global focus ring (2px `--accent`, 3px offset), and coarse pointers raise buttons to 44px.

### Chips

Compact outlined pills for stacks, status, and exploratory skills: 1px `--line` border, transparent ground, pill radius, 4px 11px padding, 13px/1.5 ink text, and an optional 13px `--muted` inline icon; rows wrap with 6px gaps. The ghost variant uses a dashed `--line` border and `--muted` text for "currently exploring" tags that are not claimed as production experience.

### Header & Navigation

A 64px sticky bar with a transparent ground and a 20px backdrop blur (`--header-blur`, with `saturate(180%)`) so content under it reads as frosted glass; once scrolled it adds the translucent 72% `--header-bg` veil (white in light, #111 in dark) and fades in its bottom hairline. Transparent header controls gain an opaque `--bg` ground while hosting a ripple so difference blending resolves cleanly inside the header stacking context. The 16px/600 wordmark sits left; desktop navigation is a short primary set of five links (Work, Experience, Skills, Writing, Contact) at 14px/500 `--muted`, 36px height with 0 10px padding, staying ink for the current section (`aria-current="location"`). The right cluster holds the small primary Resume button and 36px icon buttons for theme and (below 1000px) the mobile menu. The theme toggle spreads the incoming theme from its own center with a 0.72s circular `Motion.animateView` view transition, rotating/scaling the toggle snapshots as it crosses; `.theme-switching` suppresses CSS transitions during the spread and a fallback 0.22s CSS crossfade (`.theme-anim`) covers browsers without View Transitions. Below 1000px the mobile menu is a full-width dropdown panel on `--bg` with `--shadow-menu`, grouping all eight sections under three 13px uppercase muted headings (Proof, Process & background, Connect) with 46px hairline-separated 16px links, muted 13px index numbers, and a full-width primary CTA; it slides down and fades in over 0.38s on `MOTION_VIEW_EASE`, closes upward over 0.26s with `.is-closing` blocking pointer interaction, and dismisses on link click, outside click, Escape (restoring focus), or resize past 1000px (instant hide).

### Hero

An editorial opening spread: location line (14px muted with a 6px accent dot), display name, 18px/500 role line with a 16×2px accent dash, 60ch introduction, actions, and social pills. Social links are 36px pill outlines with official 15px GitHub, LinkedIn, and mail icons; like every control, they have no CSS `:hover` rules; hovering expands the shared difference-blended ripple (inverting the outline and label to a black pill with white text), and clicking or leaving reverses it. On desktop the square portrait is the subject, filling the right column at 24px corners while the copy is vertically centered and left-aligned in the left column. Below 720px the image moves on top at full width and the left-aligned copy follows beneath, keeping the primary resume action reachable on phones. The location, name, role, intro, actions, socials, and portrait are reveal elements; their slide-up/fade-in playback is gated on the loader finishing and runs on the slightly quicker 0.65s hero cadence so the staggered opening animation is visible rather than hidden behind the overlay.

### Project Cards

Two-column work cards: `--card` face, 1px `--line` border, 16px corners, 12px padding, and an 8:5 cover (12px corners) on `--surface`. Keyboard focus swaps the card to `--surface` with a `--line-strong` border; hover leaves the card layout and geometry unchanged while expanding the shared difference-blended ripple clipped inside it (inverting the card chrome and text while the cover art sits above the ink, untouched), and clicking or leaving reverses that ink with no scaling or positional shift. The body sits at 14px 0 4px so the cover and text share the same left edge; the title is 20px/600; meta is 13px/600 uppercase at 0.08em (`--muted`), with accent proof text on the right; the 16px/1.65 muted summary caps at 52ch; the footer is separated by a top hairline and pinned to the bottom of equal-height cards with auto top margin, 12px top padding, and 14px/500 text.

### Writing Cards

Essay cards arranged three columns on desktop: `--card` face, 1px `--line` border, 20px corners, 24px padding, and a 270px minimum height with the meta row pinned to the bottom. Keyboard focus swaps the card to `--surface` and a `--line-strong` border, and strengthens the 36px circular top-right arrow's border and ink; hover leaves the card layout and geometry unchanged while expanding the shared difference-blended ripple clipped inside it, and clicking or leaving reverses that ink with no scaling or positional shift. Category is a pill (4px 10px padding, 13px/600 uppercase, 0.07em tracking, muted); the title is `clamp(19px, 1.8vw, 22px)`/600; excerpt is 16px/1.65 muted at 52ch; meta is 14px muted.

### Workflow Steps & Signature Ledger

The "How I Ship with AI" section first shows four plain-language step tiles (4 columns, 12px gaps, 18px padding, 176px minimum height, `--card`, 1px `--line`, 16px corners), each with a 32×24 numbered pill (13px) and 16px/600 heading over 15px muted copy. A native `<details>` disclosure (16px corners, hairline border, `--card`) opens to the interactive ledger: a 16px-padded body containing the signature panel; Motion fades/lifts the body 6px over 0.3s and rotates its 30px chevron pill 180° over 0.3s (0.24s back on close), with `.is-open` keeping the open rotation after inline Motion styles clear.

The **ledger panel** is the site's signature component: 16px corners, 1px `--line`, `--surface` ground overlaid with the 20px `--dot` radial grid. Its top bar (12px 20px padding, uppercase 13px at 0.08em, muted) carries the path label and a legend pill reading "AGENT DRAFTS · I DECIDE" (owner word in ink). Below, a 240px rail (18px 14px padding, 4px gaps, right hairline, 78% surface tint) holds seven 42px-height tabs grouped under three `aria-hidden` uppercase phase labels (Plan, Build, Release; 13px/600 muted, hairline-separated on desktop, inline dividers on the horizontal mobile strip): 12px corners, 10px gaps, a 24px outlined number circle (13px/700), 15px/600 labels, muted at rest with no hover styling; the selected tab inverts to `--ink` ground with `--bg` text. The stage (22px 24px 24px padding, 82% surface tint) shows a gate kicker (13px/600 uppercase, 0.09em muted), 22px/600 title, a 2px `--line-strong` left-ruled point of view (15px/1.65 muted), and a two-column move grid: AI's move in a dashed `--line-strong` box with 55% card tint, the owner's move in a solid `--ink` box with `--card` fill and a filled 5px dot; both use a 5px outline dot marker and 13px/600 uppercase label. The receipt card (12px corners, `--line-strong` border, `--card`) has a 9px 14px head bar (72% surface tint) with uppercase 13px label and 14px ink links, a 15px body with 2px ink-ruled quote, 14px `--surface` code block, or arrow-bulleted points; the stage footer pairs an ink-on-bg "GATE" badge (1px 7px padding, 8px corners) with a 15px gate rule and a small outline Next button. A foot bar (12px 20px, top hairline, 86% surface tint) carries 14px, 60ch-max guidance and 14px ink repo links. Stage changes animate through Motion for 0.24s on `cubic-bezier(0.2, 0.7, 0.2, 1)` from translateY(5px); without JavaScript the rail hides and an ordered fallback list describes all seven gates.

### Skill Explorer & Evidence Panel

A two-column explorer (16px gap, 30px top margin) pairs ruled skill groups on the left with a sticky evidence panel (`top: 88px`) on the right. Each group has a 14px/600 muted title over a wrapping row of 14px outlined skill pills (6px 11px padding, 15px local logos, pressed pills inverted to ink/bg). The evidence panel is a `--card` face with 1px `--line`, 16px corners, and a `--surface` head bar carrying 13px labels; its body shows a 20px/600 selected-skill name with a 13px project count, followed by hairline-separated project rows with 16px/600 names, 14px muted descriptions, and a 14px arrow. An "exploring" row closes the section with 14px muted copy and dashed ghost chips.

### Video Resume Frame

A 1.5fr/1fr split (32px gap, vertically centered) pairs a 16:9 frame (20px corners, 1px `--line`, `--surface` ground, 20px dot grid) with a hairline-divided chapter list. The frame is an inline-size container, and the poster overlay distributes space evenly around and between its copy and portrait so the center gap never exceeds the outer margin: an accent 13px/600 uppercase kicker (`clamp(12px, 2.2cqw, 13px)`), `clamp(1.15rem, 5.1cqw, 1.85rem)` name, muted role (`clamp(13px, 2.4cqw, 15px)`), and a square `clamp(90px, 35cqw, 200px)` portrait at 24px corners. The portrait sits above the difference-blended ripple so hover inverts the card chrome and text without inverting the image. A `clamp(44px, 8.5cqw, 56px)` circular play button on `--card` with a `--line-strong` border sits bottom-center, using an inset focus ring (4px) and the shared difference-blended ripple (hover expands and inverts, click reverses). Chapters use 13px/700 accent numerals, 16px/600 titles, and 14px muted descriptions over hairline rows; the watch link is 14px muted.

### Detail Views

Project, essay, and 404 views reuse the 1080px `--content-max` column with `clamp(26px, 4vw, 40px)` top and `clamp(56px, 9vw, 96px)` bottom padding. A 14px muted top row pairs a muted back link with a `01 / 04` counter. The header caps at 780px with a display h1, 16px/1.7 muted summary (64ch), pill action buttons, and stack chips; the 8:5 cover has 16px corners and a hairline. Project bodies cap at 68ch with 22px/600 h2s, 16px/1.75 paragraphs, hairline-topped challenge rows, and accent-marked bullet lists; essays cap at 68ch with 17px/1.8 prose, 14px `--surface` code blocks with 12px corners, 8px-cornered inline code, and a 16px `--surface` note with a 2px accent left rule and 8px right corners. Footers sit under a hairline with 14px prev/next text links and a 14px contact CTA. Detail views scroll with the document through Lenis; when one slides out, a fixed `data-lenis-prevent` snapshot holds its scroll position and opts wheel input out during the transition. Detail views rise from translateY(100vh) while fading 0.72→1 over 0.68s on `MOTION_VIEW_EASE`; going back slides the detail down over 0.56s while the home view settles from translateY(12px) and 0.82 opacity over 0.62s. Detail-to-detail navigation re-enters the fresh view, rapid navigation settles on the latest route, and reduced motion swaps instantly.

### Contact, Footer & Utilities

The contact opener shows a large email link (`clamp(1.3rem, 3.4vw, 1.75rem)` / 500 / -0.02em) beside a 38px circular copy button (`--line-strong` border); a successful copy swaps the icon to a check, turns the border and text `--accent`, and fades in a 14px "Copied" status for 2 seconds below the email row so confirmation never reflows the contact grid. Contact rows form a two-column ruled table (13px/600 uppercase labels, 16px values, and ink links). The footer is a 26px/26px-padded hairline-topped strip of 14px muted text with an ink 500 brand line; below 1175px its groups pack left to stay clear of the fixed back-to-top, stacking into a column below 520px. Fixed utilities: a 52px circular back-to-top button on `--card` with a 48px SVG ring (1.5px `--line` track, 1.5px `--ink` progress, 1.7px arrow) that fades in after 320px of scroll and plays the shared difference-blended ripple (hover expands and inverts, click reverses) without moving or scaling, plus a skip link pill that waits off-canvas until focused. A full-screen page loader fills the viewport with a faint centered dot grid and corner meta (`h.dev` / `Portfolio — 2026`, `Dhaka, Bangladesh · UTC+6` / `Full-Stack Software Engineer`), a centered oversized `Shahadat Himel` wordmark (`clamp(1.85rem, 8.6vw, 5.4rem)` / 600 / -0.045em), and a 120×2px pill track under a 13px meta / 15px `Loading` / two-digit count row whose accent fill and counter advance together via Motion; it holds for a 620ms minimum, completes the bar while fading out over 0.44s with a slight upward drift, and is hidden entirely without JavaScript.

### Focus, Selection & Reveal States

Keyboard focus everywhere uses a 2px `--accent` outline at 3px offset (inset 4px on the play button; suppressed only on programmatically focused detail headings). Text selection is `--accent-soft` with ink text, and tap highlights are transparent. JS-driven animation runs through the locally vendored Motion bundle (`js/ui-motion.js` owns the shared curves, Motion helpers, and delegated ripple feedback; `js/vendor/motion.js` is built from `tools/motion-entry.js` with esbuild and never loaded from a CDN), and smooth scrolling runs through the locally vendored Lenis bundle (`js/ui-scroll.js` initializes Lenis over native scroll at a fixed 0.7s wheel duration on `MOTION_WHEEL_EASE`, and `js/vendor/lenis.js` is built from `tools/lenis-entry.js` with esbuild). CSS keeps focus, selected, and copied state transitions plus the skip-link focus and copy-status fades; no stylesheet contains a `:hover` rule, so host controls keep stable geometry and resting colors outside the ripple. Scroll and hero reveals rest hidden at translateY(28px) with opacity 0 (no blur or scale), trigger via `inView`, and slide up while fading in on `MOTION_REVEAL_EASE`: the hero leads on a slightly quicker 0.65s cadence, while section entries continue at 0.8s with a 70ms sibling stagger capped at 210ms; playback is gated on the loader's `portfolio:loader-done` event (with a 3s safety release), so the hero elements animate after the overlay clears. Anchor clicks glide through Lenis (with the Motion fallback) using `motionCubicBezier(MOTION_SCROLL_EASE)` (`cubic-bezier(0.45, 0, 0.55, 1)`) over 0.62–0.98s depending on distance, with wheel input retargeting the glide and keyboard, touch, or history input cancelling it; ledger advances glide to the panel over 0.72s, while route jumps and restored scroll positions call `scrollInstant` so Lenis resets and resyncs dimensions first. Under reduced motion Lenis is never created and anchors, ledger advances, and routes jump instantly. The loader progress fill and counter ease over 0.92s, hold until load completes, then finish over 0.22s as the overlay fades over 0.44s; the ledger stage enters over 0.24s. Hovering any button, link, summary, or `[role="button"]` appends a circular `.ripple-ink` span anchored to the pointer that expands from scale 0.2 and opacity 0 to scale 1 and opacity 1 over 0.52s on `MOTION_EASE`, holding while hovered. The ink is `#ffffff` with `mix-blend-mode: difference`, so it inverts the pixels beneath it: black buttons read white with black text, while white buttons and links read black with white text; muted labels lift to `--ink` while hosting the ripple so inversion resolves to clean white/black text. Media art (the video portrait and project covers) stays layered above the ink so only card chrome and text invert, never the images. Clicking or activating reverses the same Motion animation (keyboard activation with no hover phase plays a 0.36s centered contract from opacity 1→0 and scale 1→0.2), while pointer leave plays the exit forward with the same 0.52s duration and `MOTION_EASE` curve, holding full opacity and contracting the scale from its current value to 0 so the difference-blended colors stay pure black/white instead of fading through gray. The host gains `.ripple-host` only while ink is present (`position: relative` where unpositioned, clipped with `overflow: hidden`, muted labels tinted to `--ink`), never transforms, and the span and host class are removed when the exit animation settles. The theme toggle spreads the new theme from the toggle's center in a 0.72s circular view transition (with rotating/scaling toggle snapshots, 0.45s layout, intentional latest-click-wins queuing, and a 0.22s CSS crossfade fallback); the mobile menu slides down open over 0.38s and up closed over 0.26s; detail views rise over 0.68s and exit over 0.56s while home settles over 0.62s. Motion commits inline styles only while animating and `motionClearSoon` removes them on settle so CSS end states stay authoritative. Reduced motion skips every Motion path in JS (jumping to end states and adding no ripple), removes reveals and loader motion in CSS, and sets all animation and transition durations to 0.001ms.

## Do's and Don'ts

### Do:

- **Do** keep every color grayscale (R = G = B) and route new values through `css/01-tokens.css`, with a matching override under `:root[data-theme="dark"]`.
- **Do** keep the type system to self-hosted JetBrains Mono with weights 400–600 and the established scale (hero `clamp(2rem, 5vw, 2.85rem)`, section `clamp(1.65rem, 3.2vw, 2.15rem)`, body `16px/1.7`, labels `13px`).
- **Do** share the `--content-max` (1080px) column across the header rail, home sections, and detail views, with 16px side gutters below 720px.
- **Do** separate rows and card feet with 1px `--line` hairlines and give sections `clamp(56px, 9vw, 96px)` vertical padding.
- **Do** use `--radius-pill` for buttons, chips, and round icon controls; `16px` for cards and panels; and `24px` for portraits.
- **Do** cap reading measures at 52–68ch (60ch introductions, 52ch card summaries, 64ch detail summaries, and 68ch experience bullets, essays, and project bodies); keep the concise About narrative full-column.
- **Do** drive JS animation through Motion helpers in `js/ui-motion.js` using the shared curves: `MOTION_EASE` / `--ease` (`cubic-bezier(0.22, 0.61, 0.36, 1)`) for ripple feedback, loader fade, ledger stages, disclosure, and menu close, `MOTION_REVEAL_EASE` (`cubic-bezier(0.22, 0.61, 0.36, 1)`) for 0.65s hero and 0.8s section slide-up reveals, `MOTION_SCROLL_EASE` (`cubic-bezier(0.45, 0, 0.55, 1)`) for eased anchor and ledger scrolling (converted with `motionCubicBezier` for Lenis programmatic scrolls), `MOTION_WHEEL_EASE` (`cubic-bezier(0.25, 0.46, 0.45, 0.92)`) for Lenis wheel scrolling, `MOTION_BAR_EASE` (`cubic-bezier(0.4, 0, 0.2, 1)`) for loader progress, and `MOTION_VIEW_EASE` (`cubic-bezier(0.22, 1, 0.36, 1)`) for menu, theme, and page transitions; keep wheel smoothing on Lenis over native scroll (`js/ui-scroll.js`, 0.7s duration on `MOTION_WHEEL_EASE`) and route programmatic scrolling through its helpers so route changes and layout shifts stay synced; keep focus, selected, and copied state transitions in CSS and preserve the `prefers-reduced-motion` overrides in `css/18-reduced-motion.css`.
- **Do** keep light-first defaults (`#ffffff` `theme-color`) and a complete `data-theme="dark"` inversion for every color token.
- **Do** preserve the shared focus ring (`2px solid var(--accent)`, `3px` offset) and 44px touch targets under `(pointer: coarse)`.
- **Do** use tonal layering (`--bg` → `--surface` → `--card`) and the clipped monochrome difference-blended hover ripple (no CSS `:hover` rules, translation, or scaling) instead of shadows.
- **Do** keep workflow receipts linked to real pinned public files and load the video only after an explicit click through `youtube-nocookie.com` with `referrerpolicy` preserved.

### Don't:

- **Don't** introduce any hue, colored badge, or colored focus ring; `tests/qa-monochrome.js` asserts neutral CSS values and rendered pixels.
- **Don't** add a second typeface or load fonts from a third party; JetBrains Mono is self-hosted from `assets/fonts/`.
- **Don't** use gradients beyond the 1px `--dot` radial grid, stacked glass panels, or decorative blur; the sticky header's transparent 20px backdrop blur (`--header-blur`) is the only glass surface, and active header ripples keep an opaque `--bg` backing.
- **Don't** put `box-shadow` on cards, buttons, or inputs; the sole shadow is `--shadow-menu` on the mobile dropdown.
- **Don't** use radii outside the token family (`999px`, `24px`, `20px`, `16px`, `12px`, `8px`, circles, or square 0) or nest rounded cards inside rounded cards.
- **Don't** remove the numbered eyebrows (`01 / Selected work`); they are the ledger's wayfinding.
- **Don't** add CSS `:hover` styling to buttons, links, or disclosure summaries, or shift/scale controls, text, cards, icons, or arrows on hover or press; use the clipped monochrome difference-blended ripple (hover expands and inverts, click or leave reverses) instead.
- **Don't** add looping or decorative animations beyond the loader's progress fill and entrance/exit fade; motion is a purposeful response to interaction, scroll reveal, theme change, or navigation, disabled under reduced motion.
- **Don't** load Motion, Lenis, or any script from a CDN, and don't hand-edit `js/vendor/motion.js` or `js/vendor/lenis.js`; rebuild the bundles with `npm run vendor:build`.
- **Don't** edit `assets/Shahadat_Himel_Resume.pdf` or hand-edit generated binaries (`assets/og-cover.png`, `assets/projects/*.webp`); regenerate assets through the tooling.
- **Don't** present workflow or project claims without pinned receipts, and never introduce fabricated metrics, testimonials, or placeholder content.
- **Don't** reorder the 18 stylesheet links in `index.html` or convert classic scripts to ES modules; the site must keep working over `file://`.
