---
id: TASK-28
title: Refactor init template tests to structural invariants
status: In Progress
assignee:
  - '@claude'
created_date: '2026-07-07 04:10'
updated_date: '2026-07-07 04:15'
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
- [ ] #1 Template tests assert structural invariants via shared helpers: ghostbox.managed frontmatter, mode/hidden/steps fields, permission blocks, and named section presence, instead of pinning prose wording.
- [ ] #2 A string-asserted safety allowlist remains for load-bearing lines: never hand-edit .backlog markdown, committer never pushes, no amend/force-push/reset/rebase history rewriting, and unmanaged-file overwrite refusal.
- [ ] #3 Per-template line-count ceilings are asserted, initialized at current template sizes.
- [ ] #4 Behavioral tests (managed-write refusal, JSON patching, model config, TUI, plugin, managed blocks, cleanup) are unchanged.
- [ ] #5 Canary check recorded in notes: changing one non-safety template sentence breaks no test; canary reverted.
- [ ] #6 Zero diffs to src/features/ templates; pnpm check, typecheck, and full test suite pass.
<!-- AC:END -->
