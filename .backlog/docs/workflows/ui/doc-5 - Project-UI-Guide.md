---
id: doc-5
title: Project UI Guide
type: guide
created_date: '2026-07-22 23:28'
updated_date: '2026-09-03 23:07'
tags:
  - ghostbox
  - ui
  - workflow
  - browser
  - safety
---
# Project UI Guide

## Status and authority

- Status: approved
- Approval source: current owner approval and decision-4
- Scope: reusable UI standards for this repository
- Code and tests remain authoritative for executable behavior and APIs.

## Product surface

Ghostbox currently ships a TypeScript CLI, not a first-party web application. No project UI framework, component package, icon package, browser launch command, base URL, readiness probe, seeded account, or committed visual baseline is currently approved. Do not infer or introduce one without a task requirement and an approved decision where the choice is consequential.

## Visual and interaction direction

- Preserve the established CLI communication style: concise, semantic, and operational rather than decorative.
- For any future web surface, establish visual direction and reusable package standards through `/interrogate-ui` before broad implementation when those choices are unresolved.
- Define loading, empty, error, disabled, focus, validation, and reduced-motion behavior for affected interactions.
- Responsive behavior and keyboard/accessibility acceptance criteria belong in the task when relevant.
- One-off task choices stay in code and task history unless they become reusable standards.

## Development configuration

- No repository-owned browser fixture or default app launch is configured. The retired `test/fixtures/agent-browser-app` and `.artifacts/ui-check` protocol must not be restored.
- Machine-specific agent-browser executable selection belongs in `~/.agent-browser/config.json`, never in this guide or repository configuration.
- On Ubuntu hosts where downloaded Chrome is blocked by AppArmor, use sandboxed system Chrome at `/opt/google/chrome/chrome`; never use a global `--no-sandbox` fallback or weaken AppArmor.
- Browser checks, when approved, target loopback development surfaces only unless the user explicitly authorizes something else.

## Verification policy

- Static review, type checking, and targeted automated tests are the default.
- UI relevance and general thoroughness do not justify app or browser launch.
- A direct browser check requires an explicit task requirement, a defect that must be reproduced, or a named interaction, responsive, focus, accessibility, or runtime-state uncertainty that code and automated tests cannot resolve.
- Forbin may run one bounded check. Harpua delegates and never operates the browser directly. Builders and testers perform browser work only when assigned that bounded check.
- Prefer one targeted post-implementation check over broad browsing. Report observations plainly; do not create a custom result envelope.
- Screenshot comparison and baseline storage are opt-in. No baseline directory or image-diff threshold is currently approved.

## Browser safety

- Load agent-browser's installed, version-matched core instructions before use.
- Use a deterministic worktree-scoped session without a personal, restored, or persistent browser profile.
- Keep interaction within the approved local origin and use only synthetic or dedicated test data.
- Installation, upgrade, repair, sandbox changes, credentials, production or external services, real or shared data, destructive actions, uploads, downloads, payments, and external messages require explicit approval.
- Capture only evidence needed for the named uncertainty, store disposable evidence under `.artifacts/ui/`, then close only the session and app process owned by the check.

## Code references

- `src/features/frontend.ts`: shared `gb-ui` skill and `/interrogate-ui` command
- `src/features/forbin.ts`: Forbin, Harpua, builder, tester, and reviewer browser gates
- `src/features/scribe.ts`: guide governance and exact-title migration rules
- `src/commands/global-profile.ts`: managed global artifacts and legacy retirement

## Exceptions and linked decisions

- No active exceptions.
- decision-4: Adopt a unified demand-driven UI workflow
