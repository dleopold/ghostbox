---
id: TASK-88.9.3
title: Verify materialized provenance and resume the fresh queue
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 23:43'
updated_date: '2026-07-27 00:46'
labels:
  - forbin
  - loop
  - controller
  - split
  - recovery
dependencies:
  - TASK-88.9.2
references:
  - src/commands/forbin-production-controller.ts
  - src/commands/forbin-production-run-protocol.ts
  - src/commands/forbin-execution-graph.ts
  - src/commands/forbin-materialization-bundle.ts
  - src/commands/forbin-run-store.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88.9
priority: high
type: enhancement
ordinal: 126000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Complete the controller split saga after a materialization worker returns by independently rereading authoritative Backlog state, accepting only the exact complete generated-child set and relationships, cleaning the retained private bundle through exact receipt-bound acknowledgement, and recompiling the queue from fresh truth. Preserve generated-child provenance, parent fan-in, downstream barriers, approved-create-and-stop behavior, named-resume custody, and fail-closed interruption recovery. No rollback, broad filesystem cleanup, prompt reconstruction, silent partial repair, parallel writers, or production cutover is in scope.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Materialization success is accepted only after fresh exact rereads prove every expected child, deterministic provenance value, parent relationship, dependency edge, inherited prerequisite, lineage identity, and absence of unexpected generated children or cycles.
- [ ] #2 Partial, stale, ambiguous, mismatched, exhausted, conflicting, unknown, or extra child and relationship evidence remains a visible hard stop with authorization state and downstream implications preserved; no created task is deleted, archived, silently repaired, or retried.
- [ ] #3 The private materialization bundle remains in custody until worker-result validation and authoritative provenance rereads complete, and cleanup uses only the exact retained receipt with a digest-bound removal reread and acknowledgement.
- [ ] #4 Named resume supports the existing same-receipt no-write recovery boundaries and every prepare, write, evaluate, verify, cleanup, and acknowledgement interruption without prompt reconstruction, replacement receipt, broad filesystem cleanup, or duplicated writes.
- [ ] #5 After verified materialization and acknowledged cleanup, the controller recompiles fresh Backlog state, inserts generated children deterministically through the execution graph, preserves parent fan-in and downstream barriers, and schedules only from the acknowledged complete child set.
- [ ] #6 Approved-create-and-stop records complete verified creation and cleanup but pauses before child execution; approved-and-run and automatic modes resume only through freshly compiled eligibility.
- [ ] #7 Focused and integration tests cover complete and partial creation, conflicts, extra or mismatched children, stale relevant evidence, crash at every prepare/write/evaluate/verify/cleanup boundary, named resume, cleanup custody, deterministic child order, parent reconciliation, downstream barriers, and fresh queue recomputation.
- [ ] #8 Required project checks pass; finalization records one-line documentation drift and defers map-repo until TASK-88 completion.
<!-- AC:END -->
