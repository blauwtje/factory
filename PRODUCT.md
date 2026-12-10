# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The solo developer who builds Factory and uses it every day. They run several Claude Code sessions at once across a few projects and switch between them often. Factory is designed for attention first: ADHD-friendly is the baseline, not an option.

## Product Purpose

Factory is a harness-first workbench for Claude Code: open a project and work with Claude right away, on the user's own Claude subscription. Success is that the user starts work in seconds, always knows which session needs them and what to do next, and finishes sessions instead of leaving them half done.

- **Normal** (the default): a direct Claude Code session. Each project works in Chat or CLI; the global default lives in Settings > General and a project can override it in Settings > Projects. The choice is locked while one of the project's sessions has a live process; `Close session` ends it. Every session keeps the interface it started with; there is no in-session switch. `Open terminal` starts a plain shell session.
- **Factory** (opt-in per session, on the Home toggle): agents plan, build, review and merge for the user. Settings > Factory holds Require plan approval, Auto-merge when finished, Confirm before merging and the lead model and effort; a changed setting applies to new sessions only. Factory always runs in the Chat interface.
- **Workspaces:** in a git project every session runs in its own worktree on `factory/<slug>`. In a folder without git, a Normal session runs in the folder itself and the folder never gets `git init`; a Factory session runs in a copy-sandbox at `<app_data>/sandboxes/<job_id>/` with one baseline commit (heavy folders such as `node_modules` and `target` are excluded). Merge copies the changes back and first lists the files that also changed in the original, with Overwrite and Cancel.
- Done and merged sessions, and idle Normal sessions, inactive for 7 days are ended and moved to Archived on their own.

## Positioning

A local desktop app (Tauri) that drives the user's own `claude` program, like a harness such as Orca or Claude Code itself, with Factory as an opt-in layer of agents and skills on top; isolated worktrees or a copy-sandbox, no API keys.

## Operating Context

The app sits next to an editor and a terminal on macOS. Sessions run for minutes to hours while the user does other things, so the user comes back often and must pick up the thread fast. Permission requests and plan approvals interrupt the agent until the user answers.

## Capabilities and Constraints

- Normal sessions in Chat or CLI, plain shell sessions, Factory sessions; plan approval (optional); permission requests (Allow once, Always allow, Deny); diff review in a side panel; merge without force; a 2-pane split view; usage limits per account; Settings in General, Projects, Factory, Accounts, Kit (agents, skills, hooks, MCP, memory) and About; statistics; voice dictation; command palette; a first-run onboarding.
- Stack: Tauri 2, React 19, Tailwind 4, Base UI, motion. Tests: vitest, cargo test, Playwright screenshots against the Vite dev server.
- The real webview is WKWebView on macOS; rendered checks run in Chromium on the Vite page.

## Brand Commitments

- Polished Antigravity / Claude Code / Codex minimalist Light and Dark studio look: layered neutral obsidian and alabaster surfaces, Geist Variable and Geist Mono typography, strict `@base-ui/react` + Tailwind v4 component consistency, comfortable 36px tactile controls, matte status legibility without neon glow, two palettes (Graphite and Mono), and no keyboard shortcuts in the resting UI (they show only while the modifier is held).
- Playful, not gamified: small moments of delight and a friendly voice are welcome; streaks, points, levels and badges are out.

## Product Principles

1. One obvious next step on every screen.
2. Show progress and finished work, so effort feels visible.
3. Fewer clicks and keys to the common actions than to anything else.
4. Calm by default: no guilt, no nagging, motion that respects reduced motion.
5. Never lose the user's place: come back and see where things stand at a glance.

## Accessibility & Inclusion

ADHD-friendly by default: low noise, clear hierarchy, short copy, visible state, keyboard-first, reduced-motion support.
