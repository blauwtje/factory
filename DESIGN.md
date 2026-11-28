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

## Overview

**Creative North Star: "The Quiet Workbench"**

Factory is a workbench, not a showroom. The agents' work is the content: transcripts, plans, diffs and terminal output. Everything around it recedes to hairlines, tonal surfaces and quiet text so the one thing that needs the user stands out. The look is dense like a code editor and calm like a notebook, in the spirit of Linear, GitHub, Notion and Vercel, without copying any of them.

The palette, Geist type, both themes and the component style stay as they are (PRODUCT.md: keep the current look). This system tightens how they are used: one filled button per screen, ghost controls everywhere else, compact heights, depth from tone and 1px rings instead of shadows, and short motion that moves only transform and opacity.

The user may have ADHD. Every screen answers "what do I do next" with one obvious control, keeps place across navigation, and never animates for decoration.

**Key Characteristics:**
- One primary (accent-filled) control per screen; everything else is ghost, secondary or outline.
- Controls are 28px (sm) or 32px (default) high; 24px only inside dense rows.
- Depth is tonal: frame, surface, raised, active, overlay. Shadows only on things that float.
- Motion is 120 to 220ms, transform and opacity only, with a reduced-motion variant for every transition.
- Three work modes share one shell: Orchestrator, Chat and Terminal.

## Colors

A cool graphite neutral ramp with one blue accent; four alternative palettes (moss, tide, oxide, mono) swap the hue and keep every role. Values below are the graphite light theme, with the dark theme under the `dark-` keys; `app/src/index.css` is the source of truth for every palette.

