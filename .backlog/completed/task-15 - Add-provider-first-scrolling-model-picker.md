---
id: TASK-15
title: Add provider-first scrolling model picker
status: Done
assignee:
  - '@forbin'
created_date: '2026-07-02 21:07'
updated_date: '2026-07-02 21:17'
labels: []
dependencies: []
ordinal: 7000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Improve `gb model` TUI editing for large opencode model catalogs. Instead of showing one long flat model list, editing a row should first select a provider, then select a model within that provider using a scrolling, filterable picker. This should keep keyboard navigation fast when `opencode models` returns many authenticated/configured provider models.

Context: after TASK-14, the picker correctly includes all models returned by `opencode models`, but the flat list is too long to fit on screen and hard to navigate.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Editing a model row opens a provider picker derived from available model options, including local/custom provider values.
- [x] #2 After choosing a provider, the TUI opens a model picker scoped to that provider.
- [x] #3 Provider and model pickers are scroll-windowed so long lists fit on screen, with visible position/count information.
- [x] #4 Typing filters the active provider/model picker; backspace edits the filter; escape returns to the previous step or cancels cleanly.
- [x] #5 Custom provider/model entry remains available for models not discovered by opencode.
- [x] #6 Tests cover provider grouping, scrolling window behavior, filter behavior, provider-to-model state transitions, and save output.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Replace the flat model picker state with a provider-first flow: table -> provider picker -> model picker -> table, while keeping custom entry.
2. Add helper functions for grouping model options by provider, filtering options, and computing scroll windows with visible count/position.
3. Update rendering and key handling so typing filters the active picker, backspace edits filter text, escape backs up/cancels, and Enter advances/selects.
4. Add focused tests for grouping, scrolling, filtering, state transitions, custom fallback, and modelChangesFromState output.
5. Verify with focused tests, typecheck, and Biome check.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented provider-first scrolling picker in `src/commands/model-tui.ts`. Editing a row now opens a provider picker derived from model options, then a model picker scoped to the selected provider. Both pickers support type-to-filter, backspace, scroll-windowed rendering with position/count and visible range, escape back/cancel behavior, and Tab for custom provider/model entry. Added tests for provider grouping, scroll windows, filter/state transitions, provider-to-model selection, escape behavior, and save output. Verification: `corepack pnpm vitest run test/init.test.ts -t "model TUI"`, `corepack pnpm typecheck`, and `corepack pnpm check` passed.

Documentation assessment found durable docs should reflect the provider-first UX and Tab custom-entry key. Updated README plus Backlog docs doc-2, doc-3, and doc-4 through Backlog CLI. Re-ran `corepack pnpm vitest run test/init.test.ts -t "model TUI"`, `corepack pnpm typecheck`, and `corepack pnpm check`; all passed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Reworked the `gb model` TUI edit flow to use provider-first model selection with scroll-windowed, filterable provider and model pickers. The picker now shows count/range context for long lists, supports typed filtering, Backspace, Escape back/cancel, Enter selection, and Tab custom entry. Updated tests and durable docs, verified with focused Vitest, typecheck, and Biome check.
<!-- SECTION:FINAL_SUMMARY:END -->
