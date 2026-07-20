---
id: TASK-59
title: Accept hierarchical Backlog IDs in split manifests
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-20 21:39'
updated_date: '2026-07-20 22:23'
labels:
  - forbin
  - loop
  - validation
dependencies: []
references:
  - TASK-56
  - src/commands/forbin-manifest.ts
  - test/forbin-manifest.test.ts
priority: high
type: bug
ordinal: 48000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Allow the deterministic Forbin split-manifest validator to accept fully qualified hierarchical Backlog task IDs in lineage fields. The current NAME-123-only check rejects valid parent/subtask IDs such as TASK-20.5, preventing bounded split materialization and deeper approved splits. Keep the change scoped to task-ID validation, diagnostics, and regression coverage; avoid unrelated changes to split policy or generated workflow templates.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Both root and immediate-parent lineage fields accept hierarchical IDs such as TASK-20.5 and deeper forms such as TASK-20.5.1.
- [ ] #2 Existing non-hierarchical task IDs remain valid, while malformed dotted forms such as trailing dots, empty segments, or nonnumeric hierarchy segments remain invalid.
- [ ] #3 The validation diagnostic accurately describes the accepted hierarchical task-ID form instead of claiming that only NAME-123 is valid.
- [ ] #4 Focused regression tests cover accepted hierarchical lineage IDs and rejected malformed variants without weakening unrelated manifest validation.
- [ ] #5 Verification passes the focused manifest-validator tests, pnpm check, pnpm typecheck, and pnpm test.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Before finalization, record validation evidence and include a one-line documentation-drift assessment in the final summary; use /map-repo after the milestone if durable context needs refresh rather than requiring a per-task documentation pass.
<!-- DOD:END -->