### Primary
- **Workbench Blue** (#1e4a9a light, #5b8fe0 dark): the one primary button, the selected mode, focus rings, links (as accent-text #1a468f / #8fb4ee), progress. Never decoration.
- **Blue Wash** (#d5e0f5 light, #1b2c4d dark): selected rows in palettes and menus where a stronger mark than `active` is needed.

### Neutral
- **Frame** (#e9eaed / #121417): the window behind the sidebar.
- **Surface** (#f6f7f8 / #1a1d21): the main pane, composer and inputs.
- **Raised** (#eff0f2 / #23272c): cards, secondary buttons, chips.
- **Active** (#e0e2e6 / #2c3138): hover and selected rows.
- **Overlay** (#fbfbfc / #242830): menus, popovers, dialogs, the palette.
- **Edge / Rule** (#d3d6db, #e1e3e7 / #30353c, #2d3238): 1px rings and dividers.
- **Ink / Muted / Faint** (#16191f, #484e5a, #5a616d / #e8eaed, #b2b9c4, #9aa2ad): text, all at 4.5:1 or more on surface and raised.

### Status
Running (green), done, failed (red) and approval (amber) each have a base, `-soft` fill and `-ink` text. Status colour marks state only: a dot, a stage bar or a one-line notice. It is never a button fill except the destructive confirm.

### Named Rules
**The One Voice Rule.** The accent fill appears on at most one control per screen: the next step. When a permission card, an approval bar and a send button are visible together, only the one that unblocks the session is filled.

**The Contrast Floor Rule.** Text roles keep 4.5:1 and control edges 3:1 on surface and raised in every palette; `app/src/tokens.test.ts` enforces it.

## Typography

**Display Font:** Geist Variable (with ui-sans-serif, system-ui)
**Body Font:** Geist Variable
**Label/Mono Font:** Geist Mono Variable (with ui-monospace, SF Mono)

**Character:** One neutral grotesk at small sizes carries the whole interface; mono marks anything the machine owns: branch names, commands, paths, token counts and the terminal.

### Hierarchy
- **Display** (600, 26px, 32px): the Home greeting only.
- **Heading** (600, 18px, 26px): page titles in Settings and Customize.
- **Title** (500, 15px, 22px): session titles, card titles.
- **Prose** (400, 15px, 24px): agent messages and the composer; max line 52rem.
- **Body** (400, 14px, 20px): rows, buttons, menus.
- **Label** (500, 12px, 16px): chips, section labels, segmented controls, kbd hints.
- **Caption** (400, 11px, 16px): timestamps, counts, helper text.

### Named Rules
**The Sentence Case Rule.** Labels, buttons and headings use sentence case; no uppercase overlines.

## Layout

A two-pane desktop shell: a resizable sidebar (sessions grouped by project, usage at the bottom) and a main pane with a 44px title bar, level with the 44px sidebar header. Content columns cap at 52rem for chat and 64rem for settings, centred. Spacing follows a 4px grid: 4 and 8 inside controls, 12 and 16 between related items, 24 and 32 between groups. Session rows in the sidebar are 52px with two lines; rows in lists and menus are 28 to 32px. Settings rows put title and a one-line muted description on the left and the control on the right, separated by hairlines.

## Elevation & Depth

Depth is tonal first. Cards and the composer get a 1px edge ring (`--elev-card`, `--elev-composer`), never a drop shadow. Only floating layers cast a shadow.

### Shadow Vocabulary
- **Popover** (`0 0 0 1px var(--edge), 0 8px 24px -10px rgb(var(--shadow-tint) / 0.2)`): menus, popovers, tooltips, the command palette.
- **Dialog** (`0 0 0 1px var(--edge), 0 24px 48px -16px rgb(var(--shadow-tint) / 0.28)`): modal dialogs.
- **Lift** (`0 0 0 1px var(--control), 0 6px 14px -8px rgb(var(--shadow-tint) / 0.2)`): a dragged or pinned element.

### Named Rules
**The Float-Only Rule.** A shadow means the layer floats above the page. Buttons, cards, inputs and rows never cast one.

## Shapes

Soft, small corners that grow with the container: 5px for kbd and tiny marks, 8px for buttons, inputs and menu items, 10px for sidebar rows and the terminal, 14px for cards, menus and popovers, 16px for the composer and dialogs, full round only for chips, avatars, status dots and the send button. Borders are 1px hairlines; a 2px accent outline is reserved for keyboard focus.

## Components

### Buttons
Quiet until needed. The variant names are the code names in `app/src/components/ui/button.tsx`.
- **Shape:** 8px corners (`rounded-md`), no border except outline, no shadow.
- **Sizes:** default 32px (`h-8 px-3`), sm 28px (`h-7 px-2.5`), xs 24px (`h-6 px-2`); icon buttons square at the same heights.
- **Ghost (default):** transparent, muted text; hover fills `active` and turns text ink. Used for toolbars, row actions and every action that is not the next step.
- **Secondary:** `raised` fill, ink text; for a second action that should read as a button at rest (Cancel next to a primary).
- **Outline:** transparent with a 1px `edge` ring; for pickers and triggers that open a menu.
- **Primary:** accent fill, accent-ink text; once per screen, the next step.
- **Destructive:** `failed-soft` fill, `failed-ink` text; only inside a confirm.
- **Press:** scale 0.97 over 120ms on press (not on menu triggers). Hover changes colour only.
- **Focus:** 2px accent outline, 2px offset (`ui-focus`).
- **Disabled:** 50% opacity, no hover.

### Chips
- **Style:** 28px pill, `raised` fill at 60%, 1px edge ring, label type.
- **State:** hover and open fill `active`. Used for account, model, permission and branch pickers.

### Segmented control (mode switch)
- **Style:** a `well` track with 2px inset, 28px high; segments share one width, and the selected one is a `surface` pill of that width with an edge ring that slides between segments (transform, 180ms).
- **Use:** Orchestrator | Chat | Terminal in the composer, and Chat | Terminal in the session title bar. Each segment shows its shortcut on hover.

### Cards / Containers
- **Corner Style:** 14px (`rounded-xl`, `cardClass`).
- **Background:** `raised` on surface.
- **Shadow Strategy:** 1px edge ring only (Float-Only Rule).
- **Internal Padding:** 12px to 16px.

### Inputs / Fields
- **Style:** `surface` fill, 1px `field-edge` ring, 8px corners, 32px high.
- **Focus:** 2px accent outline at 2px offset; the ring does not change width.
- **Error / Disabled:** failed-ink helper text under the field; disabled at 50% opacity.

### Navigation
- **Sidebar rows:** 52px with two lines, body type, ghost at rest, `active` fill when selected (no stripe), actions appear on hover or focus.
- **Title bar:** 44px, breadcrumb or session title left, context chips right.
- **Command palette (⌘K):** one input, grouped results with small muted headings, the highlighted row filled `active` with its shortcut right-aligned. Every action in the app is reachable from it.

### Composer
One rounded box (16px corners) on `surface` with an edge ring: the prompt on top, a footer with add and dictate on the left and mode, account, model and send on the right. The send button is the round primary only when it is the screen's next step.

### Terminal
A real terminal (xterm) in a `dark-frame` pane with 10px corners and 8px by 12px padding, Geist Mono at 12px, in both light and dark themes. It fills the session's chat column area and keeps the title bar above it.

## Motion

Motion explains a change of place or state; it never decorates.

| Token | Value | Use |
|---|---|---|
| `--duration-press` | 120ms | press scale, hover and focus ring colour |
| `--duration-tooltip` | 150ms | tooltips |
| `--duration-menu` | 180ms | menus, popovers, palette, segmented thumb, list items |
| `--duration-panel` | 200ms | panels, collapsibles, page enter, sidebar |
| `--duration-dialog` | 220ms | dialogs |
| `--duration-toast` | 220ms | toasts |
| exit | 120ms | every exit is shorter than its enter |
| `--ease-out` | cubic-bezier(0.23, 1, 0.32, 1) | every enter and state change |
| `--ease-in-out` | cubic-bezier(0.77, 0, 0.175, 1) | on-screen movement between two places |

- **Properties:** movement uses `transform` and `opacity` only. Size changes (collapsibles, list add and remove, sidebar) use a FLIP transform or a fade, never an animated height, width or flex-grow. Hover and focus rings fade colour only.
- **Distances:** 4 to 8px for rises, 0.96 to 0.98 for scale-in; nothing travels further than 16px.
- **Loops:** the running pulse and loaders are ambient state, not transitions; they stop under reduced motion.
- **Reduced motion:** every transform is dropped and the transition becomes an opacity fade of at most 150ms, page switches included; colour fades stay; loops and the terminal cursor blink stop.

## Do's and Don'ts

### Do:
- **Do** give each screen exactly one accent-filled control, the next step.
- **Do** use ghost buttons for toolbars, row actions and secondary actions; 28px high by default.
- **Do** use the duration tokens; never write a raw duration in a component.
- **Do** keep a shortcut on every frequent action and show it in the palette.
- **Do** keep place: switching mode, page or theme never resets scroll or the composer draft.

### Don't:
- **Don't** add a shadow to a button, card or input.
- **Don't** animate height, width, top, left or flex-grow.
- **Don't** run any transition longer than 220ms or shorter than 120ms.
- **Don't** use colour as the only marker of state; pair it with a label or icon.
- **Don't** use translucent focus rings; the focus ring is a solid 2px accent outline.
