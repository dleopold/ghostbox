---
id: TASK-100
title: Integrate loop mode into the forbin template and permissions
status: To Do
assignee: []
created_date: '2026-08-14 18:41'
labels: []
dependencies:
  - TASK-98
  - TASK-99
priority: high
ordinal: 158000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Update the forbin agent source template so a chartered loop is a sanctioned mode: loop keyword invocation loads gb-loop, the single-task-only rule gains an explicit charter exception, the gb-reviewer gate becomes mandatory (not ask-first) inside loop mode, per-task commits to a workflow/* branch via the existing committer agent are authorized by the charter, and the permission table allows the gb loop CLI verbs. Interactive forbin outside a charter remains single-task.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Forbin frontmatter permits gb loop CLI commands under the same one-mutation-per-command hygiene as backlog commands
- [ ] #2 Loop mode makes gb-reviewer invocation mandatory per task without a user prompt
- [ ] #3 Charter-authorized per-task commit on a workflow/* branch works through the existing hidden committer agent and never pushes
- [ ] #4 Single-task guidance outside a charter is unchanged
<!-- AC:END -->
