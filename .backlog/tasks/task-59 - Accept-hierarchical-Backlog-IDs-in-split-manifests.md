---
id: TASK-59
title: Accept hierarchical Backlog IDs in split manifests
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-20 21:39'
updated_date: '2026-07-20 22:25'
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
- [x] #1 Both root and immediate-parent lineage fields accept hierarchical IDs such as TASK-20.5 and deeper forms such as TASK-20.5.1.
- [x] #2 Existing non-hierarchical task IDs remain valid, while malformed dotted forms such as trailing dots, empty segments, or nonnumeric hierarchy segments remain invalid.
- [x] #3 The validation diagnostic accurately describes the accepted hierarchical task-ID form instead of claiming that only NAME-123 is valid.
- [x] #4 Focused regression tests cover accepted hierarchical lineage IDs and rejected malformed variants without weakening unrelated manifest validation.
- [x] #5 Verification passes the focused manifest-validator tests, pnpm check, pnpm typecheck, and pnpm test.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Before finalization, record validation evidence and include a one-line documentation-drift assessment in the final summary; use /map-repo after the milestone if durable context needs refresh rather than requiring a per-task documentation pass.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Update the lineage task-ID pattern to accept one or more positive numeric dot-separated hierarchy segments while preserving the existing base ID rules, and revise the invalid-ID diagnostic to describe the hierarchical form. 2. Add focused validator regression cases covering valid base, one-level, and deeper IDs in both lineage fields plus malformed dotted variants; test disposition: add, because the bug is an uncovered validation boundary. 3. Run the focused manifest-validator test file, then pnpm check, pnpm typecheck, and pnpm test; record objective evidence before finalization.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready (bounded validator and regression-test change in two owned files; no split-policy or generated-template edits). Updated the lineage task-ID regex to allow positive numeric dot-separated hierarchy segments and revised the diagnostic. Added accepted base/one-level/deep lineage cases for both fields and rejected trailing-dot, empty-segment, and nonnumeric-segment cases. Test disposition: add, because this validation boundary lacked regression coverage. Focused evidence: pnpm vitest run test/forbin-manifest.test.ts passed (37/37 tests).

Required verification completed: pnpm check passed (31 files, no fixes); pnpm typecheck passed; pnpm test passed (3 files, 207/207 tests). The focused manifest-validator suite also passed independently (37/37).
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Extended split-manifest lineage validation to accept positive numeric hierarchical Backlog IDs while rejecting malformed dotted forms, and updated the diagnostic plus focused regression coverage for both lineage fields. Verified with pnpm vitest run test/forbin-manifest.test.ts (37/37), pnpm check, pnpm typecheck, and pnpm test (207/207). Documentation drift: none; this scoped validator fix does not leave durable workflow documentation stale.
<!-- SECTION:FINAL_SUMMARY:END -->
