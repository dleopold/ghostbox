---
id: TASK-63.2
title: >-
  Implement run-scoped agent-browser operation inputs and explicit owned versus
  reusable application resource tracking.
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-22 19:34'
updated_date: '2026-07-22 20:09'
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
1. Bind the browser-operation boundary to an exact reservation and derive adapter arguments only within that boundary, rejecting caller-supplied scoped identities. 2. Bind owned application records to the same exact reservation scope and verify provenance before cleanup eligibility, without reusable-app lifecycle changes. 3. Add focused bypass and cross-run provenance regressions; run focused tests, typecheck, check, and a whitespace check that includes untracked files.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented a pure scoped agent-browser operation input derived only from the reservation, carrying session, namespace, socket, profile, and artifact paths. Added explicit owned and reusable application resource records; reusable records have no process or lifecycle capability. Test disposition: add—two focused regressions defend derived scoped inputs and unowned reusable-app classification. Evidence: pnpm vitest run test/agent-browser-operation.test.ts (2/2), pnpm typecheck, pnpm check, and git diff --check passed.

Repair progress: replaced the publicly constructible scoped-input factory with a reservation-consuming operation boundary that injects all five scoped arguments and rejects supplied scoped flags. Owned records now carry an immutable reservation-derived scope and are cleanup-eligible only through exact WeakMap-backed reservation provenance. Test disposition: add—three focused regressions cover injection, ambient-argument rejection, and cross-run/structural provenance rejection. Focused evidence: pnpm vitest run test/agent-browser-operation.test.ts (3/3) passed.

Final repair validation passed: pnpm vitest run test/agent-browser-operation.test.ts (3/3), pnpm typecheck, and pnpm check. git diff --check HEAD plus git diff --no-index --check /dev/null for both untracked implementation files produced no whitespace findings. Mapped parent criterion #2 is defended by exact reservation argument injection and rejection for all five scoped flags; #3 by immutable scope recording and exact-reservation cleanup eligibility, including cross-run and structural-copy rejection. Direct UI check remained not requested; no browser/configuration tooling ran. Controller owns review; no reviewer was invoked.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented run-scoped agent-browser operation inputs that carry only the reservation-derived session, namespace, socket, profile, and artifact locations. Added explicit owned-process versus reusable-unowned application resource records; reusable records expose no lifecycle capability. Verified with pnpm vitest run test/agent-browser-operation.test.ts (2/2), pnpm typecheck, pnpm check, and git diff --check. This child has no local acceptance or Definition of Done items; focused tests evidence mapped parent criteria #2 and #3. Direct UI validation was not requested or run.
<!-- SECTION:FINAL_SUMMARY:END -->
