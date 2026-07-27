---
id: TASK-88.12.2
title: Integrate authoritative read-only shadow comparison
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 19:18'
updated_date: '2026-07-27 20:23'
labels:
  - forbin
  - loop
  - controller
  - shadow
dependencies:
  - TASK-88.12.1
references:
  - src/commands/forbin-production-controller.ts
  - src/program.ts
  - test/forbin-production-run-controls.test.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88.12
priority: high
type: task
ordinal: 135000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Integrate the approved comparison contract into the non-cutover shadow CLI so one normalized owner request, explicit legacy proposal, and fresh authoritative observations are compared with the executable controller's proposed transitions. Preserve the existing replay-only inspection path where appropriate, but comparison evidence must be identity-bound, mutation-free, and incapable of dispatch, transition selection, authorization consumption, or journal advancement. Chat remains authoritative for owner intent and approvals, Backlog for task state and relationships, Git/worktree for repository state, and existing journals for recorded runtime history. No normal loop routing, server/host ownership, storage, retention, compatibility, rollback, or cutover behavior changes. Add only mechanisms justified by read-only observation, comparison, and evidence emission; stop on stale, unsupported, ambiguous, or unsafe inputs.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Shadow comparison consumes one normalized owner request and explicit legacy proposal plus fresh Backlog, dependency, parent/child, Git/worktree, compatibility, journal, and controller observations bound to exact repository, run, generation, and evidence identities
- [x] #2 The executable proposal is derived through the existing reducer/controller decision path while the shadow path cannot dispatch workers, invoke write-capable effects, mutate Backlog or Git, append or clean journals, acquire transition authority, or consume authorization
- [x] #3 CLI output contains exactly one stable versioned JSON result with oracle classification, evidence identities and digests, proposed transitions, limitations, and mutation/authority invariants; exit behavior distinguishes completed comparison from typed refusal
- [x] #4 Fresh-run and named-resume comparisons cover queue, split, review, remediation, documentation, finalization, inspection, and cleanup proposals without changing the normal prompt-authoritative loop workflow
- [x] #5 Stale observations, changed repository state, malformed or mismatched identities, unsupported host/platform evidence, legacy ambiguity, and executable refusal fail closed and remain visible rather than being normalized into parity
- [x] #6 Focused integration tests prove output and exit contracts, source-state byte preservation, zero dispatch and writes, no authority acquisition, same-input determinism, and all oracle outcomes
- [x] #7 Source/generated public guidance is not broadened in this slice beyond exact CLI contract synchronization; owner cutover review and durable evidence conclusions remain downstream
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add a standalone version-1 read-only comparison adapter and result wrapper for the approved gb loop runs compare --input command; accept one sealed TASK-88.12.1 comparison envelope as expected evidence and reject unknown, malformed, non-canonical, or unsupported input without constructing the mutable controller. 2. Collect complete Backlog, dependency/parent-child, Git/worktree, run-inventory, selected-journal, compatibility, and reducer-state snapshots twice; require exact S1/S2 identity stability, a free run ID for fresh-unstarted requests, and one exact valid nonterminal journal for named-resume requests. Preserve the sealed source observedAt and report deterministic first/second snapshot digests rather than introducing a wall-clock field that would violate same-input output stability. 3. Extract the controller's authority-free execution-record reconstruction into a shared pure helper, compile the same fresh/resume execution graph used by the controller, and project exactly one canonical semantic decision for each of the 12 oracle domains from owner modes, graph, replay state, and reducer-derived next effects without synthesizing production events, authorization, sessions, ownership, or consumable effects. 4. Recompute and verify the executable proposal, observation digests, repository/run/generation identities, and compatibility evidence before invoking the existing pure oracle; emit exact parity and correctly bound approved intentional differences as completed comparisons, while ambiguity, executable refusal/unsupported behavior, unsafe divergence, stale evidence, and integration invalidity remain typed visible exit-1 refusals. 5. Wire gb loop runs compare --input EXACT_V1_JSON as a separate one-JSON CLI surface, leave shadow RUN_ID and normal loop routing unchanged, and synchronize only the exact command contract in source policy/template, generated Forbin guidance, and init assertions. 6. Add focused pure and CLI integration tests for fresh and named-resume projections, all 12 domains and oracle outcomes, deterministic output, final-reread staleness, repository/journal/identity mismatch, malformed/unsupported evidence, source/journal/worktree byte preservation, no forbidden adapters or authority flags, one-JSON output, 0/1 exits, and unchanged replay-only shadow behavior. 7. Run focused tests, pnpm check, pnpm typecheck, full pnpm test, pnpm build, and git diff --check; finalize with source-generated synchronization evidence and preserve cutover/evidence conclusions for downstream TASK-88.12.3 and TASK-88.12.4.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: blocked before implementation edits. Repository exploration found no existing pure integration that can satisfy the task without an owner-facing CLI decision: current gb loop runs shadow RUN_ID is a stable replay-only compatibility surface, while TASK-88.12.2 needs explicit normalized owner-request and legacy-proposal input. Replacing that positional command would break the documented TASK-88.11.3 contract; overloading it would make output and input semantics ambiguous. The safe bounded proposal is to retain shadow RUN_ID unchanged and add a distinct gb loop runs compare --input EXACT_V1_JSON command with one JSON result and exit 0 only for completed oracle classifications, exit 1 for malformed, stale, unsupported, or refused integration evidence. Further pure fresh and named-resume projection design remains paused until this first CLI ownership decision is resolved. No source files were edited and no checks were run.

