---
id: TASK-88.9.2
title: Route split revision and materialization through fresh workers
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 23:43'
updated_date: '2026-07-27 00:18'
labels:
  - forbin
  - loop
  - controller
  - split
  - workers
dependencies:
  - TASK-88.9.1
references:
  - src/commands/forbin-production-controller.ts
  - src/commands/opencode-production-worker-host.ts
  - src/commands/forbin-split-lifecycle.ts
  - src/commands/forbin-materialization-bundle.ts
  - src/commands/forbin-production-run-protocol.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88.9
priority: high
type: enhancement
ordinal: 125000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Integrate the durable split saga with the existing direct-child OpenCode host and supported split lifecycle and materialization-bundle helpers. Mechanically revision-eligible generations route to one fresh read-only gb-split-reviser, while materialization routes to one fresh gb-task-runner that receives only the exact retained opaque receipt and owns all Backlog creation writes. The controller may prepare and retain the private bundle but never performs Backlog writes, reconstructs manifest semantics in prompts, overlaps writers, or cuts over production authority.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The controller invokes split analysis only for an exact durable pre-edit proposal, assembles fresh relevant-state evidence, calls the supported lifecycle evaluator, and maps every action and disposition without duplicating helper policy.
- [ ] #2 A revision-eligible lifecycle result dispatches one fresh gb-split-reviser with exact rejected-generation evidence; every replacement is journaled, fully revalidated, bounded by durable attempt and no-progress evidence, and cannot change scope, lineage, ownership, or acceptance meaning.
- [ ] #3 Materialization preparation uses the supported bundle helper, persists exact intent and the opaque receipt before materializer session creation or dispatch, and binds the receipt to the exact run, generation, parent, manifest, prerequisite, lineage, relevant-state, authorization, and attempt identities.
- [ ] #4 The materializer is one fresh gb-task-runner reached through compatibility, session, dispatch, and reconciliation effects; its handoff contains only the retained receipt plus bounded role/task command context and never reconstructs stored manifest, lifecycle, validator, approval, state, or provenance data.
- [ ] #5 Automatic, approved-and-run, and approved-create-and-stop modes remain distinct; split authorization stays available through deterministic preflight and dispatch, becomes consumed only at proven first child-creation write, and becomes uncertain when that boundary cannot be established.
- [ ] #6 Same-receipt no-write recovery occurs at most once where supported; stale, changed, malformed, missing, mismatched, exhausted, partial, conflicting, unknown-write, or unsafe evidence produces a visible hard stop without replacement bundle, rollback, or silent repair.
- [ ] #7 Focused host, controller, protocol, and helper integration tests cover revision, automatic and approved materialization, first-write consumption, dispatch/reconciliation interruption, same-receipt recovery, partial/conflicting/unknown writes, and serial worker custody; required project checks pass.
- [ ] #8 Finalization records one-line documentation drift and defers map-repo until TASK-88 completion.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Extend the production protocol's one existing serial worker slot with purpose-bound split-revision and split-materialization results. Journal exact revision replacement/stopped evidence and exact opaque materialization receipt/result evidence, preserve role/session/message/effect identities, and transition revision replacements back through full lifecycle evaluation. Keep post-write provenance verification and cleanup blocked for TASK-88.9.3. 2. Add controller-side fresh relevant-state assembly from authoritative Backlog observations for parent, lineage, prerequisites, generated children, and downstream barriers. Bind that exact envelope to helper.evaluate-split before intent persistence, reuse the supported evaluator for the observation, preserve the first expected generation across later approval/revision checks, and exclude unrelated active tasks from freshness. 3. Route eligible revision through the existing compatibility -> fresh direct-child session -> dispatch -> reconcile pipeline as gb-split-reviser. Its canonical handoff may carry only the exact journaled rejected-envelope transition fields explicitly allowed by the established Forbin contract; validate one bounded replacement or conservative stop, reject semantic/scope/lineage/ownership changes through full helper revalidation, and retain durable attempt/no-progress evidence. 4. Implement controller-local prepareForbinMaterializationBundle using the exact authorized saga generation. Journal the complete opaque receipt plus digest before any materializer launch, retain it across named resume, and build materialize-split handoffs containing only bounded role/task context and that exact receipt, never stored bundle semantics. 5. Route one fresh gb-task-runner materializer through the same serial host lifecycle. Accept only receipt-bound typed results, keep split authorization available through preparation/session/dispatch, mark it consumed only on proven first Backlog write or uncertain on unknown writes, permit one unchanged same-receipt no-write recovery, and hard-stop partial/conflicting/mismatched/stale/exhausted evidence with bundle custody retained. Successful writes pause as materialization-reported-awaiting-verification for TASK-88.9.3 without cleanup or queue claims. 6. Add focused protocol, host, controller, helper, and restart-boundary tests; run required checks; classify documentation drift and defer map-repo until TASK-88 completion.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. TASK-88.9.1 is Done and its two modified files are the intentional uncommitted dependency baseline. The parent was already split serially; this child is bounded to purpose-bound worker routing, exact fresh lifecycle assembly, bundle preparation/receipt custody, and first-write/no-write recovery. TASK-88.9.3 retains post-write provenance verification, queue recomputation, and cleanup acknowledgement. Oracle raised opaque reviser transport as a possible split blocker, but current source policy explicitly authorizes split-revision prompts carrying only exact rejected-envelope transition fields; this is exact journaled transport, not semantic prompt reconstruction, so no additional owner decision or subtask is required. Coverage classification: add/update because role/purpose decoding, fresh-session custody, exact receipt replay, authorization boundary, recovery budget, and interruption points require direct regression defense.
<!-- SECTION:NOTES:END -->
