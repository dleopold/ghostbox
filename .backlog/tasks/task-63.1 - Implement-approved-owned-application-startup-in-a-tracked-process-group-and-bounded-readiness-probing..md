---
id: TASK-63.1
title: >-
  Implement approved owned-application startup in a tracked process group and
  bounded readiness probing.
status: Done
assignee:
  - '@gb-task-runner'
created_date: '2026-07-22 19:34'
updated_date: '2026-07-22 19:48'
labels: []
dependencies:
  - TASK-62
parent_task_id: TASK-63
ordinal: 61000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Split metadata:
- Root task: TASK-63
- Immediate parent task: TASK-63
- Split depth: 1
- Manifest child ID: owned-app-readiness

Outcome:
Implement approved owned-application startup in a tracked process group and bounded readiness probing.

Mapped parent criteria:
- 1

Scope exclusions:
- Do not implement browser operation scoping, cleanup, stale recovery, or safety approval policy.

Verification expectations:
- Run focused owned-application startup and readiness tests.

Inherited prerequisite:
- TASK-62
<!-- SECTION:DESCRIPTION:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Reopen and repair owned-application async lifecycle ordering so spawn error handling is installed before any awaited descriptor operations. 2. Normalize readiness probes through a promise boundary so synchronous throws and rejected probes share bounded retry behavior. 3. Add focused regressions for failed spawn and throwing probes, then verify focused tests, typecheck, check, and diff whitespace.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented startOwnedApplication with detached process-group tracking and scoped stdout/stderr logs, plus abort-aware bounded readiness polling. Test disposition: add; new focused tests defend unique owned process-group startup, declared-probe readiness, and deadline abort behavior. Evidence: focused 2/2 test suite, pnpm typecheck, pnpm check, and git diff --check passed. Direct UI check was not requested; no browser or configuration tooling ran.

Repair progress: installed the spawn/error outcome listener immediately after spawn and before descriptor-close awaits; readiness probes now enter through Promise.resolve().then(...) so synchronous throws and rejections share retry handling. Added focused failed-spawn and throwing-probe regressions. Focused test evidence: pnpm vitest run test/agent-browser-application.test.ts passed 4/4.

Final repair validation passed: pnpm vitest run test/agent-browser-application.test.ts (4/4), pnpm typecheck, pnpm check, and git diff --check. The timeout clock now uses monotonic performance.now(), yields at interval 0 so synchronous failures cannot starve the deadline timer, and caps timed-out elapsedMs at the declared bound. POSIX process-group behavior remains explicitly constrained by the existing OwnedApplicationProcess documentation; no cross-platform lifecycle behavior was added.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Repaired startup and readiness lifecycle races. Spawn/error handling is registered immediately after spawn and recorded before descriptor-close awaits; failed-spawn coverage proves no unhandled rejection. Readiness probes now normalize synchronous throws and rejected promises through the same bounded retry path; the focused throwing-probe regression confirms timeout diagnostics retain the last error within the 30ms bound. Verified with focused 4/4 tests, pnpm typecheck, pnpm check, and git diff --check. Mapped parent criterion #1 is evidenced; this child defines no local acceptance or Definition of Done items. Direct UI check was not requested or run. Review policy is auto; controller re-review triggers are async startup listener ordering, bounded readiness behavior, and new regression coverage.
<!-- SECTION:FINAL_SUMMARY:END -->
