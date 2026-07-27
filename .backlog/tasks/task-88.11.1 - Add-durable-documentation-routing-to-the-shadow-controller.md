---
id: TASK-88.11.1
title: Add durable documentation routing to the shadow controller
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 13:29'
updated_date: '2026-07-27 15:33'
labels:
  - forbin
  - loop
  - controller
  - documentation
dependencies:
  - TASK-88.10
references:
  - src/commands/forbin-production-run-protocol.ts
  - src/commands/forbin-production-controller.ts
  - src/commands/opencode-production-worker-host.ts
  - src/features/forbin-policy.ts
  - test/forbin-production-run-protocol.test.ts
  - test/forbin-production-controller.test.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88.11
priority: high
type: enhancement
ordinal: 131000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Integrate final-phase documentation classification and bounded Scribe routing into the internal non-cutover production controller. Classification must derive from fresh task, dependency, Git diff, focused verification, and named durable-output baseline evidence; the journal records exact run, generation, task, path, proposal, dispatch, result, reread, and acknowledgement identities without becoming documentation or task authority. Route only established non-derivable durable drift through one fresh bounded Scribe child, preserve no-drift flow, and fail closed on stale, changed, ambiguous, broadened, owner-dependent, unavailable, malformed, or unsafe evidence. Meaning-changing outputs must invalidate review evidence according to the existing protocol. No final task-status write, automatic documentation decision, prompt fallback, or production cutover is in scope.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Fresh task, dependency, Git diff, focused verification, and named-output baseline evidence produce one exact generation-bound documentation classification and proposal or a fail-closed refusal.
- [x] #2 No-durable-drift proceeds without Scribe, while established durable-doc, durable-decision, or managed-agents drift routes through exactly one fresh bounded Scribe direct child with exact run, task, generation, path, payload, session, and result identities.
- [x] #3 Scribe may update only exact authorized durable outputs; authoritative rereads verify changed outputs and task/dependency state before acknowledgement or continuation.
- [x] #4 Stale, malformed, broadened, owner-decision-dependent, unavailable, unsafe, identity-mismatched, partial, or unknown-write evidence blocks without prose reconstruction, inferred authority, or duplicate dispatch.
- [x] #5 Documentation-only changes preserve passed review only when source, generated artifacts, tests, acceptance meaning, and verification remain unchanged; every meaning-changing result invalidates stale review evidence and requires fresh review.
- [x] #6 Journal replay and controller tests cover no-drift, successful Scribe routing, refusal, stale task/dependency/output baselines, changed Git evidence, identity mismatch, interruption, named resume, and review invalidation.
- [x] #7 Required focused checks, project check, typecheck, build, and git diff --check pass; finalization records one-line documentation drift and defers map-repo until TASK-88 completes.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Extend the production-v2 protocol with strict generation-bound documentation evidence, exact bounded proposal/output identities, durable documentation-saga custody, pre/post observation evidence, and replay validation; require fresh documentation evidence on successful execute/remediate review-ready results without introducing a worker-returned documentation-required status. 2. Insert a controller-owned read-only documentation gate after passed review or legitimate bypass: freshly reread the active task/dependencies, Git worktree, and every named durable output, compare them with the retained generation, durably verify no-drift without Scribe, or authorize exactly one unchanged proposal for the existing worker.document phase port. 3. Validate documentation-completed evidence against the exact proposal and dispatch identity, reread task/dependencies/Git/outputs after the Scribe phase, preserve review only for exact bounded documentation-only changes, and otherwise invalidate stale review evidence and fail closed without final task-status writes. 4. Strengthen host decoding and protocol/controller tests for no-drift, bounded Scribe success/refusal, stale task/dependency/output/Git evidence, malformed or mismatched identities, out-of-scope/meaning-changing results, crash and named-resume boundaries, and duplicate-dispatch prevention. 5. Run focused protocol/controller/host tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check; then complete required finalization evidence and one-line documentation-drift assessment while deferring map-repo until TASK-88.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. TASK-88.10 is Done and the worktree is clean. The existing reducer already has documentation/finalization cursors and a non-cutover worker.document phase port, but it accepts no generation-bound classification/proposal evidence, always dispatches Scribe, performs no authoritative output rereads, and advances directly on a generic documentation-completed result. The bounded implementation stays within protocol/replay custody, controller-owned read-only generation verification, the existing Scribe phase port, host result validation, and focused tests; TASK-88.11.2 retains final Backlog status writes and TASK-88.11.3 retains CLI/cutover surfaces. Stale evidence will fail closed rather than introduce an unapproved classifier retry; aggregate documentation deferral is outside this child. Coverage classification: add/update, because new schemas, replay transitions, pre/post evidence gates, named-resume boundaries, identity matching, and invalidation paths require direct regression coverage.

