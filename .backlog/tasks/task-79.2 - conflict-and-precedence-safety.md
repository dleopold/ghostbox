---
id: TASK-79.2
title: conflict-and-precedence-safety
status: To Do
assignee: []
created_date: '2026-07-26 01:50'
labels: []
dependencies:
  - TASK-78
  - TASK-79.1
parent_task_id: TASK-79
ordinal: 105000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Forbin split child ID: conflict-and-precedence-safety
Root task ID: TASK-79
Immediate parent task ID: TASK-79
Deterministic provenance: forbin-split:v1:e690266ea50621b7241449b911878ca1014c320cc8043344d3b6ddca6b006612

Outcome: Implement conservative unmanaged-file/configuration collision handling and verified global-versus-repository precedence diagnostics.

Delegated parent criteria: #2, #5.

Scope exclusions:
- Do not create or remove managed global artifacts beyond interfaces required for safety checks.
- Do not alter agent prompts, modes, visibility, or permissions.

Verification expectations:
- Run focused conflict, preservation, and precedence tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Parent criterion #2: preserve unmanaged global files/configuration, refuse ambiguous ownership/name conflicts, and report diagnostics.
- [ ] #2 Parent criterion #5: verified global-versus-repository precedence and incompatible-state diagnostics.
<!-- AC:END -->
