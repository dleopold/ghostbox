---
id: TASK-64.5
title: synchronization
status: In Progress
assignee: []
created_date: '2026-07-22 21:43'
updated_date: '2026-07-22 22:45'
labels: []
dependencies:
  - TASK-63
  - TASK-64.4
parent_task_id: TASK-64
ordinal: 71000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Manifest child ID: synchronization
Root task ID: TASK-64
Immediate parent task ID: TASK-64

Outcome:
Synchronize managed templates and generated artifacts, then complete the task-wide focused and project verification required for the finalized contract.

Mapped parent acceptance criteria: #9

Scope exclusions:
- Do not add unrelated features or modify TASK-65.
- Do not perform browser interaction.

Verification expectations:
- Run focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Parent criterion #9
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Compare TASK-64 direct-UI contract source templates with managed .opencode artifacts and focused assertions. 2. Run the conservative idempotent forbin installer only if parity inspection identifies affected managed artifacts, then re-check parity. 3. Run focused and required project verification, record criterion evidence, and finalize only if every check passes.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Synchronized stale managed forbin artifacts (.opencode/agent/forbin.md, gb-forbin-loop.md, and gb-task-runner.md) with two successful pnpm dev -- init forbin runs; the second added no changes. Retained existing focused template/result coverage (209 tests). Full verification passed: pnpm check, pnpm typecheck, pnpm test (311 tests), pnpm build, and git diff --check.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Synchronized the three stale managed Forbin agent artifacts with the TASK-64 direct-UI contract. Idempotence was confirmed by a second successful initializer run. Verified with focused Vitest (209 tests), pnpm check, pnpm typecheck, pnpm test (311 tests), pnpm build, and git diff --check.
<!-- SECTION:FINAL_SUMMARY:END -->
