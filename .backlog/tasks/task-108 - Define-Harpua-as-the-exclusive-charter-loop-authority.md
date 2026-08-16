---
id: TASK-108
title: Define Harpua as the exclusive charter-loop authority
status: To Do
assignee: []
created_date: '2026-08-16 03:13'
labels:
  - workflow
  - agents
  - loop
  - architecture
dependencies: []
references:
  - decision-2
  - TASK-99
  - TASK-100
  - src/features/forbin.ts
priority: high
type: enhancement
ordinal: 166000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Establish the binding authority and migration contract for a new primary autonomous workflow agent, Harpua. Forbin remains the interactive executor for one existing Backlog task and small direct non-task work; Harpua becomes the sole driver of approved charter loops and delegates substantive implementation to focused workers. Resolve the exact commit/finalize transaction, active-charter cutover behavior, shared-worktree concurrency policy, worker ownership, and direct-edit exceptions before implementation. Use Scribe for the durable decision update because decision-2 currently assigns loop ownership to Forbin.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The accepted durable decision names Harpua as the exclusive charter-loop driver and removes charter-loop authority from Forbin.
- [ ] #2 Forbin remains the interactive single-task executor and may handle small direct non-task work without gaining multi-task or autonomous-loop authority.
- [ ] #3 Harpua is builder-first: substantive implementation and remediation slices go to gb-builder or gb-tester, while Harpua owns dispatch, verification, checkpoints, Backlog state, review, reconciliation, advancement, and reporting.
- [ ] #4 The contract defines any narrow Harpua direct-edit exceptions and prevents those exceptions from becoming the normal implementation path.
- [ ] #5 The commit transaction is explicit and recoverable, including review evidence, unchanged-diff verification, hidden gb-committer invocation, machine finalization, reconciliation, advancement, and commit-failure behavior.
- [ ] #6 The concurrency policy states whether an active charter requires exclusive repository use or a dedicated worktree, and defines how Forbin responds when a charter is active.
- [ ] #7 No in-flight Forbin charter is migrated implicitly; cutover requires completion or an explicitly recorded park at a clean ownership boundary.
- [ ] #8 The final summary records the approved authority model, rejected alternatives, migration consequences, verification evidence, and one documentation-drift line.
<!-- AC:END -->
