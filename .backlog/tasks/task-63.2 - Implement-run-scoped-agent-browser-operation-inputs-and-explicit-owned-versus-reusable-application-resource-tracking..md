---
id: TASK-63.2
title: >-
  Implement run-scoped agent-browser operation inputs and explicit owned versus
  reusable application resource tracking.
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-22 19:34'
updated_date: '2026-07-22 20:06'
labels: []
dependencies:
  - TASK-62
  - TASK-63.1
parent_task_id: TASK-63
ordinal: 62000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Split metadata:
- Root task: TASK-63
- Immediate parent task: TASK-63
- Split depth: 1
- Manifest child ID: scoped-browser-ownership

Outcome:
Implement run-scoped agent-browser operation inputs and explicit owned versus reusable application resource tracking.

Mapped parent criteria:
- 2
- 3

Scope exclusions:
- Do not start or stop reusable applications and do not implement global cleanup or stale recovery.

Verification expectations:
- Run focused scoped browser-operation and reusable-application ownership tests.

Inherited prerequisite:
- TASK-62

Serial sibling dependency:
- TASK-63.1
<!-- SECTION:DESCRIPTION:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Inspect the reserved run-scope and owned-application contracts to define a bounded operation input that derives every agent-browser argument from the reservation. 2. Implement explicit application ownership records that distinguish reusable apps from tracked owned process groups without lifecycle actions. 3. Add focused scoped-operation and reusable-app ownership regressions, then run focused tests, typecheck, check, and diff whitespace.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented a pure scoped agent-browser operation input derived only from the reservation, carrying session, namespace, socket, profile, and artifact paths. Added explicit owned and reusable application resource records; reusable records have no process or lifecycle capability. Test disposition: add—two focused regressions defend derived scoped inputs and unowned reusable-app classification. Evidence: pnpm vitest run test/agent-browser-operation.test.ts (2/2), pnpm typecheck, pnpm check, and git diff --check passed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented run-scoped agent-browser operation inputs that carry only the reservation-derived session, namespace, socket, profile, and artifact locations. Added explicit owned-process versus reusable-unowned application resource records; reusable records expose no lifecycle capability. Verified with pnpm vitest run test/agent-browser-operation.test.ts (2/2), pnpm typecheck, pnpm check, and git diff --check. This child has no local acceptance or Definition of Done items; focused tests evidence mapped parent criteria #2 and #3. Direct UI validation was not requested or run.
<!-- SECTION:FINAL_SUMMARY:END -->
