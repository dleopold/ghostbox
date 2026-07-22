---
id: TASK-64.3
title: runner-integration
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-22 21:42'
updated_date: '2026-07-22 22:25'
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
- [ ] #1 Parent criterion #6
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Inspect the current normal Forbin and loop templates plus their focused regression assertions. 2. Add only validated direct UI-check result consumption and preserve the full structured terminal-result propagation matrix. 3. Run focused template/propagation tests and static checks; record objective evidence before finalization.
<!-- SECTION:PLAN:END -->
