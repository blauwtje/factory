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

<!-- impeccable:design-map -->
Name: Factory
Colors: primary: accent #2563eb (dark #58a6ff); neutral: surface #ffffff (dark #171a20); neutral: frame #f2f3f6 (dark #1f2229)
Fonts: Geist Variable (display, heading, title, prose, body, label, caption); Geist Mono Variable (mono)
Spacing: 1 4px, 2 8px, 3 12px, 4 16px, 6 24px, 8 32px
Radius: xs 3px, sm 5px, md 8px, lg 10px, xl 14px, 2xl 16px, full 9999px
North Star: "Polished Studio Workbench"
Rules:
- The One Voice Rule. The accent fill appears on at most one control per screen: the next step.
- The Contrast Floor Rule. Text roles keep 4.5:1 and control edges 3:1 on surface and raised in every palette; `app/src/tokens.test.ts` enforces it.
- The Sentence Case Rule. Labels, buttons and headings use sentence case; no uppercase overlines.
- The Float-Only Rule. Only floating menus, dialogs and the prompt composer cast surface elevation; buttons, cards, inputs and list rows stay flat with 1px rings.
- The Matte Clarity Rule. Sidebar and attention states use matte semantic icons and full bordered tinted cards, never glowing halos or one-sided accent bars.
- The Quiet Controls Rule. The resting UI shows no keyboard shortcut badges or legends. Holding the modifier (Meta on macOS, Ctrl elsewhere) for 250 ms reveals keycap badges on elements marked `data-shortcut` (`ShortcutHints`); they hide on keyup, any other key, blur or tab hide, so a quick `⌘C` never shows them.
- The Two Palette Rule. Only `graphite` (default, restrained blue accent) and `mono` (achromatic) exist, each in Light and Dark; a stored older palette reads as `graphite`.
Surfaces:
- Sidebar: minimal. New session, Search (with an Archived toggle), Pinned, collapsible projects sorted attention first then most recent, a project "+" for a new session there, Settings footer. No Customize entry and no view options. Row menu and right-click offer Open in split and Close session.
- Home: project picker, a Normal/Factory toggle (`Normal · Chat` or `Normal · CLI`) and one composer card that morphs. Normal Chat: input, mic, Send and one `...` menu (Model, Permissions, Account, Attach file). Normal CLI: input, Start Claude, Open terminal. Factory: a taller brief card with Start Factory and no pickers.
- Session header: title, a quiet branch or `Sandbox` label, at most one adaptive primary (Approve plan, Review changes, Merge) and one `...` menu. Review changes opens a resizable Diff panel to the right of the conversation.
- Factory progress view (`FactoryProgress`): a Plan, Build, Review, Merge stepper and one line per agent with its latest action; a line opens that agent's stream with `← Back to progress`.
- Split view: at most 2 panes, side by side, through Open in split or by dragging a row onto the workspace (pointer events, a drop-zone preview); `×` closes a pane; keys act only on the focused pane; not persisted.
Elevation:
- Popover: 0 0 0 1px var(--edge), 0 12px 30px -10px rgb(var(--shadow-tint) / 0.14)
- Dialog: 0 0 0 1px var(--edge), 0 24px 48px -16px rgb(var(--shadow-tint) / 0.22)
- Composer: 0 0 0 1px var(--edge), 0 4px 16px -8px rgb(var(--shadow-tint) / 0.08)
- Lift: 0 0 0 1px var(--control), 0 6px 14px -8px rgb(var(--shadow-tint) / 0.16)
Don't:
- Don't add a shadow to a button, card or input.
- Don't render raw HTML `<button>`, `<textarea>`, or `<select>` elements outside `app/src/components/ui/`.
- Don't add neon pulsing halos, sidebar stage tracks, one-sided card stripes, or keyboard shortcut hints in the resting UI.
- Don't animate height, width, top, left or flex-grow; keep transitions between 120ms and 220ms.
- Don't use translucent focus rings; focus rings are solid 2px accent outlines.
Do:
- Do compose screens from `@base-ui/react` + CVA primitives (`Button`, `Card`, `ListRow`, `ListRowButton`, `Select`, `Input`, `Textarea`, `Badge`, `PageHeader`, `EmptyState`, `RingMeter`).
- Do give interactive buttons comfortable click targets (36px default, 32px sm) and list rows at least 44px height.
- Do keep the Chat/CLI choice in Settings (General default, per-project override in Projects); Home has only the Normal/Factory toggle.
- Do use matte `StatusIcon`, `Badge`, and full-border tinted `Card` containers for approval, running, done, and failed states.
- Do keep place: switching mode, page or theme never resets scroll or the composer draft.
Map: app/src/index.css
Map: app/src/tokens.test.ts
Map: app/src/components/ui/button.tsx
Map: app/src/components/ui/card.tsx
Map: app/src/components/ui/list-row.tsx
Map: app/src/shell/split.ts
Map: app/src/shell/ShortcutHints.tsx
Map: app/src/job/FactoryProgress.tsx
Full: .impeccable/design-full.md (read a section when you need its detail)
