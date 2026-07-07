---
id: TASK-28
title: Refactor init template tests to structural invariants
status: Done
assignee:
  - '@claude'
created_date: '2026-07-07 04:10'
updated_date: '2026-07-07 04:24'
labels:
  - tests
  - workflow
dependencies: []
references:
  - 'https://claude.ai/code/artifact/6d37f841-cdd5-4e60-8a7d-864c0282ac77'
priority: high
ordinal: 20000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Phase P0 of the 2026-07-06 workflow review implementation plan (see reference artifact). Re-scope the template assertions in test/init.test.ts from prose pinning (hundreds of toContain checks on wording) to structural invariants, so later prompt changes stop fighting the tests. No template text changes in this task; pure test refactor. Suggested branch: workflow/p0-structural-tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Template tests assert structural invariants via shared helpers: ghostbox.managed frontmatter, mode/hidden/steps fields, permission blocks, and named section presence, instead of pinning prose wording.
- [x] #2 A string-asserted safety allowlist remains for load-bearing lines: never hand-edit .backlog markdown, committer never pushes, no amend/force-push/reset/rebase history rewriting, and unmanaged-file overwrite refusal.
- [x] #3 Per-template line-count ceilings are asserted, initialized at current template sizes.
- [x] #4 Behavioral tests (managed-write refusal, JSON patching, model config, TUI, plugin, managed blocks, cleanup) are unchanged.
- [x] #5 Canary check recorded in notes: changing one non-safety template sentence breaks no test; canary reverted.
- [x] #6 Zero diffs to src/features/ templates; pnpm check, typecheck, and full test suite pass.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Branch: workflow/p0-structural-tests. Replaced seven prose-pinning test spans (icculus, forbin/reviewer/workers/loop, scribe, AGENTS guidance assertions) with consolidated structural tests: section-heading presence via expectSections, per-template line ceilings via expectLineBudget (initialized at current sizes +~10 headroom), agent defaults/permission assertions kept, and a string-asserted safety allowlist (never hand-edit .backlog markdown, committer never pushes plus push permission denies, no history rewriting via expectGitSafety regex, unmanaged-file overwrite refusal, single-task Forbin, preflight states, reviewer verdict/severity tokens, loop task-permission block). Slimmed expectBacklogContextLookup/expectBacklogCommandHygiene/expectTacticalWorkerBacklogBoundary to contract+safety lines. All behavioral tests untouched. Suite: 3042 -> 2266 lines (330 insertions, 1106 deletions), 107 tests pass.

Canary verified: changed one non-safety icculus sentence (relaxed planning agent -> CANARY), 107 tests still passed, canary reverted. Zero diffs under src/features/. Verification: corepack pnpm vitest run test/init.test.ts (107 passed), corepack pnpm check (clean after pnpm format), corepack pnpm typecheck, corepack pnpm test (107 passed), git diff --check clean.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Refactored test/init.test.ts from prose pinning to structural invariants so prompt-template changes no longer fight the tests. Template tests now assert frontmatter/permission structure, section presence, line-budget ceilings, and an explicit safety-line allowlist; behavioral install/config/TUI tests are unchanged. Canary confirmed non-safety prose is free to change; zero template diffs; 107 tests, check, typecheck, and full suite pass. Unblocks TASK-29..35.
<!-- SECTION:FINAL_SUMMARY:END -->
