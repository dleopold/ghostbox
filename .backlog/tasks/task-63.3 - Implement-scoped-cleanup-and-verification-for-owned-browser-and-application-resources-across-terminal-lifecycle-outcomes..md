---
id: TASK-63.3
title: >-
  Implement scoped cleanup and verification for owned browser and application
  resources across terminal lifecycle outcomes.
status: In Progress
assignee: []
created_date: '2026-07-22 19:34'
updated_date: '2026-07-22 20:45'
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
1. Keep idempotent SIGINT/SIGTERM handlers installed until cleanup terminal processing completes, then restore default delivery and re-signal the first received signal. 2. Make browser closure depend on the exact reservation-bound close adapter's independently reported daemon state, and add a live scoped Unix-socket fixture that remains active until adapter cleanup. 3. Define owned application exit as tracked-leader exit plus absence of its exact owned process group; cover descendant survival. 4. Correct the reservation artifact-location comment. 5. Run focused suites, typecheck, check, and whitespace validation for all changed tracked and untracked files.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented exact-reservation browser, port, application, and scope-state cleanup with per-resource verification, continuing through partial failures. Owned applications now receive only their tracked process-group SIGTERM with a bounded exit wait; reusable applications are not stopped or inspected. Test disposition: update existing focused application/operation suites because they directly defend lifecycle behavior. Evidence: pnpm vitest run test/agent-browser-application.test.ts test/agent-browser-operation.test.ts (18/18), pnpm typecheck, pnpm check, and tracked/untracked whitespace checks passed. Direct UI check remained not requested; no browser/configuration tooling ran. Review trigger evidence: this changes lifecycle cleanup and scoped process termination; controller owns any auto-review invocation.

Repair evidence: scoped SIGTERM now waits for both the tracked leader and its exact owned process group to disappear, with a descendant-survival regression. Reservation release retains artifacts outside temporary scope and exposes verifyReleased so post-rename isolation failures report incomplete state. Browser cleanup owns only a reservation-bound close adapter, checks close-result session state and the exact scoped socket separately, and leaves an unrelated reservation untouched. Lifecycle installs idempotent bounded SIGINT/SIGTERM cleanup before run and re-signals the host; a real signaled child confirms cleanup before SIGTERM exit. Test disposition: update the focused application, operation, and preflight suites because they directly defend criteria 4-5. Evidence: 54 focused tests, pnpm typecheck, pnpm check, and tracked whitespace checks passed. Direct UI check remains not requested; no browser tooling was launched.

Repair pass: signal handlers now remain installed and idempotent through pending cleanup, including a second-SIGTERM regression; browser cleanup requires the exact reservation-bound adapter to report daemon termination and is covered by a live scoped Unix-socket fixture; owned application exit now means leader plus exact process-group absence, with descendant-survival coverage; and the artifact-location comment now matches scopeRoot/artifacts/<run>. Test disposition: update focused application, operation, and preflight suites because they directly defend mapped criteria 4-5. Evidence: 54 focused tests, pnpm typecheck, pnpm check, and tracked/untracked whitespace checks passed. Direct UI check remains not requested; no browser configuration/tooling was run. Controller owns review; no reviewer was invoked.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Repaired TASK-63.3 scoped lifecycle cleanup. SIGTERM shutdown now verifies the exact owned process group has no surviving descendants; reservation release separates retained durable artifacts from temporary scope state and detects post-rename incomplete release; browser cleanup is bound to the exact reservation-scoped adapter and independently verifies session closure plus scoped daemon socket removal; and SIGINT/SIGTERM install idempotent bounded cleanup before re-signaling the host. Verified by pnpm vitest run test/agent-browser-application.test.ts test/agent-browser-operation.test.ts test/agent-browser-preflight.test.ts (54/54), pnpm typecheck, pnpm check, and tracked/untracked whitespace checks.
<!-- SECTION:FINAL_SUMMARY:END -->
