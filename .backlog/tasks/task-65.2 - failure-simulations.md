---
id: TASK-65.2
title: failure-simulations
status: In Progress
assignee: []
created_date: '2026-07-22 23:32'
updated_date: '2026-07-23 13:50'
labels: []
dependencies:
  - TASK-64
  - TASK-65.1
parent_task_id: TASK-65
ordinal: 73000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Manifest child ID: failure-simulations
Root task ID: TASK-65
Immediate parent task ID: TASK-65
Inherited prerequisites: TASK-64

Outcome:
Provide deterministic incompatible-tool, startup, readiness, assertion, interruption, safety-stop, and cleanup failure coverage.

Mapped parent acceptance criteria: #3

Scope exclusions:
- Do not change the success scenario or documentation.

Verification expectations:
- Run deterministic failure-simulation coverage.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Parent criterion #3
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add a deterministic failure-simulation matrix that exercises incompatible-tool, owned-app startup, readiness, failed assertion, interruption, application-safety-stop, and cleanup-failure outcomes without changing the successful lifecycle. 2. Assert scoped evidence and cleanup behavior for each simulated failure path. 3. Run focused failure-simulation verification and finalize the mapped parent criterion from that evidence.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented deterministic incompatible-tool, owned-app startup, readiness-timeout, failed-assertion, application-safety-stop, interruption, and cleanup-failure simulations. Validation passed: pnpm vitest run test/agent-browser-workflow.test.ts (9 tests); pnpm check; pnpm typecheck; git diff --check. Test disposition: add — one focused matrix protects the required failure classifications and verifies scoped cleanup without launching browser tooling.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added deterministic failure simulations for incompatible tools, owned-app startup/readiness, assertion failure, application safety stops, interruption cleanup, and cleanup failure. Verified with focused Vitest coverage (9 passing), pnpm check, pnpm typecheck, and git diff --check. Documentation drift: none for this test-only change; /map-repo remains recommended after the parent milestone.
<!-- SECTION:FINAL_SUMMARY:END -->
