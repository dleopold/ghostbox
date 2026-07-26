---
id: TASK-88.7
title: Compile fresh Forbin execution graphs and relevant-overlap evidence
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 16:02'
updated_date: '2026-07-26 21:52'
labels:
  - forbin
  - loop
  - controller
  - safety
dependencies:
  - TASK-88.3
references:
  - src/commands/forbin-split-lifecycle.ts
  - src/commands/forbin-materialization-bundle.ts
  - src/commands/forbin-remediation.ts
  - src/commands/forbin-resume.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88
priority: high
type: enhancement
ordinal: 118000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implement fresh Backlog and Git observation adapters, the run-local execution graph compiler, and a pure relevant-history overlap evaluator. Backlog remains authoritative for scope, relationships, criteria, progress, and status; Git/worktree remains authoritative for repository changes. The compiler derives only the current run view needed for explicit root order, dependencies, generated-child placement, parent fan-in, skips, and write boundaries, and the journal retains only boundary identities, digests, and executed or uncertain effect evidence. Reuse existing split, materialization, remediation, recovery, dirty-worktree, and dependency contracts rather than recreating their policy. This task does not persist a graph, mutate Backlog or Git, dispatch workers, add a global index, block unrelated changes, or authorize production cutover. The exact repository and task mutation footprints are bounded research; ambiguity must stop only mechanically relevant work.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Fresh observation adapters obtain exact current Backlog task, dependency, parent, generated-child, criterion, and status evidence plus Git/worktree identity and changed-path evidence without accepting controller assertions.
- [ ] #2 The compiler preserves explicit root order, expands prerequisites, represents external dependencies, inserts generated children deterministically, enforces parent fan-in barriers, and derives downstream skips while keeping the graph ephemeral and reproducible from current authoritative state.
- [ ] #3 Named resume refreshes only pending and unstarted graph structure while preserving recorded completed, partial, uncertain, and authorization-consuming effects; a fresh run does not import or merge a prior graph.
- [ ] #4 The overlap evaluator compares prior executed or uncertain mutation footprints with fresh relevant task and path evidence before each write-capable boundary, blocks ambiguity or possible overlap, and permits proven unrelated history and dirty-worktree changes.
- [ ] #5 Relevance and mutation footprints are explicit and auditable, exclude only the exact controller-owned operational subtree, and do not duplicate existing split-lifecycle, remediation, recovery, or materialization policy and digest logic.
- [ ] #6 Focused tests cover ordered roots, dependencies, external prerequisites, parent fan-in, generated children, downstream skips, fresh versus resumed pending structure, unrelated dirty changes, concrete overlap, unknown writes, and ambiguous history; required project checks pass.
- [ ] #7 Finalization records a one-line documentation-drift assessment and defers map-repo until TASK-88 completion.
- [ ] #8 After every accepted event that can change eligibility, including task completion or failure, dependency or status change, generated-child materialization, skip propagation, owner decision, and resume or recovery, the compiler refreshes relevant authoritative observations and deterministically recomputes the complete ready set.
- [ ] #9 Wave or parallel-safe grouping is scheduling metadata only and creates no implicit completion barrier; readiness is blocked only by explicit dependency and root-order rules, parent fan-in, unresolved or uncertain effects, owner gates, and relevant overlap or safety evidence.
<!-- AC:END -->
