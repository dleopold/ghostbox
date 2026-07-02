---
id: TASK-14
title: Show authenticated provider models in model TUI
status: Done
assignee:
  - '@forbin'
created_date: '2026-07-02 20:55'
updated_date: '2026-07-02 21:03'
labels: []
dependencies: []
ordinal: 6000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Expand `gb model` so the model picker includes all models available to authenticated/configured opencode providers, not only models already present in repo config or agent files. The CLI should discover provider/model choices from opencode when available, keep the existing local-model fallback, and preserve custom entry for edge cases.

Context: user opened the new model TUI and only saw `openai/gpt-5.5` and `openai/gpt-5.4-mini`, because current options are derived from local config/agent files only. opencode docs expose `opencode auth list` for authenticated providers and `opencode models [provider]` for available models.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The `gb model` TUI picker offers model options discovered from authenticated/configured opencode providers when the `opencode` CLI is available.
- [x] #2 If opencode discovery fails or returns no parseable models, the TUI keeps the current local model options and custom entry fallback with a clear status message.
- [x] #3 Provider/model discovery is isolated behind testable helpers and does not require opencode for normal test execution.
- [x] #4 Tests cover parsing opencode model output, merging/deduplicating discovered and local options, and fallback behavior.
- [ ] #5 Relevant verification passes with focused tests, typecheck, and Biome check.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add an isolated opencode model discovery helper that runs `opencode models`, parses provider/model lines, deduplicates/sorts them, and gracefully returns a warning when opencode is unavailable or output is unparseable.
2. Feed discovered model options into `runModelTui` so the picker merges authenticated/configured opencode models with local repo model values.
3. Surface a clear status message in the TUI about loaded opencode models or local fallback.
4. Add tests for parser behavior, discovery fallback, option merging, and the TUI message; verify with focused tests, typecheck, and Biome check.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented opencode-backed model option discovery. Added `src/commands/model-discovery.ts` with `opencode models` execution, provider/model line parsing, dedupe/sort, and graceful fallback messages. `runModelTui` now loads discovered opencode models before entering raw mode and merges them with local config/agent model values; custom entry remains available. Added tests for parsing, discovery success/failure, merge/dedupe, and TUI status/options. Verification: `corepack pnpm vitest run test/init.test.ts -t "model TUI"`, `corepack pnpm typecheck`, and `corepack pnpm check` passed.

Scribe documentation assessment found this user-visible discovery behavior should be documented. Updated `README.md` and Backlog docs doc-2, doc-3, and doc-4 to note that `gb model` uses `opencode models` when available, merges provider models with local values, and falls back to local/custom entry if discovery fails. Re-ran `corepack pnpm vitest run test/init.test.ts -t "model TUI"`, `corepack pnpm typecheck`, and `corepack pnpm check`; all passed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Updated the `gb model` TUI to discover selectable model options from `opencode models` when available, merge them with local repo/agent model values, and fall back gracefully to local options plus custom entry when discovery fails. Added isolated parser/discovery helpers and tests for parsing, discovery fallback, option merging, and TUI status. Updated README and Backlog docs for the new discovery behavior. Verified with focused Vitest, typecheck, and Biome check.
<!-- SECTION:FINAL_SUMMARY:END -->
