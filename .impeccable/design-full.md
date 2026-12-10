---
name: Factory
description: A calm desktop workbench for running coding agents, from prompt to merged change.
colors:
  frame: "#f2f3f6"
  surface: "#ffffff"
  raised: "#f7f8fa"
  active: "#e9ecf1"
  overlay: "#ffffff"
  well: "#f1f3f6"
  edge: "#e1e4eb"
  rule: "#eaedf2"
  control: "#c3c9d4"
  field-edge: "#808896"
  ink: "#111318"
  muted: "#49505e"
  faint: "#5c6473"
  accent: "#2563eb"
  accent-hover: "#1d4ed8"
  accent-ink: "#ffffff"
  accent-soft: "#e6effd"
  accent-text: "#1d4ed8"
  dark-frame: "#1f2229"
  dark-surface: "#171a20"
  dark-raised: "#222630"
  dark-active: "#2d3240"
  dark-overlay: "#242833"
  dark-edge: "#343a49"
  dark-ink: "#eef0f4"
  dark-muted: "#b0b7c6"
  dark-faint: "#9aa3b4"
  dark-accent: "#58a6ff"
  dark-accent-ink: "#0a1729"
typography:
  display:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "26px"
    fontWeight: 600
    lineHeight: "32px"
    letterSpacing: "-0.02em"
  heading:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: "26px"
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 500
    lineHeight: "22px"
    letterSpacing: "-0.01em"
  prose:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: "24px"
  body:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  label:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: "16px"
  caption:
    fontFamily: "Geist Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: "16px"
    letterSpacing: "0.01em"
  mono:
    fontFamily: "Geist Mono Variable, ui-monospace, SF Mono, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: "18px"
rounded:
  xs: "3px"
  sm: "5px"
  md: "8px"
  lg: "10px"
  xl: "14px"
  2xl: "16px"
  full: "9999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "6": "24px"
  "8": "32px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "0 14px"
    height: "36px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "0 14px"
    height: "36px"
  button-ghost-hover:
    backgroundColor: "{colors.active}"
    textColor: "{colors.ink}"
  button-secondary:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "0 14px"
    height: "36px"
  button-secondary-hover:
    backgroundColor: "{colors.active}"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "0 14px"
    height: "36px"
  button-icon:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.lg}"
    size: "36px"
  chip:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "0 10px"
    height: "32px"
  select:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "0 10px 0 12px"
    height: "36px"
  badge:
    backgroundColor: "{colors.accent-soft}"
    textColor: "{colors.accent-text}"
    typography: "{typography.caption}"
    rounded: "{rounded.full}"
    padding: "0 10px"
    height: "24px"
  card:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "16px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "0 12px"
    height: "36px"
  composer:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    typography: "{typography.prose}"
    rounded: "{rounded.2xl}"
    padding: "12px"
  menu:
    backgroundColor: "{colors.overlay}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.xl}"
    padding: "4px"
  menu-item:
    rounded: "{rounded.md}"
    padding: "6px 8px"
  list-row:
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "10px 14px"
    height: "44px"
  terminal:
    backgroundColor: "{colors.dark-frame}"
    textColor: "{colors.dark-ink}"
    typography: "{typography.mono}"
    rounded: "{rounded.lg}"
    padding: "8px 12px"
---

# Design System: Factory

## Overview

**Creative North Star: "Polished Studio Workbench"**

Factory is a calm, tactile desktop workbench in the lineage of Antigravity, Claude Code, and Codex. Agent output (transcripts, diffs, plans, terminal logs) carries the density while the chrome recedes into neutral layered surfaces, crisp 1px hairlines, and generous breathing room.

Instead of noisy borders, pulsing neon indicators, or crowded segmented bars, every control uses consistent `@base-ui/react` + CVA primitives with comfortable 36px touch/click targets, soft 10px to 16px corners, matte semantic icons, and zero visible keyboard shortcut chrome. Orchestrator is the default workflow; switching default mode or solo Chat/Terminal view lives in a single clean `Select` dropdown (`ModeSwitch` in `Settings -> Sessions`, `ViewSwitch` in solo session headers).

**Key Characteristics:**
- Consistent reusable `@base-ui/react` + CVA primitives across every view (`Button`, `Card`, `ListRow`, `ListRowButton`, `Select`, `Input`, `Textarea`, `Badge`, `PageHeader`, `EmptyState`, `RingMeter`), with zero raw HTML form buttons or textareas outside `app/src/components/ui/`.
- Comfortable interactive sizing: 36px (`default`) and 32px (`sm`) controls; 44px minimum height on interactive list rows.
- Matte status hierarchy: Lucide status icons, full 1px tinted cards (`approval`, `failed`, `done`), and pill `Badge` labels replace neon glowing dots and sidebar stage tracks.
- Two clean monochrome studio themes (Light and Dark) plus palette variants (`moss`, `tide`, `oxide`, `mono`), verified by automated WCAG contrast tests in `app/src/tokens.test.ts`.
- Mode selection stays out of the Home composer: `ModeSwitch` is a single dropdown inside `Settings -> Sessions`.

