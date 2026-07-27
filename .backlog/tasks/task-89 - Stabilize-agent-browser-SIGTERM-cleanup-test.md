---
id: TASK-89
title: Stabilize agent-browser SIGTERM cleanup test
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 12:52'
updated_date: '2026-07-27 12:54'
labels: []
dependencies: []
references:
  - test/agent-browser-operation.test.ts
  - src/commands/agent-browser-operation.ts
ordinal: 130000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The full Vitest suite repeatedly fails the agent-browser operation test that expects owned-resource cleanup to complete before a child process preserves host SIGTERM, while the same test passes in isolation. Investigate the suite-only race and make the test deterministically validate the production signal/cleanup contract without weakening that contract or changing unrelated review/remediation behavior.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The SIGTERM cleanup test passes reliably both in isolation and as part of the full test suite
- [x] #2 The test still proves cleanup completes before the child preserves the host SIGTERM
- [x] #3 The root race is corrected without arbitrary sleeps or weakening the production cleanup assertion
- [x] #4 Focused stress/repetition, pnpm check, pnpm typecheck, and the full test suite pass
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Move the child fixture readiness handshake into the lifecycle run callback so readiness is emitted only after runOwnedResourceLifecycle installs its SIGINT/SIGTERM handlers. 2. Retain the delayed cleanup and second-signal behavior so the test still proves both cleanup-before-reraise and duplicate-host-signal containment. 3. Stress the focused test repeatedly, then run pnpm check, pnpm typecheck, and the full suite; finalize only on clean evidence.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. Investigation found a test-fixture race: the child writes 'ready' immediately before calling runOwnedResourceLifecycle, while signal handlers are installed only inside that call. Under full-suite load the parent can receive readiness and send SIGTERM before handler installation, terminating the child without the cleanup marker. Scope is one test fixture string in test/agent-browser-operation.test.ts; production signal behavior remains unchanged. Coverage classification: update—the existing regression assertion is retained but its readiness synchronization is corrected.

Corrected the fixture handshake so the child emits readiness from the lifecycle run callback, after runOwnedResourceLifecycle has installed its signal handlers. The delayed cleanup, second SIGTERM, preserved terminal signal, and cleanup marker assertions are unchanged. Verification: focused test passed 20 consecutive process-level runs; pnpm check passed; pnpm typecheck passed; full pnpm test passed 678/678; git diff --check passed. An initial attempt to use unsupported Vitest --repeat failed before running tests, so repetition used an explicit 20-run shell loop. Documentation drift: no-durable-drift; this is test synchronization only and existing project guidance remains accurate.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Stabilized the agent-browser SIGTERM cleanup regression by moving the child readiness handshake inside the lifecycle run callback, guaranteeing signal handlers are installed before the parent sends SIGTERM while retaining cleanup-before-reraise and second-signal assertions. Verified with 20 consecutive focused process runs, pnpm check, pnpm typecheck, full suite 678/678, and git diff --check. No durable documentation drift.
<!-- SECTION:FINAL_SUMMARY:END -->
