---
id: TASK-63.3
title: >-
  Implement scoped cleanup and verification for owned browser and application
  resources across terminal lifecycle outcomes.
status: In Progress
assignee: []
created_date: '2026-07-22 19:34'
updated_date: '2026-07-22 20:38'
labels: []
dependencies:
  - TASK-62
  - TASK-63.2
parent_task_id: TASK-63
ordinal: 63000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Split metadata:
- Root task: TASK-63
- Immediate parent task: TASK-63
- Split depth: 1
- Manifest child ID: owned-resource-cleanup

Outcome:
Implement scoped cleanup and verification for owned browser and application resources across terminal lifecycle outcomes.

Mapped parent criteria:
- 4
- 5

Scope exclusions:
- Do not use global close-all or kill-all behavior and do not add stale recovery or approval policy.

Verification expectations:
- Run focused cleanup tests for success, failures, timeouts, interruption, cancellation, and partial cleanup failure.

Inherited prerequisite:
- TASK-62

Serial sibling dependency:
- TASK-63.2
<!-- SECTION:DESCRIPTION:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Preserve the exact reservation ownership boundary while separating temporary reservation state from durable artifacts. 2. Strengthen scoped application shutdown to verify the owned process group has no surviving members after SIGTERM, without escalation or ambient discovery. 3. Bind browser daemon/session cleanup to the reservation-derived operation adapter and independently verify both closures. 4. Install bounded idempotent host signal cleanup around lifecycle execution while preserving signal semantics. 5. Add real child-process and failure-path regressions, then run focused tests, typecheck, check, and whitespace validation.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented exact-reservation browser, port, application, and scope-state cleanup with per-resource verification, continuing through partial failures. Owned applications now receive only their tracked process-group SIGTERM with a bounded exit wait; reusable applications are not stopped or inspected. Test disposition: update existing focused application/operation suites because they directly defend lifecycle behavior. Evidence: pnpm vitest run test/agent-browser-application.test.ts test/agent-browser-operation.test.ts (18/18), pnpm typecheck, pnpm check, and tracked/untracked whitespace checks passed. Direct UI check remained not requested; no browser/configuration tooling ran. Review trigger evidence: this changes lifecycle cleanup and scoped process termination; controller owns any auto-review invocation.

Repair evidence: scoped SIGTERM now waits for both the tracked leader and its exact owned process group to disappear, with a descendant-survival regression. Reservation release retains artifacts outside temporary scope and exposes verifyReleased so post-rename isolation failures report incomplete state. Browser cleanup owns only a reservation-bound close adapter, checks close-result session state and the exact scoped socket separately, and leaves an unrelated reservation untouched. Lifecycle installs idempotent bounded SIGINT/SIGTERM cleanup before run and re-signals the host; a real signaled child confirms cleanup before SIGTERM exit. Test disposition: update the focused application, operation, and preflight suites because they directly defend criteria 4-5. Evidence: 54 focused tests, pnpm typecheck, pnpm check, and tracked whitespace checks passed. Direct UI check remains not requested; no browser tooling was launched.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented scoped owned-resource cleanup: exact-reservation browser closure, owned application process-group termination and exit verification, port verification, and reservation-state removal; reusable applications stay untouched. Focused lifecycle tests cover success, browser/application failures, readiness and command timeouts, interruption, cancellation, and partial cleanup failure. Verified by 18 focused tests plus pnpm typecheck, pnpm check, and whitespace checks.
<!-- SECTION:FINAL_SUMMARY:END -->
