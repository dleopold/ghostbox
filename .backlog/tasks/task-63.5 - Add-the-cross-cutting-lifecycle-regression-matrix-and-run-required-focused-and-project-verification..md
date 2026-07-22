---
id: TASK-63.5
title: >-
  Add the cross-cutting lifecycle regression matrix and run required focused and
  project verification.
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-22 19:34'
updated_date: '2026-07-22 21:26'
labels: []
dependencies:
  - TASK-62
  - TASK-63.4
parent_task_id: TASK-63
ordinal: 65000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Split metadata:
- Root task: TASK-63
- Immediate parent task: TASK-63
- Split depth: 1
- Manifest child ID: lifecycle-regression-integration

Outcome:
Add the cross-cutting lifecycle regression matrix and run required focused and project verification.

Mapped parent criteria:
- 8
- 9

Scope exclusions:
- Do not add browser backends, broaden safety approvals, or change unrelated workflows.

Verification expectations:
- Run focused lifecycle tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check.

Inherited prerequisite:
- TASK-62

Serial sibling dependency:
- TASK-63.4
<!-- SECTION:DESCRIPTION:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Inspect the integrated owned-application, run-scope, scoped-operation, cleanup, stale-recovery, and approval test contracts against parent criteria #8 and #9. 2. Add only a focused cross-cutting automated lifecycle regression where the existing unit coverage leaves a matrix gap; retain existing focused coverage otherwise. 3. Run the required focused lifecycle suite and project checks (pnpm check, typecheck, test, build, and tracked/untracked whitespace validation), record objective evidence, then finalize this child only.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Test disposition: retain the existing focused application, preflight, and operation suites because together they directly cover owned/reused applications, readiness failure, browser failure, all seven terminal outcomes, partial cleanup, concurrent scopes, stale recovery, unrelated-resource preservation, and explicit-current approval boundaries for mapped parent criterion #8. Validation passed: pnpm vitest run test/agent-browser-application.test.ts test/agent-browser-preflight.test.ts test/agent-browser-operation.test.ts --reporter=verbose (63/63); pnpm check; pnpm typecheck; pnpm test (277/277); pnpm build; git diff --check; git diff --no-index --check /dev/null src/commands/agent-browser-operation.ts; and git diff --no-index --check /dev/null test/agent-browser-operation.test.ts. Direct UI check was not requested by the queue-selection assignment or TASK-63.5, so no configuration discovery or browser tooling ran. Controller owns auto review; no reviewer was invoked. No durable documentation change required; consider /map-repo after the TASK-63 milestone if lifecycle documentation is curated.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Verified the retained cross-cutting lifecycle regression matrix for parent criteria #8–9: focused lifecycle tests passed 63/63; pnpm check, pnpm typecheck, pnpm test (277/277), pnpm build, and tracked/untracked whitespace checks passed. No direct UI check was requested or run.
<!-- SECTION:FINAL_SUMMARY:END -->
