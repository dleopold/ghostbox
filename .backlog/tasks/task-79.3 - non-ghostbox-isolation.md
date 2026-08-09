---
id: TASK-79.3
title: non-ghostbox-isolation
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 01:50'
updated_date: '2026-08-09 18:12'
labels: []
dependencies:
  - TASK-78
  - TASK-79.1
parent_task_id: TASK-79
ordinal: 106000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Forbin split child ID: non-ghostbox-isolation
Root task ID: TASK-79
Immediate parent task ID: TASK-79
Deterministic provenance: forbin-split:v1:0f7ab49d9fb342ed0b1168cd00d7040610cafbe3f0de6e5ffd43a0152591e97f

Outcome: Validate and implement dormant global workflow behavior so ordinary repositories and non-Ghostbox project behavior remain unaffected unless a Ghostbox workflow is invoked.

Delegated parent criteria: #7.

Scope exclusions:
- Do not broaden the supported global-profile command or repository initialization targets.
- Do not add browser or UI-check execution.

Verification expectations:
- Run focused non-Ghostbox isolation tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Parent criterion #7: workflows remain inactive in ordinary repositories unless explicitly invoked; validate non-Ghostbox behavior.
<!-- AC:END -->
