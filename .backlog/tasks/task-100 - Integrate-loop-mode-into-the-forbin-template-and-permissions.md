---
id: TASK-100
title: Integrate loop mode into the forbin template and permissions
status: In Progress
assignee: []
created_date: '2026-08-14 18:41'
updated_date: '2026-08-14 20:59'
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

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Draft Plan (advisory — written at planning time from the decision-2 design discussion; verify against current code at activation).

Findings:
- The single-task rule in the forbin template gains a charter exception only; interactive forbin outside a charter is unchanged.
- Loop mode makes gb-reviewer mandatory per task (the existing ask-before-invoking rule assumes a present user); findings remain claims forbin verifies.
- Charter-authorized git: one commit per finalized task on the named workflow/* branch through the existing hidden committer child agents; never push; never touch pre-existing dirty state.
- Permission table: add the gb loop CLI verb forms from TASK-97 under the same direct top-level one-mutation-per-command hygiene as the backlog rules. Remember OpenCode applies last-matching wildcard rules and permission changes need an OpenCode restart.
- Constraint discovered during design: the loop must not run in OpenCode auto-approve mode — auto mode approves ask rules, which would destroy the ask-gate-as-stop-signal containment. The template should state this explicitly.

Ruled out:
- Granting the loop broader Backlog write forms; checkpoint and reconciliation writes use the already-allowed task edit forms.
<!-- SECTION:PLAN:END -->