Owner approved option A: preserve gb loop runs shadow RUN_ID unchanged as the TASK-88.11.3 replay-only compatibility surface, and add a separate gb loop runs compare --input EXACT_V1_JSON command for TASK-88.12.2. This approval selects command ownership only; it does not authorize cutover, dispatch, writes, transition selection, or journal authority.

Preflight reclassification after owner command decision and safety critique: ready. The slice is bounded to one authority-free adapter/projector, one narrow pure execution-record extraction reused by the controller, additive CLI wiring, exact source/generated command synchronization, and focused tests. It will not synthesize run.started or run.resumed events, import or construct ForbinProductionController in the adapter, emit consumable effects, create host sessions, acquire ownership, dispatch, write/clean journals, mutate Backlog/Git, consume authorization, change prompt routing, or authorize cutover/fallback/rollback. Executable proposal means a complete 12-domain semantic lifecycle projection, not a production effect. Freshness semantics preserve the sealed source observedAt and bind actual two-snapshot verification with an outer verifiedAt. Coverage classification: add/update because the additive adapter/CLI contract and extracted shared pure helper require direct fresh/resume, refusal, determinism, and no-side-effect regressions. Strict and exactly bound owner-approved-difference policies are both structurally supported by the existing oracle; support does not create approval, and only exact parity or a valid approved intentional difference exits 0.

Implemented the core read-only comparison slice. Added src/commands/forbin-shadow-integration.ts with strict v1 input/result wrappers, double-snapshot Backlog/Git/inventory/journal/compatibility freshness, fresh-unstarted and named-resume replay projections, complete canonical 12-domain semantic proposals, expected-proposal binding, exact oracle invocation, deterministic evidence, typed refusal exits, and fixed false authority/mutation/cutover flags. Extracted buildForbinExecutionRecords into the pure execution-graph module and reused it from the mutable controller and adapter; no controller construction or synthetic production events occur. Added the separately approved gb loop runs compare --input command while retaining shadow RUN_ID unchanged, synchronized source/generated Forbin command guidance, and added focused tests. Verification passed: comparison plus integration 18/18, production controls 13/13 including malformed compare one-JSON exit 1, and focused init/template assertions 4/4. Coverage disposition remains add/update. Next slice is contract hardening and project-wide verification.

Final validation and plan correction: the earlier preflight phrase outer verifiedAt was superseded before edits by the recorded final plan. To preserve same-input byte stability, the implementation keeps the sealed source observedAt and emits identical first/second authoritative snapshot digests with stable:true; it does not add wall-clock output. Verification passed: shadow comparison plus integration 19/19; execution graph 18/18; production protocol 64/64; production controller 37/37; production controls 13/13; focused init/CLI assertions passed; pnpm check passed across 78 files; pnpm typecheck passed; full pnpm test passed 731/731 across 28 files; pnpm build produced ESM and declarations; git diff --check passed. Tests cover fresh-unstarted and named-resume replay, all 12 domains, exact parity, exactly bound approved difference, legacy ambiguity, executable unsupported/refusal, unsafe divergence, malformed/mismatched/stale observations, deterministic output, source-byte preservation, forbidden-adapter absence, fixed no-authority/no-write flags, and one-JSON CLI refusal behavior. Documentation impact: source-generated-sync only. src/features/forbin.ts, src/features/forbin-policy.ts, generated .opencode/agent/forbin.md, generated .opencode/skills/gb-forbin-loop/SKILL.md, and init assertions now state the exact additive compare command and 0/1 contract; no durable-doc, durable-decision, or managed-agents drift is concluded in this slice. Owner cutover review, crash evidence, and durable conclusions remain TASK-88.12.3 and TASK-88.12.4 work; no cutover or routing authority was created.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added the separate owner-approved gb loop runs compare --input exact-v1-json surface while preserving replay-only shadow and normal prompt-authoritative routing. The new read-only adapter twice observes exact Backlog relationships, Git/worktree, inventory/journal replay, protocol compatibility, graph, and reducer evidence; projects one canonical semantic decision for every comparison domain for fresh-unstarted and named-resume requests; verifies the sealed executable proposal and identities; and invokes the TASK-88.12.1 oracle. Stable versioned output distinguishes exact/approved completed comparisons from typed ambiguity, refusal, unsupported, stale, malformed, mismatched, and unsafe exits, with every dispatch/write/ownership/authorization/cutover invariant fixed false. Shared pure resume execution-record reconstruction now prevents controller/adapter drift. Exact source/generated CLI guidance was synchronized without durable conclusions. Verified focused integration 9/9, oracle 10/10, graph 18/18, protocol 64/64, controller 37/37, controls 13/13, full tests 731/731, check, typecheck, build, and diff-check. Crash evidence, durable conclusions, owner review, and any cutover remain downstream and unauthorized.
<!-- SECTION:FINAL_SUMMARY:END -->
