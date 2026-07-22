---
id: TASK-62.5
title: Verify preflight CLI and package integration
status: Done
assignee: []
created_date: '2026-07-22 16:19'
updated_date: '2026-07-22 19:05'
labels: []
dependencies:
  - TASK-62.1
  - TASK-62.2
  - TASK-62.3
  - TASK-62.4
parent_task_id: TASK-62
ordinal: 59000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Root task: TASK-62. Immediate parent task: TASK-62. Outcome: Wire the completed preflight into the CLI/package surface and verify all required project checks. Scope exclusions: Do not add new preflight capabilities or workflow behavior. Verification: Run focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Mapped parent criterion #8: wire the completed preflight into the CLI/package surface and testably verify all required project checks.
- [x] #2 Verification expectation: Run focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Inspect the completed preflight module and current public CLI/package wiring. 2. Add only the CLI adapter required to expose the completed deterministic preflight contract, with command-level regression coverage and no browser/app launch behavior. 3. Run focused and required project checks, then finalize the child criteria with evidence.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added the non-launching gb ui-check preflight adapter, which captures only agent-browser availability, --version, and --help before emitting the completed deterministic compatibility JSON. It does not launch a browser/app or reserve a run scope. Updated focused preflight and CLI wiring coverage; pnpm vitest run test/agent-browser-preflight.test.ts test/init.test.ts passed (205 tests).

Final validation passed: pnpm vitest run test/agent-browser-preflight.test.ts test/init.test.ts (205/205); pnpm check; pnpm typecheck; pnpm test (244/244); pnpm build; and git diff --check. Test disposition: update existing focused preflight and CLI suites because they own the adapter and command-registration coverage. Direct UI check was not requested or run.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Exposed the completed deterministic compatibility contract as gb ui-check preflight. The command captures only availability, --version, and --help and emits JSON; it does not launch a browser/app or reserve a scope. Updated focused adapter and CLI registration coverage. Verified: focused Vitest 205/205, pnpm check, pnpm typecheck, full pnpm test 244/244, pnpm build, and git diff --check. Direct UI check was not requested or run.
<!-- SECTION:FINAL_SUMMARY:END -->
