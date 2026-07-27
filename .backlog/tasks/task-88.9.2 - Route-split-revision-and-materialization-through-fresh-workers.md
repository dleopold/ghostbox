---
id: TASK-88.9.2
title: Route split revision and materialization through fresh workers
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 23:43'
updated_date: '2026-07-27 00:44'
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
- [x] #1 The controller invokes split analysis only for an exact durable pre-edit proposal, assembles fresh relevant-state evidence, calls the supported lifecycle evaluator, and maps every action and disposition without duplicating helper policy.
- [x] #2 A revision-eligible lifecycle result dispatches one fresh gb-split-reviser with exact rejected-generation evidence; every replacement is journaled, fully revalidated, bounded by durable attempt and no-progress evidence, and cannot change scope, lineage, ownership, or acceptance meaning.
- [x] #3 Materialization preparation uses the supported bundle helper, persists exact intent and the opaque receipt before materializer session creation or dispatch, and binds the receipt to the exact run, generation, parent, manifest, prerequisite, lineage, relevant-state, authorization, and attempt identities.
- [x] #4 The materializer is one fresh gb-task-runner reached through compatibility, session, dispatch, and reconciliation effects; its handoff contains only the retained receipt plus bounded role/task command context and never reconstructs stored manifest, lifecycle, validator, approval, state, or provenance data.
- [x] #5 Automatic, approved-and-run, and approved-create-and-stop modes remain distinct; split authorization stays available through deterministic preflight and dispatch, becomes consumed only at proven first child-creation write, and becomes uncertain when that boundary cannot be established.
- [x] #6 Same-receipt no-write recovery occurs at most once where supported; stale, changed, malformed, missing, mismatched, exhausted, partial, conflicting, unknown-write, or unsafe evidence produces a visible hard stop without replacement bundle, rollback, or silent repair.
- [x] #7 Focused host, controller, protocol, and helper integration tests cover revision, automatic and approved materialization, first-write consumption, dispatch/reconciliation interruption, same-receipt recovery, partial/conflicting/unknown writes, and serial worker custody; required project checks pass.
- [x] #8 Finalization records one-line documentation drift and defers map-repo until TASK-88 completion.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Extend the production protocol's one existing serial worker slot with purpose-bound split-revision and split-materialization results. Journal exact revision replacement/stopped evidence and exact opaque materialization receipt/result evidence, preserve role/session/message/effect identities, and transition revision replacements back through full lifecycle evaluation. Keep post-write provenance verification and cleanup blocked for TASK-88.9.3. 2. Add controller-side fresh relevant-state assembly from authoritative Backlog observations for parent, lineage, prerequisites, generated children, and downstream barriers. Bind that exact envelope to helper.evaluate-split before intent persistence, reuse the supported evaluator for the observation, preserve the first expected generation across later approval/revision checks, and exclude unrelated active tasks from freshness. 3. Route eligible revision through the existing compatibility -> fresh direct-child session -> dispatch -> reconcile pipeline as gb-split-reviser. Its canonical handoff may carry only the exact journaled rejected-envelope transition fields explicitly allowed by the established Forbin contract; validate one bounded replacement or conservative stop, reject semantic/scope/lineage/ownership changes through full helper revalidation, and retain durable attempt/no-progress evidence. 4. Implement controller-local prepareForbinMaterializationBundle using the exact authorized saga generation. Journal the complete opaque receipt plus digest before any materializer launch, retain it across named resume, and build materialize-split handoffs containing only bounded role/task context and that exact receipt, never stored bundle semantics. 5. Route one fresh gb-task-runner materializer through the same serial host lifecycle. Accept only receipt-bound typed results, keep split authorization available through preparation/session/dispatch, mark it consumed only on proven first Backlog write or uncertain on unknown writes, permit one unchanged same-receipt no-write recovery, and hard-stop partial/conflicting/mismatched/stale/exhausted evidence with bundle custody retained. Successful writes pause as materialization-reported-awaiting-verification for TASK-88.9.3 without cleanup or queue claims. 6. Add focused protocol, host, controller, helper, and restart-boundary tests; run required checks; classify documentation drift and defer map-repo until TASK-88 completion.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. TASK-88.9.1 is Done and its two modified files are the intentional uncommitted dependency baseline. The parent was already split serially; this child is bounded to purpose-bound worker routing, exact fresh lifecycle assembly, bundle preparation/receipt custody, and first-write/no-write recovery. TASK-88.9.3 retains post-write provenance verification, queue recomputation, and cleanup acknowledgement. Oracle raised opaque reviser transport as a possible split blocker, but current source policy explicitly authorizes split-revision prompts carrying only exact rejected-envelope transition fields; this is exact journaled transport, not semantic prompt reconstruction, so no additional owner decision or subtask is required. Coverage classification: add/update because role/purpose decoding, fresh-session custody, exact receipt replay, authorization boundary, recovery budget, and interruption points require direct regression defense.