## Colors

A clean studio neutral ramp paired with crisp blue focus/action accents (`#2563eb` light, `#58a6ff` dark), with secondary palette presets (`moss`, `tide`, `oxide`, `mono`) sharing identical semantic contracts in `app/src/index.css`.

### Primary
- **Studio Blue** (`#2563eb` light, `#58a6ff` dark): the single next-step primary action button, solid focus outlines, and interactive links (`accent-text` `#1d4ed8` light / `#85c1ff` dark).
- **Blue Wash** (`#e6effd` light, `#1c2e48` dark): subtle selected card and active badge tints (`accent-soft`).

### Neutral
- **Frame** (`#f2f3f6` / `#1f2229`): outer window and sidebar chrome surrounding the inset workspace.
- **Surface** (`#ffffff` / `#171a20`): primary inset main pane, inputs, and outline controls.
- **Raised** (`#f7f8fa` / `#222630`): cards, secondary buttons, composer surface, and chips.
- **Active** (`#e9ecf1` / `#2d3240`): hover, pressed, and selected list/sidebar states.
- **Overlay** (`#ffffff` / `#242833`): popovers, selects, model menus, and command palette dialogs.
- **Edge / Rule** (`#e1e4eb`, `#eaedf2` / `#343a49`, `#323846`): 1px structural borders and dividers.
- **Ink / Muted / Faint** (`#111318`, `#49505e`, `#5c6473` / `#eef0f4`, `#b0b7c6`, `#9aa3b4`): text roles strictly above 4.5:1 contrast.

### Status
Semantic states (`running`, `done`, `failed`, `approval`, `waiting`) pair Lucide icons (`StatusIcon`), tint backgrounds (`-soft`), and readable label ink (`-ink`). Cards wrap the entire container with a subtle blended 1px border (`color-mix`) and light wash, never a one-sided accent bar.

### Named Rules
**The One Voice Rule.** The accent fill appears on at most one control per screen: the next step (Send, Start, Review, Approve, or Allow).

**The Contrast Floor Rule.** Text roles keep 4.5:1 and control edges 3:1 on surface and raised in every palette; `app/src/tokens.test.ts` enforces it.

**The Matte Clarity Rule.** Status never glows or pulses with neon halos; state reads through matte icons, compact text labels, and full-border tinted cards.

## Typography

**Display & UI Font:** Geist Variable (`ui-sans-serif`, system fallbacks)
**Mono Font:** Geist Mono Variable (`ui-monospace`, `SF Mono`)

**Character:** Calm neutral grotesk geometry for prompts, navigation, and actions; monospace marks paths, diffs, branches, counts, and terminal output.

### Hierarchy
- **Display** (600, 26px, 32px): Home workspace heading.
- **Heading** (600, 18px, 26px): Page titles in Settings, Usage, and Customize.
- **Title** (500, 15px, 22px): Section and card titles.
- **Prose** (400, 15px, 24px): Agent messages and prompt composer text (max column width 52rem).
- **Body** (400, 14px, 20px): Default UI controls, buttons, selects, and list rows.
- **Label** (500, 12px, 16px): Small buttons (`sm`), chips, filters, and section labels.
- **Caption** (400, 11px, 16px): Badges (`24px`), timestamps, and subtle metadata.

### Named Rules
**The Sentence Case Rule.** Labels, buttons, and headings use sentence case; avoid noisy uppercase chrome.

## Layout

Two-pane desktop shell (`app/src/shell/Shell.tsx`):
- **Sidebar:** Resizable left rail (`300px` default width) on `--frame` background holding the prominent `New` button, `Search` and `Customize` nav actions, project-grouped session rows without stage tracks, and `Settings` in the footer (account quota stays in the composer `AccountChip` and `Settings -> Usage`).
- **Workspace:** Inset `--surface` pane with rounded top-left junction (`md:rounded-tl-xl`), 1px `edge` top/left frame border, and a 48px (`h-12`) header bar carrying breadcrumb navigation and action controls.
- **Home:** Vertically centered narrow column (`max-w-3xl`) holding the greeting, `ProjectPicker`, elevated prompt composer, optional `ProjectNotice`, and onboarding `Steps` only when no sessions exist yet (no duplicate session queues on Home).
- **Content containers:** Settings caps around `64rem`, and views use `PageHeader`, `Card`, `ListRow`, and `EmptyState` for consistent vertical rhythm.

## Elevation & Depth

Surfaces layer cleanly through subtle contrast between `--frame`, `--surface`, `--raised`, and `--active`. Only floating menus/popovers (`--elev-popover`), dialogs (`--elev-dialog`), dragged lifts (`--elev-lift`), and the elevated Home prompt composer (`--elev-composer`) cast soft shadows. Standard buttons, cards, list rows, and inputs use 1px borders and fill shifts only.

