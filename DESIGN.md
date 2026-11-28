---
name: Factory
description: A calm desktop workbench for running coding agents, from prompt to merged change.
colors:
  frame: "#e9eaed"
  surface: "#f6f7f8"
  raised: "#eff0f2"
  active: "#e0e2e6"
  overlay: "#fbfbfc"
  well: "#eceef0"
  edge: "#d3d6db"
  rule: "#e1e3e7"
  control: "#aeb3bc"
  field-edge: "#848992"
  ink: "#16191f"
  muted: "#484e5a"
  faint: "#5a616d"
  accent: "#1e4a9a"
  accent-hover: "#133e8d"
  accent-ink: "#f6f8fc"
  accent-soft: "#d5e0f5"
  accent-text: "#1a468f"
  dark-frame: "#121417"
  dark-surface: "#1a1d21"
  dark-raised: "#23272c"
  dark-active: "#2c3138"
  dark-overlay: "#242830"
  dark-edge: "#30353c"
  dark-ink: "#e8eaed"
  dark-muted: "#b2b9c4"
  dark-faint: "#9aa2ad"
  dark-accent: "#5b8fe0"
  dark-accent-ink: "#0a1426"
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
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "32px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 10px"
    height: "28px"
  button-ghost-hover:
    backgroundColor: "{colors.active}"
    textColor: "{colors.ink}"
  button-secondary:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 10px"
    height: "28px"
  button-secondary-hover:
    backgroundColor: "{colors.active}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 10px"
    height: "28px"
  button-icon:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.md}"
    size: "28px"
  chip:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "0 8px"
    height: "28px"
  segmented:
    backgroundColor: "{colors.well}"
    textColor: "{colors.muted}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "2px"
    height: "28px"
  segmented-selected:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "0 10px"
    height: "32px"
  composer:
    backgroundColor: "{colors.surface}"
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
  sidebar-row:
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "0 10px"
    height: "52px"
  sidebar-row-selected:
    backgroundColor: "{colors.active}"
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
Colors: primary: accent #1e4a9a; neutral: surface #f6f7f8; neutral: frame #e9eaed
Fonts: Geist Variable (display, heading, title, prose, body, label, caption); Geist Mono Variable (mono)
Spacing: 1 4px, 2 8px, 3 12px, 4 16px, 6 24px, 8 32px
Radius: xs 3px, sm 5px, md 8px, lg 10px, xl 14px, 2xl 16px, full 9999px
North Star: "The Quiet Workbench"
Rules:
- The One Voice Rule. The accent fill appears on at most one control per screen: the next step.
- The Contrast Floor Rule. Text roles keep 4.5:1 and control edges 3:1 on surface and raised in every palette; `app/src/tokens.test.ts` enforces it.
- The Sentence Case Rule. Labels, buttons and headings use sentence case; no uppercase overlines.
- The Float-Only Rule. A shadow means the layer floats above the page.
Elevation:
- Popover: 0 0 0 1px var(--edge), 0 8px 24px -10px rgb(var(--shadow-tint) / 0.2)
- Dialog: 0 0 0 1px var(--edge), 0 24px 48px -16px rgb(var(--shadow-tint) / 0.28)
- Lift: 0 0 0 1px var(--control), 0 6px 14px -8px rgb(var(--shadow-tint) / 0.2)
Don't:
- Don't add a shadow to a button, card or input.
- Don't animate height, width, top, left or flex-grow.
- Don't run any transition longer than 220ms or shorter than 120ms.
- Don't use colour as the only marker of state; pair it with a label or icon.
- Don't use translucent focus rings; the focus ring is a solid 2px accent outline.
Do:
- Do give each screen exactly one accent-filled control, the next step.
- Do use ghost buttons for toolbars, row actions and secondary actions; 28px high by default.
- Do use the duration tokens; never write a raw duration in a component.
- Do keep a shortcut on every frequent action and show it in the palette.
- Do keep place: switching mode, page or theme never resets scroll or the composer draft.
Map: app/src/index.css
Map: app/src/tokens.test.ts
Map: app/src/components/ui/button.tsx
Full: .impeccable/design-full.md (read a section when you need its detail)
