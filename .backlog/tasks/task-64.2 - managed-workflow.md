---
id: TASK-64.2
title: managed-workflow
status: In Progress
assignee: []
created_date: '2026-07-22 21:42'
updated_date: '2026-07-22 22:07'
labels: []
dependencies:
  - TASK-63
  - TASK-64.1
parent_task_id: TASK-64
ordinal: 68000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Manifest child ID: managed-workflow
Root task ID: TASK-64
Immediate parent task ID: TASK-64

Outcome:
Update managed direct UI-check workflow instructions to require task-scoped scenarios, fresh and refreshed references, bounded diagnostics, and structured results instead of scratch summaries.

Mapped parent acceptance criteria: #1, #2, #7

Scope exclusions:
- Do not alter normal Forbin or loop terminal-state handling.
- Do not broaden browser execution beyond explicitly approved task inputs.

Verification expectations:
- Run managed-template and generated-artifact tests for scenario setup, reference freshness, outcome evaluation, diagnostics bounds, and handoff constraints.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Parent criterion #1
- [ ] #2 Parent criterion #2
- [ ] #3 Parent criterion #7
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Extend the managed gb-ui-check template with a pre-launch task scenario, snapshot-reference freshness/refresh rules, bounded diagnostic capture, and v1 structured-result handoff requirements. 2. Synchronize the installed managed skill from its source template without touching accepted result-schema files. 3. Add focused template assertions for the child contract and run managed-template/artifact tests plus static checks.
<!-- SECTION:PLAN:END -->
