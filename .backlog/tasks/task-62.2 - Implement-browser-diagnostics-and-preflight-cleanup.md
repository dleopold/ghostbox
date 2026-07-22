---
id: TASK-62.2
title: Implement browser diagnostics and preflight cleanup
status: In Progress
assignee: []
created_date: '2026-07-22 16:18'
updated_date: '2026-07-22 17:23'
labels: []
dependencies:
  - TASK-62.1
parent_task_id: TASK-62
ordinal: 56000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Root task: TASK-62. Immediate parent task: TASK-62. Outcome: Implement pre-target browser and sandbox diagnostics with safe failure cleanup and approval classifications. Scope exclusions: Do not change identity derivation or reservation paths. Do not start a target application. Verification: Run focused diagnostic, sandbox-failure, stale-state, and cleanup tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Mapped parent criteria #2 and #5: implement pre-target browser and sandbox diagnostics with testable classifications plus safe failed or unsafe preflight cleanup.
- [x] #2 Verification expectation: Run focused diagnostic, sandbox-failure, stale-state, and cleanup tests.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Extend the existing agent-browser preflight module with deterministic pre-target command/sandbox diagnostic inputs and explicit compatible, incompatible, blocked-generic, and unsafe-safety-sensitive approval classifications. 2. Ensure failed or unsafe diagnostic paths expose only scoped cleanup actions without deriving identities, reserving paths, or starting a target application. 3. Add focused regression tests for diagnostic command failures, sandbox failures, stale state, cleanup, and classification; run focused verification.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented deterministic pre-target sandbox diagnostics over the TASK-62.1 compatibility result. Clean and stale-owned sandbox states classify compatible/incompatible/blocked deterministically; foreign, unknown, or uninspectable state is safety-sensitive and never cleaned. Cleanup is attempted only through the explicitly owned scoped callback. Test disposition: update existing preflight coverage because it now covers diagnostic classifications, stale-state cleanup, cleanup failure, and safe no-touch behavior. Verification passed: pnpm vitest run test/agent-browser-preflight.test.ts (8 tests); pnpm typecheck; pnpm check; git diff --check. No target application, browser UI tooling, identity derivation, or reservation path was started or changed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented pre-target agent-browser sandbox diagnostics with compatible, incompatible, blocked, and safety-sensitive classifications plus mapped approval results. Stale state is cleaned only through the explicitly owned scoped callback; foreign, unknown, and inspection-failure state is left untouched and requires safety approval. Verified with pnpm vitest run test/agent-browser-preflight.test.ts (8 tests), pnpm typecheck, pnpm check, and git diff --check. No target application or UI tooling was launched; identity derivation and reservation paths were unchanged.
<!-- SECTION:FINAL_SUMMARY:END -->
