---
version: 1
slug: "app-src-app-tsx"
primary_target: "app/src/App.tsx"
related_targets: []
---

# Surface brief: Factory Desktop App

Mode: operate
Scope: Whole desktop workbench (Shell, Sidebar, Home, Session/Chat/Diff, Factory progress, split view, Settings with Kit, Onboarding, Command Palette)

## Direction contract

THESIS: A calm, harness-first, tactile neutral workbench in the lineage of Antigravity, Claude Code, and Codex, trading loud borders, neon status glows, and segmented bars for layered obsidian/alabaster surfaces, comfortable 36px controls, and matte semantic clarity.

OWN-WORLD: Neutral monochrome Light (`#f2f3f6` frame / `#ffffff` surface / `#f7f8fa` raised / `#111318` ink / `#2563eb` accent) and Dark (`#1f2229` frame / `#171a20` surface / `#222630` raised / `#eef0f4` ink / `#58a6ff` accent) studio tokens with Geist Variable & Geist Mono, strict `@base-ui/react` + CVA primitives (`Button`, `Card`, `ListRow`, `ListRowButton`, `PageHeader`, `EmptyState`, `RingMeter`, `Badge`, `Select`, `Input`), zero neon halos, two palettes only (`graphite` default, `mono` achromatic) in Light and Dark, and no keyboard shortcut hints at rest: holding ⌘ (Ctrl off Mac) for 250 ms reveals keycap badges on `data-shortcut` controls, hidden again on keyup, any other key or blur.

STORY: The developer lands on Home, picks a project, and starts a Normal session in that project's Chat or CLI interface, or flips the Normal/Factory toggle to hand a brief to Factory; a Factory session reads as a Plan, Build, Review, Merge stepper with one line per agent, and a second session can sit beside the first in split view; sessions needing approval or attention read unmistakably via matte icons and badges without distracting glow.

FIRST VIEWPORT: 300px default resizable minimal sidebar (New session, Search with Archived, Pinned, collapsible projects sorted attention first then most recent, Settings footer; no Customize and no view options), 48px topbar, inset rounded workspace that splits into at most 2 panes (split view: Open in split or drag a row onto the workspace, `×` closes, keys act on the focused pane), and a centered Home column with the project picker, the Normal/Factory toggle and one morphing composer card (Normal Chat: input, mic, Send, one `...` menu; Normal CLI: Start Claude and Open terminal; Factory: a taller brief card with Start Factory and no pickers).

FORM: Polished Antigravity / Claude Code / Codex Canon (`canon`, position 5/canon in Round 2, `seed:e9de11411977e20e`), refined per user direction: Chat/CLI chosen in Settings (global default plus per-project override), zero sidebar neon glow, shortcuts only on modifier hold, a decluttered session header (title, quiet branch or `Sandbox` label, one adaptive primary, one `...` menu, resizable Diff side panel), and comfortable 36px buttons.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
