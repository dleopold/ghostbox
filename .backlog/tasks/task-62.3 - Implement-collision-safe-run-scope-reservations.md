---
id: TASK-62.3
title: Implement collision-safe run-scope reservations
status: Done
assignee: []
created_date: '2026-07-22 16:19'
updated_date: '2026-07-22 18:16'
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
1. Adopt the user-approved threat model: the run-scope root is dedicated, permission-restricted, owned by the effective UID, located beneath a trusted stable parent, and shared only by cooperative Ghostbox processes; hostile same-UID pathname replacement is out of scope. 2. Enforce that contract by rejecting empty, symlinked, non-directory, wrong-owner, or non-0700 roots without mutation; create roots/scopes/profile/artifact directories as 0700 and ownership markers as 0600. 3. Tighten deterministic runtime identity validation, make setup sequential with ownership-aware rollback, and preserve active or unrelated reservations under ordinary concurrency and cleanup errors. 4. Update focused tests for private-root permissions/rejections, complete identities, UTF-8 path bytes, collision preservation, rollback/clean retry behavior, then run focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented fixed-width SHA-256-derived run/session/namespace identities and an atomic scope-directory reservation with bounded socket path, isolated profile/artifact directories, collision preservation, ownership-checked release, and clean retry. Test disposition: add focused regression coverage because this new filesystem contract needs direct long-path, collision, atomic-reservation, preservation, and clean-retry defenses. Verification passed: pnpm vitest run test/agent-browser-preflight.test.ts (12 tests); pnpm typecheck; pnpm check; git diff --check. No browser diagnostics or target application was launched.

Repair validation: release now captures directory device/inode state, rejects replaced or symlinked reservation paths, verifies marker state before and after an atomic move to a token-specific releasing pathname, and recursively removes only that moved state. Concurrent release calls share one promise. Socket limits use Buffer.byteLength(..., utf8). Test disposition: update the focused reservation suite for multibyte roots, concurrent release/retry, replacement, and symlink preservation. Verification passed: pnpm vitest run test/agent-browser-preflight.test.ts (16 tests); pnpm typecheck; pnpm check; git diff --check. No browser diagnostics or target application was launched.

Third-pass safety reassessment blocked before implementation. The current verify/rename/reverify/rm release and rollback sequence remains vulnerable to replacement at every pathname mutation; mkdir/writeFile during initialization has equivalent rebinding windows. Node v22 fs/promises supplies pathname-based rename/rm and no descriptor-relative no-follow mutation or no-replace directory rename, so dev/ino checks (including bigint values) only detect state before/after an unprotected mutation. A safe contract would require an approved primitive outside scope (for example platform-specific *at syscalls with no-follow semantics and renameat2(RENAME_NOREPLACE), or a native/addon layer). Test disposition: none—deterministic tests could demonstrate the race but cannot make this implementation fail-closed. Baseline verification passed: focused Vitest 16/16, pnpm typecheck, pnpm check, git diff --check. No browser tooling or application was launched.

User approved the private-root threat model: the reservation root is dedicated, owned by the effective UID, mode 0700, beneath a trusted stable parent, and shared only by cooperative Ghostbox processes; hostile same-UID pathname replacement is explicitly out of scope. Implemented executable enforcement for non-empty real UID-owned 0700 roots, 0700 scope/profile/artifact directories, 0600 ownership markers, shared-fingerprint identities, sequential setup validation, retryable cleanup failures, and release-path collision preservation. Test disposition: update/add because this safety contract requires direct private-root, identity, concurrency, collision, UTF-8 path, replacement-detection, and clean-retry defenses. Focused validation passed: 22 tests, pnpm typecheck, pnpm check, and git diff --check.

Final blocker-focused review passed with no must-fix or non-blocking findings under the approved cooperative private-root threat model. The review-confirmed fixes make post-rename cleanup resumable from the exact token-specific releasing path and bring initial private-mode verification inside ownership-aware rollback. Final validation passed: focused Vitest 24/24; pnpm typecheck; pnpm check; full pnpm test 237/237; pnpm build; git diff --check. Direct UI check was not requested or run.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented concise shared-fingerprint run/session/namespace identities and atomic scoped reservations under the user-approved cooperative private-root model. Ghostbox now enforces UID-owned 0700 roots and directories, 0600 markers, UTF-8 socket byte limits, collision preservation, ownership-aware rollback, and resumable token-specific cleanup without touching newer reservations. Verified by final read-only review, focused Vitest 24/24, pnpm typecheck, pnpm check, full pnpm test 237/237, pnpm build, and git diff --check. Documentation drift: the private-root caller contract should be surfaced during the later CLI/package and milestone documentation tasks; a milestone-level /map-repo refresh remains recommended.
<!-- SECTION:FINAL_SUMMARY:END -->
