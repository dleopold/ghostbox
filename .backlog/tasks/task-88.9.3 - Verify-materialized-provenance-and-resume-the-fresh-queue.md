---
id: TASK-88.9.3
title: Verify materialized provenance and resume the fresh queue
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 23:43'
updated_date: '2026-07-27 01:23'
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
- [x] #1 Materialization success is accepted only after fresh exact rereads prove every expected child, deterministic provenance value, parent relationship, dependency edge, inherited prerequisite, lineage identity, and absence of unexpected generated children or cycles.
- [x] #2 Partial, stale, ambiguous, mismatched, exhausted, conflicting, unknown, or extra child and relationship evidence remains a visible hard stop with authorization state and downstream implications preserved; no created task is deleted, archived, silently repaired, or retried.
- [x] #3 The private materialization bundle remains in custody until worker-result validation and authoritative provenance rereads complete, and cleanup uses only the exact retained receipt with a digest-bound removal reread and acknowledgement.
- [x] #4 Named resume supports the existing same-receipt no-write recovery boundaries and every prepare, write, evaluate, verify, cleanup, and acknowledgement interruption without prompt reconstruction, replacement receipt, broad filesystem cleanup, or duplicated writes.
- [x] #5 After verified materialization and acknowledged cleanup, the controller recompiles fresh Backlog state, inserts generated children deterministically through the execution graph, preserves parent fan-in and downstream barriers, and schedules only from the acknowledged complete child set.
- [x] #6 Approved-create-and-stop records complete verified creation and cleanup but pauses before child execution; approved-and-run and automatic modes resume only through freshly compiled eligibility.
- [x] #7 Focused and integration tests cover complete and partial creation, conflicts, extra or mismatched children, stale relevant evidence, crash at every prepare/write/evaluate/verify/cleanup boundary, named resume, cleanup custody, deterministic child order, parent reconciliation, downstream barriers, and fresh queue recomputation.
- [x] #8 Required project checks pass; finalization records one-line documentation drift and defers map-repo until TASK-88 completion.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Extend the durable production-v2 split saga with typed materialization-verification custody and replay validation. Resume a crossed complete materializer result into the existing evaluate-materialization cursor, bind the exact worker result/receipt/manifest/helper identities, keep cleanup unready until an independent exact verification observation succeeds, and hard-stop every stale, partial, conflicting, unknown, extra, mismatched, or malformed result without rematerialization or task repair. Treat verification as read-only while preserving intent/observation interruption recovery. 2. Implement controller-side authoritative verification by evaluating the retained exact receipt to recover the canonical plan, rereading the root closure from Backlog, and comparing the exact created-task set, generated provenance, parent, child dependency edges, inherited prerequisites, lineage, generated-child set, cycles, and downstream barriers. Journal the complete typed evidence and freshly derived digest; never accept a bare digest or worker self-report. 3. Keep the private bundle until verification completes, then execute exact-receipt cleanup with post-removal receipt-path reread evidence and durable acknowledgement. Make named resume deterministic across verification and cleanup gaps, including an already-removed exact receipt after a crash, without replacement receipt, prompt reconstruction, duplicate writes, or broad cleanup. 4. After cleanup acknowledgement, refresh authoritative Backlog and compile the execution graph from fresh truth. Preserve deterministic generated-child ordering, parent fan-in, inherited/downstream barriers, and schedule only the acknowledged complete set; automatic and approved-and-run continue through fresh eligibility, while approved-create-and-stop records verified creation/cleanup and pauses before child execution. 5. Add focused protocol, controller, materialization-helper, execution-graph, and restart-boundary tests for valid and invalid provenance, missing/extra/conflicting children, stale evidence, each prepare/write/evaluate/verify/cleanup/acknowledgement interruption, named resume, exact cleanup custody, deterministic queue recomputation, mode distinctions, fan-in, and downstream barriers. Run required checks and record documentation drift, deferring map-repo until TASK-88 completion.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. This is a medium, bounded atomic protocol/controller continuation of TASK-88.9.2; splitting protocol replay from controller reachability would create an unsafe intermediate state. Existing uncommitted changes in the five TASK-88.9.2 files are the intentional Done dependency baseline and remain in scope as the foundation. Scout found the current cleanup-before-refresh path lacks independent Backlog provenance proof. Oracle confirmed verification must be a durable, typed, replay-derived bundle.evaluate-materialization observation rather than a controller-local cleanup digest; successful materializer state must resume into verification without rematerializing; cleanup and provenance are separate authorities; and create-and-stop must branch before child dispatch. Coverage classification: add/update because the new durable verification, restart, cleanup-reconciliation, graph, and mode boundaries need direct regression defense.

Implemented durable post-write verification and resume. A typed deterministic materialization-verification helper now maps logical manifest children to actual Backlog task IDs through prefixed provenance, verifies the exact reported/generated set, parent links, child and inherited dependency edges, lineage, acyclicity, and stable lineage/prerequisite/downstream-barrier evidence. The protocol resumes crossed complete writes into a read-only receipt-bound evaluation effect, rejects forged evidence, keeps cleanup unready until verification, preserves rejected evidence through cleanup-before-terminal, and resolves interrupted verification/cleanup effects by exact receipt. Exact cleanup now proves post-removal absence and supports only an explicitly enabled same-receipt already-absent retry. Cleanup acknowledgement precedes fresh graph compilation; automatic/approved-and-run use fresh eligibility, while approved-create-and-stop pauses before selecting or dispatching a child and can continue only via named resume. Execution-graph parsing now retains canonical forbin-split:v1 provenance values. Coverage add/update: helper and controller happy/failure paths, forged/stale/extra/mismatched evidence, all verification/cleanup/ack refresh restart boundaries, exact absence retry, create-and-stop pause, fresh child selection, and existing graph fan-in/barriers. Focused verification currently passes 175/175 plus check, typecheck, and diff-check.

Final verification: pnpm check, pnpm typecheck, pnpm build, git diff --check, and the 175-test focused protocol/controller/ledger/manifest/lifecycle/materialization/graph suite pass. gb-tester independently reported 96/96 across its focused files before the final restart-boundary additions. Full pnpm test passed 662/663 and failed only the same explicitly deferred unrelated agent-browser SIGTERM cleanup-marker fixture; its exact unchanged test passed 1/1 in isolation immediately afterward. The owner's standing direction in this conversation is to deal with that known flake later, so no unrelated investigation is included. No durable documentation drift: decision-1, doc-3, and doc-4 already establish deterministic provenance, authoritative rereads, exact receipt cleanup/acknowledgement, relevant-only freshness, create-and-stop separation, fresh queue recompilation, and non-cutover scope. Map-repo remains deferred until TASK-88 completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Completed the durable post-materialization saga: independently verifies exact Backlog child provenance and relationships from a receipt-bound authoritative reread, fail-closes malformed/stale/partial/extra evidence, retains private-bundle custody through exact absence proof and cleanup acknowledgement, survives named-resume interruptions without duplicate writes, and recompiles the fresh execution graph before automatic/approved execution or the approved-create-and-stop pause. Added canonical prefixed-provenance parsing and focused verification/restart coverage. Verified with check, typecheck, build, diff-check, and 175 focused tests; 662/663 full-suite tests passed, with the owner-deferred unrelated SIGTERM fixture passing 1/1 in isolation. No durable documentation drift; map-repo remains deferred until TASK-88 completion.
<!-- SECTION:FINAL_SUMMARY:END -->
