# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The solo developer who builds Factory and uses it every day. They run several Claude Code sessions at once across a few projects and switch between them often. Factory is designed for attention first: ADHD-friendly is the baseline, not an option.

## Product Purpose

Factory runs Claude Code agents on the user's own projects from one desktop app, on their own Claude subscription. A session goes plan, approve, build in a git worktree, review the diff, merge. Success is that the user starts work in seconds, always knows which session needs them and what to do next, and finishes sessions instead of leaving them half done.

## Positioning

A local desktop app (Tauri) that drives the user's own `claude` program with a bundled kit of agents and skills, in isolated worktrees, with no API keys.

## Operating Context

The app sits next to an editor and a terminal on macOS. Sessions run for minutes to hours while the user does other things, so the user comes back often and must pick up the thread fast. Permission requests and plan approvals interrupt the agent until the user answers.

## Capabilities and Constraints

- Sessions in Solo, Team or Auto mode; plan approval; permission requests (Allow once, Always allow, Deny); diff review; merge without force; usage limits per account; Customize (agents, skills, hooks, MCP, memory); statistics; voice dictation; command palette.
- Stack: Tauri 2, React 19, Tailwind 4, Base UI, motion. Tests: vitest, cargo test, Playwright screenshots against the Vite dev server.
- The real webview is WKWebView on macOS; rendered checks run in Chromium on the Vite page.

## Brand Commitments

- Polished Antigravity / Claude Code / Codex minimalist Light and Dark studio look: layered neutral obsidian and alabaster surfaces, Geist Variable and Geist Mono typography, strict `@base-ui/react` + Tailwind v4 component consistency, comfortable 36px tactile controls, matte status legibility without neon glow, and no visible keyboard shortcuts.
- Playful, not gamified: small moments of delight and a friendly voice are welcome; streaks, points, levels and badges are out.

## Product Principles

1. One obvious next step on every screen.
2. Show progress and finished work, so effort feels visible.
3. Fewer clicks and keys to the common actions than to anything else.
4. Calm by default: no guilt, no nagging, motion that respects reduced motion.
5. Never lose the user's place: come back and see where things stand at a glance.

## Accessibility & Inclusion

ADHD-friendly by default: low noise, clear hierarchy, short copy, visible state, keyboard-first, reduced-motion support.
