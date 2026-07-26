---
id: TASK-88.9
title: Integrate split revision and materialization as a controller saga
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 16:03'
updated_date: '2026-07-26 23:32'
labels:
  - forbin
  - loop
  - controller
  - split
dependencies:
  - TASK-88.8
references:
  - src/commands/forbin-manifest.ts
  - src/commands/forbin-split-lifecycle.ts
  - src/commands/forbin-materialization-bundle.ts
  - src/commands/forbin-resume.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88
priority: high
type: enhancement
ordinal: 120000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Integrate the existing bounded split revision, lifecycle, materialization, and recovery contracts into the executable controller as a journaled fail-closed saga. Preserve pre-edit splitting, exclusive criterion ownership, acyclic scope, deterministic generated-child provenance, parent and downstream barriers, automatic and owner-approved modes, and current write-boundary authorization rules. Reuse the supported manifest, split-lifecycle, materialization-bundle, and recovery-policy helpers instead of reconstructing their policy in the controller or worker prompt. Chat retains split approvals and Backlog retains created-task authority; the journal records only exact authorization, receipts, write boundaries, provenance evidence, and outcomes. No rollback, silent partial repair, prompt reconstruction, unbounded split recursion, parallel writers, or production cutover is in scope.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The controller requests split analysis only before implementation edits, validates one versioned exact manifest, enforces bounded acyclic child scope and exclusive acceptance-criterion ownership, and records automatic or owner-approved authorization distinctly.
- [ ] #2 Materialization persists exact intent and opaque receipt before the first Backlog creation write, consumes authorization only at that boundary, and binds every acknowledgement to the exact run, generation, parent, manifest, prerequisite, lineage, and relevant-state digests.
- [ ] #3 Complete known-child provenance is accepted only when every child and relationship matches deterministic evidence; partial, stale, ambiguous, mismatched, exhausted, or conflicting creation remains a visible hard stop without rollback or silent repair.
- [ ] #4 After verified materialization the controller recompiles fresh Backlog state, inserts generated children deterministically, preserves parent fan-in and downstream barriers, and resumes only from the acknowledged complete child set.
- [ ] #5 Private materialization bundles are cleaned up only through exact receipt-bound acknowledgement, with same-receipt no-write recovery where already supported and no prompt reconstruction or broad filesystem cleanup.
- [ ] #6 Focused and integration tests cover no-split, automatic and approved splitting, manifest revision, stale evidence, first-write authorization consumption, complete and partial child creation, conflicting children, crash at every prepare/write/evaluate/cleanup boundary, and queue recomputation; required project checks pass.
- [ ] #7 Finalization records a one-line documentation-drift assessment and defers map-repo until TASK-88 completion.
<!-- AC:END -->
