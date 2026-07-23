---
id: TASK-65.4
title: init-synchronization
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-22 23:32'
updated_date: '2026-07-23 14:20'
labels: []
dependencies:
  - TASK-64
  - TASK-65.3
parent_task_id: TASK-65
ordinal: 75000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Manifest child ID: init-synchronization
Root task ID: TASK-65
Immediate parent task ID: TASK-65
Inherited prerequisites: TASK-64

Outcome:
Maintain generated source and artifact parity and idempotent initialization.

Mapped parent acceptance criteria: #7

Scope exclusions:
- No behavior or backend expansion.

Verification expectations:
- Run generated-artifact parity and idempotent initialization tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Parent criterion #7
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Map every managed Forbin initializer output to its source template and add exact checked-in artifact parity assertions while preserving the existing double-install idempotence check. 2. Run the focused initialization suite plus static checks and diff validation; record evidence before finalization.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added exact parity coverage for all 17 managed Forbin artifacts in both a double-initialized temporary target and this repository's checked-in artifacts; regenerated four stale managed artifacts. Validation passed: pnpm vitest run test/init.test.ts (177/177), pnpm check, pnpm typecheck, and git diff --check. Test disposition: update — the expanded initializer test now detects missing or stale generated artifacts while retaining idempotence coverage. Direct UI check not requested; no configuration discovery or browser tooling ran.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Expanded the Forbin initialization test to assert exact source-template parity for every managed artifact after a double install and for checked-in installed artifacts. Regenerated four stale managed workflow files. Verified with test/init.test.ts (177/177), pnpm check, pnpm typecheck, and git diff --check. Documentation drift: none; /map-repo remains recommended after the TASK-65 milestone.
<!-- SECTION:FINAL_SUMMARY:END -->
