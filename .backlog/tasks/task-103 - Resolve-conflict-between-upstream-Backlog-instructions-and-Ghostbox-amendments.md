---
id: TASK-103
title: Resolve conflict between upstream Backlog instructions and Ghostbox amendments
status: To Do
assignee: []
created_date: '2026-08-14 20:08'
labels: []
dependencies: []
priority: medium
ordinal: 161000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The upstream 'backlog instructions task-creation' guide forbids implementation plans at creation, while Ghostbox convention (AGENTS.md amendment, icculus/forbin templates) now directs advisory Draft Plans for tasks shaped by substantial research. Agents currently fetch the upstream guides verbatim, so they receive contradictory instructions. Review how agents fetch Backlog instructions and pick a mechanism that removes the contradiction: for example, narrow which upstream guides agents are told to fetch, interpose a Ghostbox-owned guide that wraps or supersedes the conflicting sections, or use upstream configuration if Backlog.md supports customizing instruction output. Small, bounded scope.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Conflicting statements between upstream guides and Ghostbox amendments are inventoried
- [ ] #2 One resolution mechanism is chosen and recorded with rationale
- [ ] #3 Agent guidance templates and AGENTS.md are updated so agents no longer receive contradictory task-creation instructions
<!-- AC:END -->
