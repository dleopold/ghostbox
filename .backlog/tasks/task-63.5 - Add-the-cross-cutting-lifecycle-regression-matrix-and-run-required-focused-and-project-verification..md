---
id: TASK-63.5
title: >-
  Add the cross-cutting lifecycle regression matrix and run required focused and
  project verification.
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-22 19:34'
updated_date: '2026-07-22 21:25'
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
