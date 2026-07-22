---
id: TASK-62.5
title: Verify preflight CLI and package integration
status: Done
assignee:
  - '@mockingbird'
created_date: '2026-07-22 16:19'
updated_date: '2026-07-22 19:24'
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
1. Inspect the current ui-check preflight command and existing focused suites to identify stdout/stderr and process-exit gaps. 2. Repair only deterministic command output/error handling and add command-level JSON stdout, stderr, and exit-status regression coverage without changing preflight capabilities or workflow behavior. 3. Run the focused suite and required project checks, then re-check criteria with exact evidence.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added the non-launching gb ui-check preflight adapter, which captures only agent-browser availability, --version, and --help before emitting the completed deterministic compatibility JSON. It does not launch a browser/app or reserve a run scope. Updated focused preflight and CLI wiring coverage; pnpm vitest run test/agent-browser-preflight.test.ts test/init.test.ts passed (205 tests).

Final validation passed: pnpm vitest run test/agent-browser-preflight.test.ts test/init.test.ts (205/205); pnpm check; pnpm typecheck; pnpm test (244/244); pnpm build; and git diff --check. Test disposition: update existing focused preflight and CLI suites because they own the adapter and command-registration coverage. Direct UI check was not requested or run.

Repair: captureCommand now uses agent-browser stdout only and drains stderr, preventing diagnostics from changing the deterministic preflight JSON. Updated test/agent-browser-preflight.test.ts with subprocess command-level coverage for JSON-only stdout, empty stderr, compatibility input isolation, and exit codes 0/1. Focused verification passed: pnpm vitest run test/agent-browser-preflight.test.ts test/init.test.ts (207/207). Test disposition: update the existing focused preflight suite because it owns this adapter and contract.

Repair final validation passed: pnpm vitest run test/agent-browser-preflight.test.ts test/init.test.ts (207/207); pnpm check; pnpm typecheck; pnpm test (246/246); pnpm build; and git diff --check. The command-level cases prove compatible JSON stdout with empty stderr and exit 0, plus stderr-only capability text is excluded from JSON input and produces empty stderr with exit 1. Direct UI check was not requested or run.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Repaired deterministic gb ui-check preflight stream handling: only agent-browser stdout contributes to the JSON contract while stderr is drained. Added subprocess command-level regression tests for JSON-only stdout, empty stderr, compatibility input isolation, and exits 0/1; no preflight capability or workflow behavior changed. Verified: focused Vitest 207/207, pnpm check, pnpm typecheck, full pnpm test 246/246, pnpm build, and git diff --check. Direct UI check was not requested or run.
<!-- SECTION:FINAL_SUMMARY:END -->
