---
id: TASK-63.3
title: >-
  Implement scoped cleanup and verification for owned browser and application
  resources across terminal lifecycle outcomes.
status: In Progress
assignee: []
created_date: '2026-07-22 19:34'
updated_date: '2026-07-22 20:53'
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
1. Inspect bounded signal cleanup and its focused lifecycle tests. 2. Remove the outer-abandonment race so signal handlers stay installed until cleanup reaches a terminal result, preserving scoped re-signal semantics. 3. Add deterministic regression coverage for cleanup past the prior five-second outer bound. 4. Run focused tests, typecheck, check, and tracked/untracked whitespace validation; record evidence and finalize only if all pass.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented exact-reservation browser, port, application, and scope-state cleanup with per-resource verification, continuing through partial failures. Owned applications now receive only their tracked process-group SIGTERM with a bounded exit wait; reusable applications are not stopped or inspected. Test disposition: update existing focused application/operation suites because they directly defend lifecycle behavior. Evidence: pnpm vitest run test/agent-browser-application.test.ts test/agent-browser-operation.test.ts (18/18), pnpm typecheck, pnpm check, and tracked/untracked whitespace checks passed. Direct UI check remained not requested; no browser/configuration tooling ran. Review trigger evidence: this changes lifecycle cleanup and scoped process termination; controller owns any auto-review invocation.

Repair evidence: scoped SIGTERM now waits for both the tracked leader and its exact owned process group to disappear, with a descendant-survival regression. Reservation release retains artifacts outside temporary scope and exposes verifyReleased so post-rename isolation failures report incomplete state. Browser cleanup owns only a reservation-bound close adapter, checks close-result session state and the exact scoped socket separately, and leaves an unrelated reservation untouched. Lifecycle installs idempotent bounded SIGINT/SIGTERM cleanup before run and re-signals the host; a real signaled child confirms cleanup before SIGTERM exit. Test disposition: update the focused application, operation, and preflight suites because they directly defend criteria 4-5. Evidence: 54 focused tests, pnpm typecheck, pnpm check, and tracked whitespace checks passed. Direct UI check remains not requested; no browser tooling was launched.

Repair pass: signal handlers now remain installed and idempotent through pending cleanup, including a second-SIGTERM regression; browser cleanup requires the exact reservation-bound adapter to report daemon termination and is covered by a live scoped Unix-socket fixture; owned application exit now means leader plus exact process-group absence, with descendant-survival coverage; and the artifact-location comment now matches scopeRoot/artifacts/<run>. Test disposition: update focused application, operation, and preflight suites because they directly defend mapped criteria 4-5. Evidence: 54 focused tests, pnpm typecheck, pnpm check, and tracked/untracked whitespace checks passed. Direct UI check remains not requested; no browser configuration/tooling was run. Controller owns review; no reviewer was invoked.

Final repair: removed the unconditional five-second signal-cleanup race. SIGINT/SIGTERM handlers now remain installed until the shared scoped cleanup promise reaches a terminal result, then are removed and the first signal is re-delivered. Added deterministic fake-timer coverage that advances past 5,000 ms while cleanup remains pending, then verifies cleanup completion, handler removal, and re-signal. Test disposition: update the focused operation suite because it directly guards mapped criteria 4-5; application/preflight suites retained as focused lifecycle coverage. Evidence: pnpm vitest run test/agent-browser-application.test.ts test/agent-browser-operation.test.ts test/agent-browser-preflight.test.ts (55/55), pnpm typecheck, pnpm check, and tracked/untracked whitespace checks passed. Direct UI check remains not requested; no browser/configuration tooling was run. Controller owns review; no reviewer was invoked.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Completed the scoped lifecycle repair. SIGINT/SIGTERM handlers remain installed and idempotent through pending cleanup before re-signaling; browser cleanup now requires its exact reservation-bound adapter to independently report daemon termination, covered by a live scoped Unix-socket fixture; application exit means leader plus exact process-group absence; and the durable-artifact comment is correct. Verified with pnpm vitest run test/agent-browser-application.test.ts test/agent-browser-operation.test.ts test/agent-browser-preflight.test.ts (54/54), pnpm typecheck, pnpm check, and tracked/untracked whitespace checks.
<!-- SECTION:FINAL_SUMMARY:END -->
