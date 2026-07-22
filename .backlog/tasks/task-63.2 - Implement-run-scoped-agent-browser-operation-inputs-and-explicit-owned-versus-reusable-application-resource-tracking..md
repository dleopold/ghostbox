---
id: TASK-63.2
title: >-
  Implement run-scoped agent-browser operation inputs and explicit owned versus
  reusable application resource tracking.
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-22 19:34'
updated_date: '2026-07-22 20:16'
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
1. Preserve the reservation-derived operation boundary while rejecting invalid command tokens and caller-supplied scoped identities. 2. Bind each owned application process identity permanently to its first exact reservation; reject any conflicting reassociation without reusable-app lifecycle changes. 3. Add focused same-process/different-reservation and invalid-command regressions; run focused tests, typecheck, check, and whitespace checks including both untracked files.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented a pure scoped agent-browser operation input derived only from the reservation, carrying session, namespace, socket, profile, and artifact paths. Added explicit owned and reusable application resource records; reusable records have no process or lifecycle capability. Test disposition: add—two focused regressions defend derived scoped inputs and unowned reusable-app classification. Evidence: pnpm vitest run test/agent-browser-operation.test.ts (2/2), pnpm typecheck, pnpm check, and git diff --check passed.

Repair progress: replaced the publicly constructible scoped-input factory with a reservation-consuming operation boundary that injects all five scoped arguments and rejects supplied scoped flags. Owned records now carry an immutable reservation-derived scope and are cleanup-eligible only through exact WeakMap-backed reservation provenance. Test disposition: add—three focused regressions cover injection, ambient-argument rejection, and cross-run/structural provenance rejection. Focused evidence: pnpm vitest run test/agent-browser-operation.test.ts (3/3) passed.

Final repair validation passed: pnpm vitest run test/agent-browser-operation.test.ts (3/3), pnpm typecheck, and pnpm check. git diff --check HEAD plus git diff --no-index --check /dev/null for both untracked implementation files produced no whitespace findings. Mapped parent criterion #2 is defended by exact reservation argument injection and rejection for all five scoped flags; #3 by immutable scope recording and exact-reservation cleanup eligibility, including cross-run and structural-copy rejection. Direct UI check remained not requested; no browser/configuration tooling ran. Controller owns review; no reviewer was invoked.

Second repair pass: process identity now has exact WeakMap-backed reservation provenance, so binding the same OwnedApplicationProcess to another reservation throws before any cleanup-eligible wrapper can be created. Command validation now permits only lowercase hyphenated subcommand tokens; focused coverage rejects -- and --session=ambient. Test disposition: update existing focused operation coverage because it directly defends both repaired contracts. Evidence: pnpm vitest run test/agent-browser-operation.test.ts (4/4), pnpm typecheck, pnpm check, and git diff --check plus no-index whitespace checks for both untracked files all passed. Direct UI check remained not requested; no browser/configuration tooling ran. Controller owns review; no reviewer was invoked.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Repaired the run-scoped browser-operation contract: the only operation boundary now receives a reservation, injects session/namespace/socket/profile/artifact arguments, and rejects supplied scoped flags. Owned application records now retain immutable reservation scope and are cleanup-eligible only with exact WeakMap-backed reservation provenance; reusable records remain unowned. Verified with focused 3/3 tests, pnpm typecheck, pnpm check, git diff --check HEAD, and no-index whitespace checks for both untracked files. No direct UI validation was requested or run.
<!-- SECTION:FINAL_SUMMARY:END -->
