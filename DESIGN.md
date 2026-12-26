---
name: Shahadat Himel Portfolio
description: Monochrome, single-typeface portfolio for a full-stack software engineer.
colors:
  bg: "#ffffff"
  surface: "#f0f0f0"
  card: "#ffffff"
  ink: "#000000"
  ink-hover: "#262626"
  muted: "#5f5f5f"
  line: "#e0e0e0"
  line-strong: "#c4c4c4"
  accent: "#111111"
  accent-hover: "#000000"
  accent-soft: "#e8e8e8"
  header-bg: "rgba(250, 250, 250, 0.88)"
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
    fontSize: "clamp(1.45rem, 3vw, 1.9rem)"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  title:
    fontFamily: 'JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace'
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-0.015em"
  body:
    fontFamily: 'JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace'
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.7
    letterSpacing: "0em"
  label:
    fontFamily: 'JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace'
    fontSize: "11px"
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
  button-primary-hover:
    backgroundColor: "{colors.ink-hover}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 18px"
    height: "40px"
  button-outline-hover:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
  button-icon:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    size: "36px"
  button-icon-hover:
    backgroundColor: "{colors.surface}"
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
  project-card-hover:
    backgroundColor: "{colors.surface}"
  post-card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "24px"
  post-card-hover:
    backgroundColor: "{colors.surface}"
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

The system earns its sophistication through restraint, not decoration: a strict grayscale ramp, hairline dividers, six rounded-corner steps, and generous vertical breathing room do the structural work; 600-weight headings, tight negative tracking on display type, and wide tracking on 11px uppercase labels set the hierarchy. Light is the default sheet, with a complete dark inversion that swaps paper and ink without renaming a single semantic token. The seven-gate "How I Ship with AI" ledger is the signature moment where the ledger metaphor becomes interactive proof, with pinned receipts one tab away.

It deliberately rejects the visual habits named in the product brief — generic AI-generated aesthetics (colorful gradients, glass panels, icon-card marketing grids), excessive cards, unnecessary gradients, and decorative animations. Interaction stays functional: a one-pixel border change, a two-pixel lift, a short reveal, a single ease curve.

**Key Characteristics:**

- **One voice:** self-hosted variable JetBrains Mono (400–700) carries display, body, and labels.
- **No hue anywhere:** white, black, and neutral grays only; every token flips cleanly under `data-theme="dark"`.
- **Ruled structure:** 1px `--line` hairlines separate sections, rows, card feet, and ledger receipts.
- **Ledger rhythm:** sections breathe at `clamp(56px, 9vw, 96px)` inside a 960px column under a 64px sticky header.
- **Pill controls, tonal cards:** six-step radius family from `8px` to `999px`; flat tonal layering instead of shadows.
- **One ease, short arcs:** `cubic-bezier(0.22, 0.61, 0.36, 1)` at 0.2–0.58s, fully disabled under reduced motion.
- **Receipts as interface:** the interactive seven-gate ledger with tabs, AI-versus-owner moves, and pinned public evidence.

## Colors

A pure grayscale palette — literal white paper and black ink with a tight neutral ramp — that inverts to a matching dark sheet. The frontmatter records the light-first canonical values from `css/01-tokens.css`; every token flips under `:root[data-theme="dark"]`.

### Primary

