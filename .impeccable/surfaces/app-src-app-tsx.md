---
version: 1
slug: "app-src-app-tsx"
primary_target: "app/src/App.tsx"
related_targets: []
---

# Surface brief: Factory Desktop App

Mode: operate
Scope: Whole desktop workbench (Shell, Sidebar, Home, Session/Chat/Diff, Settings, Customize, Command Palette)

## Direction contract

THESIS: A calm, tactile neutral workbench in the lineage of Antigravity, Claude Code, and Codex, trading loud borders, neon status glows, and segmented bars for layered obsidian/alabaster surfaces, comfortable 36px controls, and matte semantic clarity.

OWN-WORLD: Neutral monochrome Light (`#f2f3f6` frame / `#ffffff` surface / `#f7f8fa` raised / `#111318` ink / `#2563eb` accent) and Dark (`#1f2229` frame / `#171a20` surface / `#222630` raised / `#eef0f4` ink / `#58a6ff` accent) studio tokens with Geist Variable & Geist Mono, strict `@base-ui/react` + CVA primitives (`Button`, `Card`, `ListRow`, `ListRowButton`, `PageHeader`, `EmptyState`, `RingMeter`, `Badge`, `Select`, `Input`), zero neon halos, and zero visible keyboard shortcut hints.

STORY: The developer lands on Home, types a prompt for the selected project, and launches an Orchestrator session (or switches default mode via a single dropdown in Settings); sessions needing approval or attention read unmistakably via matte icons and badges without distracting glow.

FIRST VIEWPORT: 300px default resizable quiet sidebar (New, Search, Customize, clean project-grouped sessions without stage tracks, Settings footer without duplicate quota meter), 48px topbar, inset rounded workspace, and a centered Home column with the greeting, project picker, and elevated prompt composer (no duplicate session queues on Home and no 3-button mode bar).

FORM: Polished Antigravity / Claude Code / Codex Canon (`canon`, position 5/canon in Round 2, `seed:e9de11411977e20e`), refined per user direction: single-dropdown mode selector in Settings only, zero sidebar neon glow, zero visible keyboard shortcuts, and comfortable 36px buttons.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
