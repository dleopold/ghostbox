---
id: TASK-64.3
title: runner-integration
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-22 21:42'
updated_date: '2026-07-22 22:36'
labels: []
dependencies:
  - TASK-63
  - TASK-64.2
parent_task_id: TASK-64
ordinal: 69000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Manifest child ID: runner-integration
Root task ID: TASK-64
Immediate parent task ID: TASK-64

Outcome:
Make normal Forbin and gb-task-runner consume validated direct UI-check results while preserving loop stop, resume, and dependency-skip semantics for every non-done state.

Mapped parent acceptance criteria: #6

Scope exclusions:
- Do not change direct UI-check scenario or result-schema requirements.
- Do not alter controller queue ownership or start TASK-65.

Verification expectations:
- Run focused Forbin and forbin-loop propagation tests covering all structured terminal results.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Parent criterion #6
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Inspect TASK-64.1's result-validator CLI contract and the existing Forbin/task-runner templates. 2. Replace prose-only validation claims with an executable, fail-closed validator invocation contract for the exact result JSON before reading status. 3. Add focused template regression coverage for invocation, parsing, valid, identity, and failure handling; verify and finalize against criterion #6.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented validated v1 direct UI-check result consumption for normal Forbin, the task runner, and the loop controller. Preserved partial, failed, blocked, unsafe, and application-safety-stop as explicit non-done terminal states with stop/skip propagation. Test disposition: update focused template assertions because the result-propagation contract expanded. Validation passed: pnpm vitest run test/init.test.ts (177/177), pnpm check, pnpm typecheck, and git diff --check. Direct UI check not requested; no configuration discovery or browser tooling ran.

Correction: added the callable fail-closed gb ui-check validate-result --input <exact-result-json> bridge to TASK-64.1 result validation. Normal Forbin, loop, and task-runner templates now require successful invocation, exactly one parseable validation result with version:1/valid:true, and independent task/run identity comparison before reading outcome.status; invocation/output/result parsing/valid/identity failures become failed. Corrected application-safety-stopped to application-safety-stop. Test disposition: add, because the new CLI boundary needs direct success/failure regression coverage. Validation passed: pnpm vitest run test/agent-browser-result.test.ts test/init.test.ts (208/208), pnpm check, pnpm typecheck, and git diff --check. Direct UI: not-requested; no browser or configuration discovery ran.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Resolved the review must-fix by exposing gb ui-check validate-result and requiring normal Forbin, loop, and task-runner workflows to invoke it on the exact result JSON before reading outcome.status. They fail closed on invocation or parse failure, valid:false, and task/run identity mismatch; application-safety-stop is canonical. Added direct CLI and template propagation regressions. Verified: pnpm vitest run test/agent-browser-result.test.ts test/init.test.ts (208/208), pnpm check, pnpm typecheck, and git diff --check. Direct UI was not requested; no browser/configuration discovery ran. No durable documentation drift identified.
<!-- SECTION:FINAL_SUMMARY:END -->