- **Action Ink** (#111111, `--accent`; hover #000000, `--accent-hover`): active navigation underline, focus rings, form/step marker dots, the hero role dash, bullet markers, copy-success border and text, and small attention accents. In dark theme it flips to #f5f5f5 and #ffffff.

### Neutral

- **Paper** (#ffffff, `--bg`): page ground and inverted text on solid-ink controls; dark #111111.
- **Mist** (#f0f0f0, `--surface`): hover fills, recessed code and icon tiles, card hover ground, and ledger/video fields; dark #191919.
- **Card** (#ffffff, `--card`): card and panel faces resting on surfaces; dark #1e1e1e.
- **Ink** (#000000, `--ink`): body copy, headings, primary button ground, icon strokes; dark #f5f5f5.
- **Ink Hover** (#262626, `--ink-hover`): hover ground for solid-ink primary buttons; dark #ffffff.
- **Muted Copy** (#5f5f5f, `--muted`): secondary copy, eyebrows, metadata, inactive navigation, labels, and descriptions; dark #a3a3a3.
- **Hairline** (#e0e0e0, `--line`): section, row, card, and receipt borders, list dividers, and progress tracks; dark #2b2b2b.
- **Hairline Strong** (#c4c4c4, `--line-strong`): outline-button borders, link underlines, emphasized dividers, receipts, and quote rules; dark #464646.
- **Accent Soft** (#e8e8e8, `--accent-soft`): text-selection background and subtle inverted states; dark #2a2a2a.
- **Header Veil** (rgba(250, 250, 250, 0.88), `--header-bg`): translucent sticky-header ground beneath a 12px backdrop blur; dark rgba(17, 17, 17, 0.88).
- **Dot Grid** (rgba(0, 0, 0, 0.08), `--dot`): 1px radial dots on a 20px grid inside the ledger panel and video frame; dark rgba(255, 255, 255, 0.08).

### Named Rules

**The Monochrome Rule.** Every color must be neutral gray (R = G = B), including hover states, focus rings, text selection, and generated assets; `tests/qa-monochrome.js` audits CSS declarations, inline styles, JS templates, the favicon, and rendered pixels. Emphasis comes from weight, scale, and tonal steps, never hue.

**The Token Ledger Rule.** Every color enters through a custom property declared in `css/01-tokens.css` and mirrored under `:root[data-theme="dark"]`; section stylesheets never hard-code a gray, and `#ffffff` stays the light `theme-color` default.

## Typography

**Display / Body / Label-Mono Fonts:** JetBrains Mono (self-hosted variable latin WOFF2, weights 400–700, `font-display: swap`) with `ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace` fallback. One family carries every role; the monospace voice reads like a terminal or specification sheet rather than a decorative accent, leaning on tight negative tracking for large headings and open positive tracking for small uppercase labels.

### Hierarchy

- **Display** (600, `clamp(2rem, 5vw, 2.85rem)`, line-height 1.08, tracking -0.035em): the hero name only; a 13px/400 muted "Hi, I’m" line sits above it at 1.5 line-height.
- **Headline** (600, `clamp(1.45rem, 3vw, 1.9rem)`, line-height 1.2, tracking -0.025em): section titles; detail-page h1 steps up to `clamp(1.8rem, 4.5vw, 2.5rem)` at 1.15 line-height and -0.03em tracking, and the ledger stage title uses 20px at 1.3/-0.02em. Headings balance with `text-wrap: balance`.
- **Title** (600, 17px, line-height 1.4, tracking -0.015em; essay titles `clamp(17px, 1.6vw, 20px)`; experience roles 16.5px; sub-heads 14–16px): project cards, essays, experience entries, skills, and workflow steps.
- **Body** (400, 15px, line-height 1.7; muted summaries 12.5–14.5px at 1.6–1.75; essay prose 15px/1.8; detail prose 14.5px/1.75): running copy with `text-wrap: pretty`, capped at measures of 52–68ch.
- **Label** (600, 11px, line-height 1.7, tracking 0.09em, uppercase): eyebrows, card metadata, facts, contact labels, and block titles; chip text runs 11px/1.5 and chapter numerals 11px/700 at 0.06em in the accent color. Proof numbers step up to 18px and 22px at 600 weight with -0.02em to -0.025em tracking.

### Named Rules

**The One Voice Rule.** JetBrains Mono is the only family on the page, self-hosted with `font-display: swap`; no second typeface and no third-party font requests. Hierarchy comes from weight (400–600), size, and tracking alone.

**The Tight-Headline Rule.** Headings tighten as they grow (-0.015em at 17px, -0.025em at section scale, -0.035em at hero scale) while 11px uppercase labels open to 0.08–0.09em; body text stays at normal tracking.

## Layout

The page lives in a centered 960px content column (`min(100% - 40px, 960px)`, tightening to 16px side gutters below 720px) inside a slightly wider 1080px header rail. A sticky 64px header anchors navigation, and every home section is separated by a 1px top hairline with `clamp(56px, 9vw, 96px)` vertical padding and a 64px scroll margin. Density is calm and scannable: 11–13px labels and summaries sit inside generous card padding, while primary actions stay 40px tall (44px on coarse pointers).

The hero opens on a two-column grid — flexible copy beside a `clamp(230px, 26vw, 310px)` portrait stretched to the copy height with a 24px radius — separated by `clamp(28px, 5vw, 56px)`; below 720px the copy leads and the portrait follows as a compact left-aligned square (`clamp(220px, 56vw, 280px)`, 220px on phones). Section headers pair a numbered eyebrow and title on the left with an optional text link on the right. Selected work is a two-column grid (26px row gap, 20px column gap); workflow steps are four columns (two at 820px, one at 479px); writing is three columns (two at 999px, one at 719px); skills sit in two columns; facts and contact details form two-column ruled tables with a center divider; video uses a 1.5fr/1fr split; the ledger splits into a 240px rail and a fluid stage. Advancing with Next gate lands the ledger panel top under the sticky header while keeping focus on the selected gate tab.

Reading measures are capped in `ch`: introductions and subheads at 60ch, card summaries at 52ch, detail summaries at 64ch, and experience bullets, essays, and project detail bodies at 68ch. The concise About narrative uses the full 960px content column. Spacing follows a 4px rhythm (recurring steps of 4, 8, 12, 16, 20, 24, 32px; 20px content gutter; 12px project-card padding, 18px skill and workflow padding, 24px essay padding, 32px video gap, 40px work-grid top margin).

Responsive shifts happen at 1175px (footer groups pack left to clear the fixed back-to-top), 1099px (desktop nav tightens), 999px (desktop nav and header resume collapse into the mobile menu), 820px (workflow steps to two columns, the ledger rail becomes a horizontal scroll strip, video stacks), 719px (16px gutters, single-column work/skills/facts/contact, stacked hero and experience rows), 519px (column footer), 479px (single-column steps, full-width primary hero CTA, compact hero spacing, stacked detail actions), and 359px (tighter hero spacing so the primary resume action stays above the fold on small phones). Coarse pointers raise button, icon-button, social, and ledger-tab targets to 44px. The z-index ladder is back-to-top 50, header 60, detail view 80, skip link 100, page loader 200.

## Elevation & Depth

The system is deliberately flat, closer to a printed ledger than a layered interface. Depth is expressed through three tonal planes — page (`--bg`) → recessed surface (`--surface`) → card face (`--card`) — plus 1px hairlines and small vertical lifts on hover. Cards rise 2px when hovered (buttons 1px), but never gain a shadow; the only atmosphere comes from a translucent 88% header veil with a 12px backdrop blur and a 1px dot grid (`--dot` at 20px spacing) inside the ledger panel and video frame.

**Shadow Vocabulary**

- **Menu veil** (`--shadow-menu`: `0 18px 36px -24px rgba(0, 0, 0, 0.35)` light, `0 18px 36px -28px rgba(0, 0, 0, 0.8)` dark): the mobile dropdown panel only.
- **Header blur** (`backdrop-filter: blur(12px)` over `--header-bg`): the sticky header only.

**The Flat Sheet Rule.** Panels, cards, buttons, and inputs never cast shadows; hierarchy comes from tonal steps, 1px borders (`--line`, `--line-strong`), and motion lifts of 1–2px. The single `--shadow-menu` shadow exists only to separate the mobile dropdown from the page it covers.

## Shapes

Corners follow a six-step token scale whose shape signals scale: pill (`999px`) for every control and round badge; extra-large (`24px`) for portraits; large (`20px`) for essay cards and the video frame; medium (`16px`) for project cards, skill cards, workflow steps, the ledger panel, and detail covers; small (`12px`) for project covers, ledger tabs/moves/receipts, code blocks, and skill-icon tiles; extra-small (`8px`) for inline code chips, gate labels, and the right edge of post notes. True circles mark status dots, numbered counters, play buttons, copy buttons, and the back-to-top ring; ruled tables (facts, contact) stay square with no radius.

Borders are 1px by default: `--line` for structural hairlines and resting controls, `--line-strong` for interactive edges, emphasized dividers, receipts, and link underlines. Dashed `--line-strong` borders distinguish AI-drafted or exploratory items (ghost chips, the ledger's AI move box) from owner-approved solid ones. A 2px solid accent bar marks active navigation (a pill-ended underline that scales in from the left) and the left rules of quotes and post notes. Media is clipped with `overflow: hidden` in fixed ratios — 8:5 project covers, 16:9 video frame, 1:1 mobile portrait — and controls never mix radii inside one button.

## Components

### Buttons

Quiet pill controls with a precise, tactile press. The base button is an inline-flex label (13px/500, line-height 1) with an 8px icon gap, 40px minimum height, 0 18px padding, a 1px transparent border, 16px inline SVG icons, and pill corners; hover lifts 1px and active presses 1px down. **Primary** fills with `--ink` and text `--bg`, hovering to `--ink-hover`; **outline** is transparent with a `--line-strong` border, hovering to an `--ink` border over `--surface`; **small** drops to 34px tall, 0 14px padding, and 12px text (header Resume); **icon** is a 36px transparent circle with a `--line` border (theme toggle, mobile menu). All inherit the global focus ring (2px `--accent`, 3px offset), and coarse pointers raise buttons to 44px.

### Chips

Compact outlined pills for stacks, status, and exploratory skills: 1px `--line` border, transparent ground, pill radius, 4px 11px padding, 11px/1.5 ink text, and an optional 13px `--muted` inline icon; rows wrap with 6px gaps. The ghost variant uses a dashed `--line` border and `--muted` text for "currently exploring" tags that are not claimed as production experience.

### Header & Navigation

A 64px sticky bar on the translucent `--header-bg` veil with a 12px backdrop blur and a bottom hairline. The 14px/600 wordmark sits left; desktop navigation is a short primary set of five links (Work, Experience, Skills, Writing, Contact) at 12px/500 `--muted`, 36px height with 0 10px padding, turning ink on hover and showing a 2px `--accent` underline that scales in from the left for the current section (`aria-current="location"`). The right cluster holds the small primary Resume button and 36px icon buttons for theme and (below 1000px) the mobile menu. Below 1000px the mobile menu is a full-width dropdown panel on `--bg` with `--shadow-menu`, grouping all eight sections under three 11px uppercase muted headings (Proof, Process & background, Connect) with 46px hairline-separated links, muted 11px index numbers, and a full-width primary CTA; it enters in 0.2s, closes on link click, outside click, Escape (restoring focus), or resize past 1000px.

### Hero

An editorial opening spread: location line (12px muted with a 6px accent dot), display name, 16px/500 role line with a 16×2px accent dash, 60ch introduction, proof list, actions, and social pills. The proof list is a single horizontal rule-divided strip (1px `--line` left borders, 0 20px padding) with 18px/600 numbers and 11px muted labels; social links are 36px pill outlines with 15px icons that fill with `--surface` on hover. The portrait is clipped to 24px corners and stretches to the copy column on desktop; below 720px the copy leads and the portrait follows as a compact square capped at 280px (220px on phones), keeping the role and primary resume action above the fold.

### Project Cards

Two-column work cards: `--card` face, 1px `--line` border, 16px corners, 12px padding, and an 8:5 cover (12px corners) on `--surface`. Hover or keyboard focus lifts the whole card 2px, swaps to `--surface` with a `--line-strong` border, scales the cover 1.015 over 0.4s, underlines the 17px/600 title in `--accent`, and nudges the footer arrow 3px right. The body sits at 14px 0 4px so the cover and text share the same left edge; meta is 11px/600 uppercase at 0.08em (`--muted`), with accent proof text on the right; the 13px/1.65 muted summary caps at 52ch; the footer is separated by a top hairline and pinned to the bottom of equal-height cards with auto top margin, 12px top padding, and 12px/500 text.

### Writing Cards

Essay cards arranged three columns on desktop: `--card` face, 1px `--line` border, 20px corners, 24px padding, and a 270px minimum height with the meta row pinned to the bottom. Hover or focus lifts 2px to `--surface` and a `--line-strong` border; the 36px circular top-right arrow translates (2px, −2px), and the `clamp(17px, 1.6vw, 20px)` title gains an ink underline. Category is a pill (4px 10px padding, 11px/600 uppercase, 0.07em tracking, muted); excerpt is 13px/1.65 muted at 52ch; meta is 11px muted.

### Workflow Steps & Signature Ledger

The "How I Ship with AI" section first shows four plain-language step tiles (4 columns, 12px gaps, 18px padding, 176px minimum height, `--card`, 1px `--line`, 16px corners), each with a 32×24 numbered pill and 14px/600 heading over 12px muted copy. A native `<details>` disclosure (16px corners, hairline border, `--card`) opens to the interactive ledger: a 16px-padded body containing the signature panel.

The **ledger panel** is the site's signature component: 16px corners, 1px `--line`, `--surface` ground overlaid with the 20px `--dot` radial grid. Its top bar (12px 20px padding, uppercase 11px at 0.08em, muted) carries the path label and a legend pill reading "AGENT DRAFTS · I DECIDE" (owner word in ink). Below, a 240px rail (18px 14px padding, 4px gaps, right hairline, 78% surface tint) holds seven 42px-height tabs grouped under three `aria-hidden` uppercase phase labels (Plan, Build, Release; 11px/600 muted, hairline-separated on desktop, inline dividers on the horizontal mobile strip): 12px corners, 10px gaps, a 24px outlined number circle (11px/700), 12.5px/600 labels, muted at rest; hover adds a hairline and card tint, and the selected tab inverts to `--ink` ground with `--bg` text. The stage (22px 24px 24px padding, 82% surface tint) shows a gate kicker (11px/600 uppercase, 0.09em muted), 20px/600 title, a 2px `--line-strong` left-ruled point of view (12.5px/1.65 muted), and a two-column move grid: AI's move in a dashed `--line-strong` box with 55% card tint, the owner's move in a solid `--ink` box with `--card` fill and a filled 5px dot; both use a 5px outline dot marker and 11px/600 uppercase label. The receipt card (12px corners, `--line-strong` border, `--card`) has a 9px 14px head bar (72% surface tint) with uppercase 11px label and underlined links, a 14px body with 2px ink-ruled quote, `--surface` code block, or arrow-bulleted points; the stage footer pairs an ink-on-bg "GATE" badge (1px 7px padding, 8px corners) with a small outline Next button. A foot bar (12px 20px, top hairline, 86% surface tint) carries 60ch-max guidance and underlined repo links. Stage changes animate 0.24s `cubic-bezier(0.2, 0.7, 0.2, 1)` from translateY(5px); without JavaScript the rail hides and an ordered fallback list describes all seven gates.

### Skill Cards & Language Row

A ruled language band (14px block padding, top and bottom hairlines, 86px uppercase label) opens the skills section. Below, four skill cards sit in a two-column grid (16px gap, 20px top margin): `--card`, 1px `--line`, 16px corners, 18px padding, a 32px icon tile (12px corners) on `--surface` with a 17px accent icon, a 14px/600 title, 12px/1.55 muted description, and chips with 13px muted icons. An "exploring" row closes the section with dashed ghost chips.

### Video Resume Frame

A 1.5fr/1fr split (32px gap, vertically centered) pairs a 16:9 frame (20px corners, 1px `--line`, `--surface` ground, 20px dot grid) with a hairline-divided chapter list. The poster overlay carries an accent 11px/600 uppercase kicker, `clamp(1.05rem, 2.6vw, 1.7rem)` name, muted role, and a `clamp(116px, 19vw, 180px)` portrait at 24px corners; a 48px circular play button on `--card` with a `--line-strong` border sits bottom-center, scaling 1.04 and accenting its border on hover and using an inset focus ring (4px). Chapters use 11px/700 accent numerals, 13.5px/600 titles, and 12px muted descriptions over hairline rows; the watch link is 12px muted with a `--line-strong` underline that turns accent on hover.

### Detail Views

Project, essay, and 404 views reuse the 960px column with `clamp(26px, 4vw, 40px)` top and `clamp(56px, 9vw, 96px)` bottom padding. A 12px muted top row pairs an underlined back link with a `01 / 04` counter. The header caps at 780px with a display h1, 14.5px/1.7 muted summary (64ch), pill action buttons, and stack chips; the 8:5 cover has 16px corners and a hairline. Project bodies cap at 68ch with 18px/600 h2s, 14.5px/1.75 paragraphs, hairline-topped challenge rows, and accent-marked bullet lists; essays cap at 68ch with 15px/1.8 prose, 12px-cornered `--surface` code blocks, 8px-cornered inline code, and a `--surface` note with a 2px accent left rule and 8px right corners. Footers sit under a hairline with prev/next text links and an underlined contact CTA. Views slide up 0.52s from translateY(100vh) and slide back down on Back.

### Contact, Footer & Utilities

The contact opener shows a large underlined email link (`clamp(1.15rem, 3.2vw, 1.55rem)` / 500 / -0.02em) beside a 38px circular copy button (`--line-strong` border, `--ink` hover border, `--surface` hover fill); a successful copy swaps the icon to a check, turns the border and text `--accent`, and fades in a 12px "Copied" status for 2 seconds below the email row so confirmation never reflows the contact grid. Contact rows form a two-column ruled table (11px/600 uppercase labels, 13.5px values, underlined links). The footer is a 26px/26px-padded hairline-topped strip of 12px muted text with an ink 500 brand line; below 1175px its groups pack left to stay clear of the fixed back-to-top, stacking into a column below 520px. Fixed utilities: a 52px circular back-to-top button on `--card` with a 48px SVG ring (1.5px `--line` track, 1.5px `--ink` progress, 1.7px arrow) that fades in after 320px of scroll and lifts -2px on hover, plus a skip link pill that waits off-canvas until focused. A full-screen page loader (13px/600 name over a 120×2px pill track with a 42%-width sliding accent bar) fades out in 0.28s and is hidden entirely without JavaScript.

### Focus, Selection & Reveal States

Keyboard focus everywhere uses a 2px `--accent` outline at 3px offset (inset 4px on the play button; suppressed only on programmatically focused detail headings). Text selection is `--accent-soft` with ink text, and tap highlights are transparent. Scroll reveals start at opacity 0 and translateY(14px) and settle in 0.58s with a 65ms sibling stagger capped at 195ms; reduced motion removes reveals, view slides, and loader motion, and sets all animation and transition durations to 0.001ms.

## Do's and Don'ts

### Do:

- **Do** keep every color grayscale (R = G = B) and route new values through `css/01-tokens.css`, with a matching override under `:root[data-theme="dark"]`.
- **Do** keep the type system to self-hosted JetBrains Mono with weights 400–600 and the established scale (hero `clamp(2rem, 5vw, 2.85rem)`, section `clamp(1.45rem, 3vw, 1.9rem)`, body `15px/1.7`).
- **Do** separate sections, rows, and card feet with 1px `--line` hairlines and `clamp(56px, 9vw, 96px)` vertical section padding.
- **Do** use `--radius-pill` for buttons, chips, and round icon controls; `16px` for cards and panels; and `24px` for portraits.
- **Do** cap reading measures at 52–68ch (60ch introductions, 52ch card summaries, 64ch detail summaries, and 68ch experience bullets, essays, and project bodies); keep the concise About narrative full-column.
- **Do** drive transitions with `--ease` (`cubic-bezier(0.22, 0.61, 0.36, 1)`) at 0.2–0.4s for interactions and 0.58s for reveals, keeping the `prefers-reduced-motion` overrides in `css/18-reduced-motion.css`.
- **Do** keep light-first defaults (`#ffffff` `theme-color`) and a complete `data-theme="dark"` inversion for every color token.
- **Do** preserve the shared focus ring (`2px solid var(--accent)`, `3px` offset) and 44px touch targets under `(pointer: coarse)`.
- **Do** use tonal layering (`--bg` → `--surface` → `--card`) and at most a -2px hover lift for hierarchy instead of shadows.
- **Do** keep workflow receipts linked to real pinned public files and load the video only after an explicit click through `youtube-nocookie.com` with `referrerpolicy` preserved.

### Don't:

- **Don't** introduce any hue, colored badge, or colored focus ring; `tests/qa-monochrome.js` asserts neutral CSS values and rendered pixels.
- **Don't** add a second typeface or load fonts from a third party; JetBrains Mono is self-hosted from `assets/fonts/`.
- **Don't** use gradients beyond the 1px `--dot` radial grid, glass panels, or decorative blur; the only backdrop blur is the sticky header's `12px`.
- **Don't** put `box-shadow` on cards, buttons, or inputs; the sole shadow is `--shadow-menu` on the mobile dropdown.
- **Don't** use radii outside the token family (`999px`, `24px`, `20px`, `16px`, `12px`, `8px`, circles, or square 0) or nest rounded cards inside rounded cards.
- **Don't** remove the numbered eyebrows (`01 / Selected work`) or hero proof numbers; they are the ledger's wayfinding.
- **Don't** add looping or decorative animations; motion is a short 0.2–0.58s response to interaction or scroll reveal, disabled under reduced motion.
- **Don't** edit `assets/Shahadat_Himel_Resume.pdf` or hand-edit generated binaries (`assets/og-cover.png`, `assets/projects/*.webp`); regenerate assets through the tooling.
- **Don't** present workflow or project claims without pinned receipts, and never introduce fabricated metrics, testimonials, or placeholder content.
- **Don't** reorder the 18 stylesheet links in `index.html` or convert classic scripts to ES modules; the site must keep working over `file://`.