Implemented the documentation-routing saga across production-v2 protocol, controller, and host result validation. Successful execute/remediate review-ready results now carry strict generation-bound documentation evidence derived from task/dependency fingerprints, Git HEAD and changed paths, focused verification, and digest-bound durable-context/output baselines. Replay retains one immutable proposal, inserts controller-owned pre/post authoritative observation effects, verifies no-drift without Scribe, routes durable drift through one exact worker.document phase identity, requires exact proposal/generation/output plus fresh Scribe session/message result identities, rereads task/dependencies/Git/outputs, and invalidates prior review for bounded review-invalidating results. Stale, malformed, broadened, mismatched, unavailable, or unexpected evidence fails closed; named resume retains one interrupted Scribe intent without duplicate dispatch. Coverage classification: add/update. Added focused no-drift, durable-route, mismatched-result, invalidation/re-review, stale baseline, and named-resume regressions; focused protocol/controller/host suites pass 98/98, pnpm check and typecheck pass, full pnpm test passes 684/684, pnpm build passes, and git diff --check passes.

Independent review requested four must-fix corrections: bind the exact authoritative dependency set, protect already-dirty unauthorized paths with content-sensitive baselines, enforce fresh Scribe session/message identities, and prevent unknown or contradictory write evidence from being laundered. Remediation now requires generation dependency IDs to exactly equal the task reread and verifies every status/fingerprint; journals digest every pre-existing changed path and block content drift even when the Git path set is unchanged; Scribe session/message identities must be non-empty, unique across the run, and exactly match result evidence; and successful documentation observations/results must both report crossed writes with writesObserved true and identical boundaries. Added omitted/extra/stale dependency, unauthorized dirty-content drift, identity reuse, unknown/crossed-without-writes, observation/result mismatch, and host-facing regressions. Final focused suites pass 109/109, pnpm check/typecheck pass, full suite passes 695/695, build passes, and git diff --check passes.

Second review narrowed two remaining blockers. After the required read-only Oracle critique, bounded remediation added a shared domain-tagged base64 file-byte digest used by generation fixtures and authoritative changed-path rereads, preventing invalid UTF-8 collisions without changing textual durable-output digest semantics. Scribe freshness now uses one occupied identity namespace spanning parent, prior effect/observation session and message IDs, and reviewer identities, and rejects session/message self-collision. Added exact-byte equivalence/collision regressions, a post-Scribe 0x80-to-0x81 unchanged-path regression, parent identity reuse, cross-category reuse, and self-collision regressions. No protocol/schema version bump is needed because v2 is non-cutover and digest fields remain opaque. Focused suites pass 110/110; check/typecheck pass; full suite passes 696/696; build and diff check pass.

Third review found clean-resume freshness and historical-parent identity gaps. Oracle-guided remediation now derives every accepted parent session identity transiently from the complete started/resumed journal and reserves the unified set against Scribe session/message reuse without changing persisted state or protocol version. Clean named resume invalidates completed pre-dispatch/no-drift verification and completed post-result/review-required verification, preserves exact proposal/result/dispatch custody, and reroutes through the authoritative observation phase; outstanding Scribe intent remains on exact reconciliation and cannot redispatch. Refreshed post-result verification recognizes an exact already-passed post-documentation review to avoid a spurious third review. Added no-drift and durable pre-dispatch resume refresh, prior-parent reuse, controller stale-task-on-resume, post-result refresh, and review-preservation regressions. Focused suites pass 112/112; check/typecheck pass; full suite passes 698/698; build and diff check pass.

Independent final re-review passed with no must-fix, should-fix, or nit findings and confirmed all prior blocker keys resolved. Documentation drift: no-durable-drift — this child changes runtime protocol/controller/host behavior and regression tests only; no durable Backlog docs, decisions, managed-agent guidance, README, or generated-template outputs became stale, and map-repo remains deferred until TASK-88 completes.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added generation-bound documentation classification and bounded Scribe routing to the internal production-v2 controller. The protocol now retains exact proposals and session/result/write custody, skips Scribe for verified no-drift, verifies task/dependency/Git/exact-byte/output baselines before and after writes, invalidates meaning-changing review evidence, refreshes documentation authority across clean named resume, and reconciles interrupted Scribe intent without duplicate dispatch. Host decoding and focused regressions fail closed on stale, broadened, malformed, identity-mismatched, unknown-write, unauthorized-path, and resume-stale evidence. Independent final review passed. Verified with focused suites 112/112, pnpm check, pnpm typecheck, full pnpm test 698/698, pnpm build, and git diff --check.
<!-- SECTION:FINAL_SUMMARY:END -->
