---
id: TASK-62.3
title: Implement collision-safe run-scope reservations
status: In Progress
assignee: []
created_date: '2026-07-22 16:19'
updated_date: '2026-07-22 17:42'
labels: []
dependencies:
  - TASK-62.1
parent_task_id: TASK-62
ordinal: 57000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Root task: TASK-62. Immediate parent task: TASK-62. Outcome: Implement concise collision-safe identities and atomic scoped socket, profile, and artifact reservations. Scope exclusions: Do not launch browser diagnostics or a target application. Verification: Run focused long-path, collision, atomic-reservation, and clean-retry tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Mapped parent criteria #3 and #4: implement concise deterministic collision-safe identities and testable atomic scoped socket, profile, and artifact reservations.
- [x] #2 Verification expectation: Run focused long-path, collision, atomic-reservation, and clean-retry tests.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Reopen the reviewed reservation implementation and make cleanup conditional on the exact owned directory state, refusing symlink or replacement state and normalizing marker/read/remove races to ownership-unknown. 2. Serialize release idempotently so concurrent release and clean retry cannot delete a newer reservation. 3. Measure socket paths as UTF-8 bytes and add focused concurrent-release/retry, replacement, and multibyte-root regressions; run requested validation.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented fixed-width SHA-256-derived run/session/namespace identities and an atomic scope-directory reservation with bounded socket path, isolated profile/artifact directories, collision preservation, ownership-checked release, and clean retry. Test disposition: add focused regression coverage because this new filesystem contract needs direct long-path, collision, atomic-reservation, preservation, and clean-retry defenses. Verification passed: pnpm vitest run test/agent-browser-preflight.test.ts (12 tests); pnpm typecheck; pnpm check; git diff --check. No browser diagnostics or target application was launched.

Repair validation: release now captures directory device/inode state, rejects replaced or symlinked reservation paths, verifies marker state before and after an atomic move to a token-specific releasing pathname, and recursively removes only that moved state. Concurrent release calls share one promise. Socket limits use Buffer.byteLength(..., utf8). Test disposition: update the focused reservation suite for multibyte roots, concurrent release/retry, replacement, and symlink preservation. Verification passed: pnpm vitest run test/agent-browser-preflight.test.ts (16 tests); pnpm typecheck; pnpm check; git diff --check. No browser diagnostics or target application was launched.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Repaired reservation cleanup: release verifies the original directory inode and owned marker, rejects replacement or symlink state as ownership-unknown, atomically moves verified state to a token-specific releasing path before recursive removal, and shares concurrent release work. Socket limits now use UTF-8 byte length. Added multibyte-root, concurrent release/retry, replacement, and symlink-preservation regression coverage. Verified with pnpm vitest run test/agent-browser-preflight.test.ts (16 tests), pnpm typecheck, pnpm check, and git diff --check; no browser diagnostics or target application was launched.
<!-- SECTION:FINAL_SUMMARY:END -->
