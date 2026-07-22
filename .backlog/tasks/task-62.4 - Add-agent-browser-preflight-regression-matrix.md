---
id: TASK-62.4
title: Add agent-browser preflight regression matrix
status: Done
assignee: []
created_date: '2026-07-22 16:19'
updated_date: '2026-07-22 19:01'
labels: []
dependencies:
  - TASK-62.2
  - TASK-62.3
parent_task_id: TASK-62
ordinal: 58000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Root task: TASK-62. Immediate parent task: TASK-62. Outcome: Add the complete automated preflight regression matrix across compatibility, capabilities, diagnostics, identities, reservations, and cleanup. Scope exclusions: Do not broaden the public CLI contract beyond the completed implementation slices. Verification: Run the focused agent-browser workflow test suite.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Mapped parent criterion #7: add a testable automated preflight regression matrix covering compatibility, capabilities, diagnostics, identities, reservations, and cleanup.
- [x] #2 Verification expectation: Run the focused agent-browser workflow test suite.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Inventory the completed preflight contract and existing focused tests across compatibility, capabilities, diagnostics, identity, reservations, and cleanup. 2. Add outcome-focused matrix cases without changing the CLI contract. 3. Run the focused workflow suite and scoped static checks, then finalize each criterion with evidence.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Expanded the focused regression matrix without changing the public CLI contract: clean diagnostics now preserve unreadable-version and missing-help compatibility failures; stale-owned cleanup can restore compatible approval; identities vary for every derivation input and reject blank input. Existing focused cases retain reservation collision, private-root, atomicity, rollback, replacement, and retryable cleanup coverage. Test disposition: update existing focused suite because it already owns all preflight surfaces. Verification passed: pnpm vitest run test/agent-browser-preflight.test.ts (28 tests); pnpm typecheck; pnpm check; git diff --check. Direct UI check was not requested or run.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Completed the automated agent-browser preflight regression matrix across compatibility/capabilities, diagnostics, run identities, reservation safety, and cleanup. Added cross-surface cases for unreadable versions, unavailable help, successful stale-owned cleanup, and every identity input dimension; retained existing focused reservation and cleanup defenses. Verified with focused Vitest 28/28, pnpm typecheck, pnpm check, and git diff --check. Direct UI check was not requested or run.
<!-- SECTION:FINAL_SUMMARY:END -->