## Shapes

Generous, modern radii scaled by hierarchy:
- **8px (`rounded-md`):** `xs` controls and compact menu items.
- **10px (`rounded-lg`):** `Button` (`default`, `sm`, `lg`), `Input`, `Textarea`, `SelectTrigger`, `ListRow`, `chipClass`, and terminal container.
- **14px (`rounded-xl`):** `Card`, popups/menus, and the inset workspace corner.
- **16px (`rounded-2xl`):** Composer box and ModelMenu popover (`w-80`).
- **Full (`rounded-full`):** `Badge` status pills, circular progress (`RingMeter`), and project avatars.

## Components

### Buttons (`app/src/components/ui/button.tsx`)
Built on `@base-ui/react/button` + CVA with `rounded-lg` (10px), crisp SVG alignment, and `--press-scale` (`0.98`):
- **Sizes:** `default` (`h-9`, 36px), `sm` (`h-8`, 32px), `xs` (`h-7`, 28px), `lg` (`h-10`, 40px), plus matching `icon` squares (`36px`, `32px`, `28px`, `40px`).
- **Variants:** `primary`, `secondary`, `outline`, `ghost` (default), `destructive`, `link`.

### Select Dropdowns (`app/src/components/ui/select.tsx`)
Built on `@base-ui/react/select`: 36px default / 32px sm triggers (`rounded-lg`), `popupClass` floating portal, checkmark indicator.
- **`ModeSwitch` (`app/src/shell/ModeSwitch.tsx`):** Rendered strictly inside `Settings -> Sessions` (`Default mode`: Orchestrator / Chat / Terminal), never on Home.
- **`ViewSwitch` (`app/src/job/ViewSwitch.tsx`):** Solo session header dropdown (`Chat` / `Terminal`).

### Cards & List Rows (`card.tsx`, `list-row.tsx`)
- **`Card`:** `rounded-xl` (14px) with variants (`default`, `interactive`, `selected`, `tinted`) and semantic tones (`neutral`, `approval`, `failed`, `done`) using full perimeter blended borders (`color-mix`) and soft `-soft/30` washes.
- **`ListRow` / `ListRowButton`:** `min-h-11` (44px) rows (`rounded-lg`, `px-3.5 py-2.5`) used in sidebar sessions, Customize lists, and CommandPalette results.

### Composer & ModelMenu (`prompt-input.tsx`, `model-menu.tsx`)
- Elevated `rounded-2xl` container (`bg-raised/90 border border-edge shadow-composer`) using the reusable `Textarea` primitive, toolbar chips (`h-8`), `ModelMenu` (`w-80 rounded-2xl p-2` with `Badge` Default tag and spacious options), and `size-9` primary Submit button.

### Usage (`UsagePage`, `AccountChip`)
- Account quota lives in the composer `AccountChip` popover/button and in `Settings -> Usage`, where `UsagePage` consolidates quota meters into horizontal `LimitBar` rows inside `Card` sections without duplicating the meter in the sidebar footer.

## Motion

Tokens in `app/src/index.css` keep interactions responsive without distraction:
- `--duration-press`: 120ms
- `--duration-tooltip`: 150ms
- `--duration-menu`: 180ms
- `--duration-panel`: 200ms
- `--duration-dialog`: 220ms
- `--press-scale`: 0.98
- Easing: `--ease-out` (`cubic-bezier(0.23, 1, 0.32, 1)`). Only `transform`, `opacity`, color, and border properties animate cleanly, respecting `prefers-reduced-motion`.

## Do's and Don'ts

### Do:
- **Do** reuse the UI primitives in `app/src/components/ui/` for every interactive button, text input, textarea, select dropdown, card, list row, page header, empty state, and status badge.
- **Do** size default action buttons and fields to 36px (`h-9`) and secondary toolbar buttons to 32px (`h-8`) so controls feel effortless to click.
- **Do** keep Orchestrator as the natural default flow on Home and place session mode selection inside `Settings -> Sessions` via `ModeSwitch`.
- **Do** surface running/approval/failed states with matte icons, readable labels, and full-border tinted `Card` surfaces.
- **Do** preserve user place (scroll and draft prompt) across navigation and mode changes.

### Don't:
- **Don't** render raw HTML `<button>`, `<textarea>`, or `<select>` elements in feature modules outside `app/src/components/ui/`.
- **Don't** add glowing neon status dots, pulsing rings, or sidebar `<StageTrack>` progress bars.
- **Don't** put a 3-button mode bar on Home or render visible `<Kbd>` shortcut keys, badges, or legend footers in the UI.
- **Don't** put one-sided vertical colored stripes (`border-l-2`) on rounded cards.
- **Don't** animate layout geometry (`height`, `width`, `top`, `left`, `flex-grow`) or exceed 220ms transitions.
