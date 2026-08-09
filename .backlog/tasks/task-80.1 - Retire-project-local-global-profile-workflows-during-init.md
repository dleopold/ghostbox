---
id: TASK-80.1
title: Retire project-local global-profile workflows during init
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-09 21:50'
updated_date: '2026-08-09 21:53'
labels: []
dependencies: []
parent_task_id: TASK-80
ordinal: 143000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Reduce gb init to repository-specific enrollment and feature state once the managed global Ghostbox profile supplies reusable agents, commands, skills, permissions, and universal defaults. Conservatively migrate existing Ghostbox-managed project artifacts without changing unmanaged or foreign-managed files, unrelated configuration, or unrelated worktree changes.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Fresh initialization installs only repository-specific Ghostbox state and does not copy globally owned workflow artifacts or universal defaults into the project
- [ ] #2 Existing project-local Ghostbox-managed workflow artifacts are retired or migrated through explicit ownership checks while unmanaged, foreign-managed, changed, and ambiguous files are preserved exactly or fail safely
- [ ] #3 Migration behavior is idempotent and remains Git-root guarded
- [ ] #4 Selected optional targets, including Backlog and CodeGraph, retain their repository-specific behavior and partial target selection does not cause unrelated project mutation
- [ ] #5 Automated tests cover fresh repositories, legacy managed installations, unmanaged and foreign-managed collisions, partial target selections, configuration preservation, and repeated initialization
- [ ] #6 Affected generated-artifact and user-facing init guidance is synchronized without broadening model-management behavior
<!-- AC:END -->
