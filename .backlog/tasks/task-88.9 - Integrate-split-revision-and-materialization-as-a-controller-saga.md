---
id: TASK-88.9
title: Integrate split revision and materialization as a controller saga
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 16:03'
updated_date: '2026-07-27 02:28'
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
- [x] #1 The controller requests split analysis only before implementation edits, validates one versioned exact manifest, enforces bounded acyclic child scope and exclusive acceptance-criterion ownership, and records automatic or owner-approved authorization distinctly.
- [x] #2 Materialization persists exact intent and opaque receipt before the first Backlog creation write, consumes authorization only at that boundary, and binds every acknowledgement to the exact run, generation, parent, manifest, prerequisite, lineage, and relevant-state digests.
- [x] #3 Complete known-child provenance is accepted only when every child and relationship matches deterministic evidence; partial, stale, ambiguous, mismatched, exhausted, or conflicting creation remains a visible hard stop without rollback or silent repair.
- [x] #4 After verified materialization the controller recompiles fresh Backlog state, inserts generated children deterministically, preserves parent fan-in and downstream barriers, and resumes only from the acknowledged complete child set.
- [x] #5 Private materialization bundles are cleaned up only through exact receipt-bound acknowledgement, with same-receipt no-write recovery where already supported and no prompt reconstruction or broad filesystem cleanup.
- [x] #6 Focused and integration tests cover no-split, automatic and approved splitting, manifest revision, stale evidence, first-write authorization consumption, complete and partial child creation, conflicting children, crash at every prepare/write/evaluate/cleanup boundary, and queue recomputation; required project checks pass.
- [x] #7 Finalization records a one-line documentation-drift assessment and defers map-repo until TASK-88 completion.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Reconcile the three Done serial subtask records against the parent contract without expanding scope or activating production cutover. 2. Independently review the complete durable saga diff for replay authority, fresh reviser/materializer workers, mechanical-only revision, receipt/write-boundary custody, provenance verification, cleanup/recovery, mode separation, and fresh queue fan-in/barriers. 3. Remediate every concrete must-fix finding within the parent acceptance criteria and repeat fresh blocker-focused review until no material finding remains. 4. Run parent-focused and project verification, record documentation drift, check evidence-supported parent acceptance criteria, and finalize.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: needs-split. The task spans three serial, safety-critical contract migrations that cannot be implemented safely in one focused context: (1) durable protocol/replay custody for exact split proposals, lifecycle evidence, approval kinds, receipts, and write-boundary state; (2) fresh split-reviser/materializer worker routing through the existing host lifecycle without controller Backlog writes or prompt reconstruction; and (3) post-materialization provenance verification, receipt-bound cleanup/recovery, fresh graph recomputation, and the full crash-boundary matrix. Current production-v2 worker results journal only digests, helper/materialization effects are unavailable adapters, ask mode gates before full lifecycle validation, revision has no reviser dispatch, and cleanup can become eligible before exact child rereads. Implementing only local adapters would invert write authority and leave named resume unable to recover exact saga state. No implementation files were edited. Dependency TASK-88.8 is Done; repository and durable contract evidence were inspected. Coverage classification: add/update, because each new durable transition, host decoder shape, provenance gate, and interruption boundary requires protocol and controller regression coverage.

Owner approved the needs-split proposal. Created three serial subtasks: TASK-88.9.1 durable split-saga protocol/replay custody (depends on TASK-88.8); TASK-88.9.2 fresh split-reviser/materializer worker routing (depends on TASK-88.9.1); and TASK-88.9.3 authoritative provenance verification, receipt cleanup/recovery, and fresh queue resumption (depends on TASK-88.9.2). The parent remains the bounded integration objective and is not implemented directly; each child must be executed and finalized separately before parent acceptance can be reconciled.

Parent reconciliation and required independent review completed across TASK-88.9.1/.2/.3 and the complete 12-file implementation/test scope. Review found and remediation closed: fresh role hosts per worker lifecycle; deterministic mechanical-only reviser replacements with semantic mutation rejection; exact no-write input/authorization/material-generation binding; exact receipt cleanup before terminal handling for partial/conflict/mismatch/unknown and exhausted no-write outcomes; already-absent cleanup only after a prior exact-receipt cleanup intent; and materializer retry custody ahead of generic no-progress exhaustion. Four successive blocker-focused reviewer passes converged to a final pass with no findings. Final validation: pnpm check, pnpm typecheck, pnpm build, git diff --check, and 190/190 parent-focused protocol/controller/host/manifest/lifecycle/materialization/graph/ledger tests pass. Full suite passes 662/663 with only the owner-deferred unrelated agent-browser SIGTERM fixture, which passes 1/1 in isolation. Documentation drift: no-durable-drift; decision-1, doc-3, and doc-4 already describe the durable authority, provenance, receipt, recovery, fresh-queue, and non-cutover contracts. Map-repo remains deferred until TASK-88 completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Integrated the bounded split workflow as a durable, fail-closed controller saga across three serial subtasks. Exact pre-edit proposals and lifecycle generations are journaled and replay-validated; only deterministic mechanical revision is accepted; fresh reviser and materializer hosts preserve serial custody; opaque receipts precede writes and bind authorization/no-write evidence; authoritative Backlog rereads verify complete child provenance and relationships; every failed or exhausted materialization path cleans and acknowledges the exact retained receipt before reconciled termination; and successful cleanup precedes fresh queue recompilation with parent fan-in, downstream barriers, and approved-create-and-stop separation. A thorough parent review found and drove remediation of all material issues, followed by a final independent pass with no findings. Verified with check, typecheck, build, diff-check, and 190/190 focused tests; the only full-suite failure is the owner-deferred unrelated SIGTERM flake, passing alone. No durable documentation drift; map-repo deferred until TASK-88 completion.
<!-- SECTION:FINAL_SUMMARY:END -->
