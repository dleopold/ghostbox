---
id: TASK-62.1
title: Implement deterministic agent-browser compatibility and preflight contract
status: In Progress
assignee: []
created_date: '2026-07-22 16:18'
updated_date: '2026-07-22 16:41'
labels: []
dependencies: []
parent_task_id: TASK-62
ordinal: 55000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Root task: TASK-62. Immediate parent task: TASK-62. Outcome: Implement the deterministic agent-browser compatibility and machine-readable preflight contract. Scope exclusions: Do not launch a browser or target application. Do not implement filesystem reservations. Verification: Run focused compatibility and result-schema tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Mapped parent criteria #1 and #6: implement the deterministic agent-browser compatibility and machine-readable preflight contract with testable compatibility enforcement and versioned machine-readable preflight output.
- [x] #2 Verification expectation: Run focused compatibility and result-schema tests.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Inspect the direct UI-check workflow and CLI wiring. 2. Implement deterministic compatibility validation and a versioned machine-readable preflight result without browser/app launch or filesystem reservations. 3. Add focused compatibility/result-schema tests and run scoped verification.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented the pure deterministic agent-browser compatibility/preflight contract with explicit >=0.1.0 <1.0.0 policy, all managed-workflow capability checks, versioned JSON-ready results, and actionable failures. Added focused result-schema regression tests. Test disposition: add, because this new public contract needs direct compatibility and schema coverage. Verification passed: pnpm vitest run test/agent-browser-preflight.test.ts; pnpm typecheck; pnpm check; git diff --check.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented a deterministic, versioned agent-browser compatibility preflight contract: explicit >=0.1.0 <1.0.0 policy, required workflow capability results, and actionable machine-readable failures. Added focused compatibility/result-schema tests. Verified with pnpm vitest run test/agent-browser-preflight.test.ts, pnpm typecheck, pnpm check, and git diff --check. No browser/app was launched and no filesystem reservations were implemented.
<!-- SECTION:FINAL_SUMMARY:END -->