Implemented purpose-bound split worker routing across the production protocol, controller, and OpenCode host boundary. The controller now assembles fresh relevant parent/lineage/prerequisite/generated-child/downstream-barrier snapshots, binds exact lifecycle input before intent, evaluates through supported helpers, routes eligible replacements through one fresh gb-split-reviser, fully re-evaluates replacement evidence, prepares one canonical private materialization bundle, journals the complete opaque receipt, and routes one fresh gb-task-runner materializer with only receipt and bounded command/output context. The protocol retains exact revision/receipt/materialization evidence, binds all roles/sessions/messages/effects, keeps split authorization available through preparation and dispatch, consumes it on proven writes, marks unknown writes uncertain, permits one same-receipt no-write retry, and pauses successful complete writes at materialization-verification for TASK-88.9.3 without cleanup or queue claims. Host decoding now recognizes only purpose-appropriate revision/materialization results. Coverage classification remains add/update: added protocol/controller coverage for revision replacement, fresh roles, full receipt replay, complete/partial/conflict/mismatch/unknown outcomes, receipt swap rejection, one no-write retry, materializer restart stop, and retained bundle custody. gb-tester independently added four hard-stop cases and reported 76/76 protocol/controller/host tests plus check/typecheck/diff-check passing with no production blocker. Post-write provenance verification, queue recomputation, and cleanup remain intentionally deferred to TASK-88.9.3.

Verification status: pnpm check, pnpm typecheck, focused controller/protocol/ledger/host/manifest/lifecycle/materialization suites (164/164), pnpm build, and git diff --check pass. gb-tester's final focused set also passed 76/76. The required full pnpm test is blocked by the known unrelated agent-browser SIGTERM cleanup-marker fixture: both full runs passed 654 tests and failed only test/agent-browser-operation.test.ts expecting cleaned.txt; the exact unchanged fixture passed 1/1 in isolation between runs, but the second full run reproduced the same ENOENT. No TASK-88.9.2 source overlaps that subsystem. Per fail-closed verification policy, finalization is paused pending owner direction on whether to accept the isolated proof plus focused/full remainder or authorize separate investigation of the unrelated flaky fixture.

Owner explicitly directed finalization despite the separately deferred unrelated agent-browser full-suite flake. This accepts the exact isolated fixture pass plus all TASK-88.9.2-focused and remaining full-suite evidence; no flaky-test investigation or scope expansion is authorized in this task. Documentation drift: no-durable-drift because decision-1, doc-3, and doc-4 already define fresh role workers, machine-bound materialization receipts, relevant-only split state, first-write authorization, receipt-only recovery, serial custody, and non-cutover boundaries; map-repo remains deferred until TASK-88 completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Integrated durable split revision and materialization with fresh serial workers: supported lifecycle evaluation over fresh relevant state, exact rejected-generation revision handoffs, canonical opaque receipt custody, purpose-bound host results, first-write authorization transitions, and one same-receipt no-write recovery. Verified with check, typecheck, build, diff-check, 164 focused integration tests, and an independent 76-test focused pass. The owner accepted the separately deferred unrelated agent-browser SIGTERM fixture flake after its exact isolated test passed; 654 other full-suite tests passed. No durable documentation drift; map-repo remains deferred until TASK-88 completion.
<!-- SECTION:FINAL_SUMMARY:END -->
