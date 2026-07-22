---
id: TASK-64.5
title: synchronization
status: In Progress
assignee: []
created_date: '2026-07-22 21:43'
updated_date: '2026-07-22 22:44'
labels: []
dependencies:
  - TASK-63
  - TASK-64.4
parent_task_id: TASK-64
ordinal: 71000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Manifest child ID: synchronization
Root task ID: TASK-64
Immediate parent task ID: TASK-64

Outcome:
Synchronize managed templates and generated artifacts, then complete the task-wide focused and project verification required for the finalized contract.

Mapped parent acceptance criteria: #9

Scope exclusions:
- Do not add unrelated features or modify TASK-65.
- Do not perform browser interaction.

Verification expectations:
- Run focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Parent criterion #9
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Compare TASK-64 direct-UI contract source templates with managed .opencode artifacts and focused assertions. 2. Run the conservative idempotent forbin installer only if parity inspection identifies affected managed artifacts, then re-check parity. 3. Run focused and required project verification, record criterion evidence, and finalize only if every check passes.
<!-- SECTION:PLAN:END -->
