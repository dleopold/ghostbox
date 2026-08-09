---
id: TASK-79.4
title: global-profile-regressions
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 01:50'
updated_date: '2026-08-09 20:30'
labels: []
dependencies:
  - TASK-78
  - TASK-79.2
  - TASK-79.3
parent_task_id: TASK-79
ordinal: 107000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Forbin split child ID: global-profile-regressions
Root task ID: TASK-79
Immediate parent task ID: TASK-79
Deterministic provenance: forbin-split:v1:60a3f931e41c7f78fbf1f29be97566a13f2beff51c7957690d581e575b9b07c6

Outcome: Add automated coverage for clean installation, user configuration preservation, unmanaged collisions, idempotence, upgrade, removal, precedence, and non-Ghostbox isolation.

Delegated parent criteria: #9.

Scope exclusions:
- Do not change product behavior except directly necessary test fixtures.
- Do not replace focused child verification with unrelated suite changes.

Verification expectations:
- Run the global-profile focused suite and relevant normal checks.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Parent criterion #9: automated coverage for installation, preservation, conflicts, idempotence, upgrade/removal, precedence, and isolation.
<!-- AC:END -->
