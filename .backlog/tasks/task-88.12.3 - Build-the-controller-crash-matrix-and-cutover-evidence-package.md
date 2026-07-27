---
id: TASK-88.12.3
title: Build the controller crash matrix and cutover evidence package
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 19:18'
updated_date: '2026-07-27 20:59'
labels:
  - forbin
  - loop
  - controller
  - reliability
dependencies:
  - TASK-88.12.2
references:
  - src/commands/forbin-production-controller.ts
  - src/commands/forbin-production-run-protocol.ts
  - src/commands/forbin-run-store.ts
  - test/forbin-production-controller.test.ts
  - test/forbin-production-run-protocol.test.ts
  - test/forbin-production-run-ledger.test.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88.12
priority: high
type: task
ordinal: 136000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Build and run the consolidated cross-component shadow, crash, restart, recovery, and cleanup matrix required to judge production-v2 cutover prerequisites. Aggregate objective machine-readable evidence across protocol replay, journal/store ownership, direct-child host boundaries, queue compilation, split/materialization, review/remediation, documentation/finalization, inspection, and retention cleanup without live model or host exercises unless separately authorized. Map results to every TASK-88 acceptance criterion, identify approved differences, refusals, unsupported guarantees, recovery outcomes, and residual risks, and recommend either owner review or one bounded corrective task. Backlog, Git, chat, and journals retain their decision-1 authority boundaries. Do not activate the controller, alter compatibility or rollback policy, migrate journals, infer prompt fallback, or add machinery solely to make the matrix pass.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A deterministic versioned matrix enumerates every intent and acknowledgement boundary across fresh-run, named-resume, queue, split/materialization, review/remediation, documentation/finalization, inspection, and cleanup, with exact fixture, injected interruption, expected recovery, and observed result identities
- [x] #2 Coverage includes replay, repository ownership rejection and process-crash release, process/application restart, machine-reboot assumptions, host interruption, cancellation, complete and partial child creation, unknown writes, unrelated dirty changes, concrete overlap, corrupt history, no-progress, and orphaned private-bundle cleanup
- [x] #3 The matrix distinguishes guarantees proven in-process or by subprocess tests from unsupported host, platform, reboot, cross-machine, live-server, or model behavior; any opt-in live exercise requires separate current-user authorization and is reported independently
- [x] #4 A bounded machine-readable evidence package maps every TASK-88 acceptance criterion to exact tests, artifacts, comparison outcomes, recovery evidence, unsupported guarantees, and unresolved risks without treating summaries or task completion as proof
- [x] #5 Evidence generation is deterministic and read-only with respect to Backlog, Git, production journals, workers, authorization, and transition authority; corrupt, incomplete, stale, conflicting, or unexplained evidence fails closed
- [x] #6 Focused matrix tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass, or the task recommends one exact bounded corrective task without weakening decision-1
- [x] #7 The package recommends owner cutover-prerequisite review only when evidence passes and explicitly states that review, cutover-task creation, authority handoff, compatibility, and rollback decisions remain unapproved
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add one standalone pure version-1 cutover-evidence module with closed registries for all TASK-88 acceptance criteria, lifecycle intent/acknowledgement boundaries, required crash/recovery/overlap/corruption/cleanup scenarios, stable producing-suite/test identities, proof classes, and explicitly unsupported guarantees. 2. Accept one strict sealed observation envelope containing exact matrix-case outcomes, shadow comparison classifications, protocol/catalog versions, fixture and observed-result identities/digests, and separate source authority fields; reject unknown, missing, duplicate, skipped, stale-version, conflicting, mismatched, or expectation-inconsistent evidence without adapters or ambient reads. 3. Emit canonical deterministic machine-readable coverage and evidence rows, unsupported guarantees, residual risks, package digest, and fixed no-write/no-dispatch/no-authorization/no-transition/no-cutover invariants; distinguish catalogued, mapped, structurally observed, unsupported, missing, and conflicting evidence, and state that digests do not authenticate test execution, current owner approval, or current source freshness. 4. Gate the only positive recommendation to narrowly worded owner-review-may-be-requested when every required supported row and all 15 TASK-88 mappings are structurally complete and passing; otherwise emit no recommendation. Never emit cutover readiness, eligibility, approval, effects, receipts, or commands. 5. Add one focused test file covering complete matrix assembly, all required inventories and mappings, parity/approved-difference/refusal/ambiguity/divergence evidence, deterministic ordering/digests, frozen-input non-mutation, source dependency boundaries, and fail-closed malformed/incomplete/duplicate/stale/conflicting/synthetic-pass cases. 6. Run the focused matrix tests and every stable existing suite named by the package, including protocol, production controller/ledger/store, host, graph, recovery, split/materialization, remediation, shadow comparison/integration, inspection, and cleanup; retain real reboot, cross-machine, physical power-loss, live model/server, and unsupported platform claims as explicit non-proofs. 7. Run pnpm check, pnpm typecheck, full pnpm test, pnpm build, and git diff --check; then map objective command results to the package limitations and recommend only owner prerequisite review or one exact corrective task, without activating routing or changing compatibility/rollback policy.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. Although the evidence spans multiple existing subsystems, implementation is bounded to one new authority-free pure catalog/evaluator and one focused test file; no existing TASK-88.12.2-owned file, CLI, controller, store, journal, generated guidance, or durable documentation will be edited. Scout found strong existing objective coverage for every required AC2 scenario, with real reboot, cross-machine, physical power loss, arbitrary application restart, unsupported platforms, and live model/server behavior remaining explicit assumptions or unsupported guarantees. Oracle critique is adopted: static titles or caller-supplied pass claims are not authenticated execution proof; expected outcomes live only in the closed registry; observations carry actual reason/disposition identities; package digests prove deterministic bytes only; evidence classes stay distinct; unsupported mapping is coverage rather than satisfaction; and output never says ready, eligible, approved, or cutover recommended. External focused/full Vitest command results remain separate execution evidence during finalization. Coverage disposition: add, because a new evidence contract needs direct completeness, fail-closed, determinism, and no-authority regression tests. No live exercise is authorized or planned.

Implemented the bounded matrix/evidence slice in new src/commands/forbin-cutover-evidence.ts and test/forbin-cutover-evidence.test.ts only. The version-1 closed registry maps all 15 TASK-88 criteria, 30 required scenarios, 38 lifecycle boundaries, and all 20 production effect kinds to stable exact fixture/test identities, proof classes, injected interruptions, expected recovery, observed result identities, and separate unsupported guarantees. The pure strict evaluator rejects unknown/missing/duplicate/skipped/stale-version/stale-catalog/proof-upgraded/result-mismatched evidence; canonicalizes order and digests; distinguishes observation matching from production guarantee satisfaction; and emits only none or owner-review-may-be-requested with every authority/write/cutover flag false. It explicitly labels caller observations unauthenticated and repository/worktree digests sealed but not ambiently fresh. Focused tests passed 8/8, including source-title existence, complete inventories, all comparison outcomes, deterministic frozen-input behavior, fail-closed evidence, and forbidden adapter/import checks. The consolidated referenced matrix run passed 339/339 across 18 files, covering pure protocol, production protocol/controller/ledger/store, subprocess host, graph, recovery, split/materialization, remediation, shadow comparison/integration, inspection, retention, and cleanup. No live model/server, reboot, cross-machine, physical power-loss, or unsupported-platform exercise was run or inferred.

Final objective verification: the focused evidence package suite passed 8/8; the consolidated 18-file matrix passed 339/339; full pnpm test passed 739/739 across 29 files; pnpm check passed across 80 files; pnpm typecheck passed; pnpm build produced ESM and declarations; git diff --check passed. The worktree reread shows this task owns only new src/commands/forbin-cutover-evidence.ts and test/forbin-cutover-evidence.test.ts; prior TASK-88.12.2 source/generated changes remain present and untouched. Evidence status supports only the package wording owner-review-may-be-requested. It does not authenticate caller observations by itself; the command results above are the separate execution evidence. Unsupported guarantees remain physical reboot/power loss, cross-machine/copied/restored recovery, unsupported platform/runtime behavior, live model/production server behavior, arbitrary application state outside the foreground controller, package-level test-run authentication/long-term freshness, and owner instruction authenticity. Documentation impact: no-durable-drift for this slice. TASK-88.12.4 explicitly owns final evidence reconciliation plus source/generated/README/AGENTS/doc-3/doc-4 synchronization and the visible owner decisions; changing those now would duplicate downstream scope. No cutover review has been conducted, no owner decision inferred, and no cutover task, authority handoff, compatibility change, rollback change, routing activation, or live exercise is authorized.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added a standalone pure version-1 controller crash-matrix and cutover-evidence package. Its closed registry maps all 15 TASK-88 criteria, 30 lifecycle/crash/comparison scenarios, 38 intent/acknowledgement boundaries, and all 20 production effect kinds to exact stable fixtures, proof classes, interruption/recovery expectations, result identities, evidence digests, unsupported guarantees, and residual risks. Strict evaluation fails closed on malformed, incomplete, skipped, duplicate, stale-version/catalog, proof-upgraded, mismatched, unknown, or conflicting evidence; canonical output is deterministic and fixes every write, dispatch, ownership, authorization, transition, cleanup, compatibility, rollback, and cutover flag false. Only structurally complete evidence may say owner-review-may-be-requested, explicitly without test authentication, current-source freshness, approval, eligibility, or authority. Verified focused 8/8, consolidated matrix 339/339 across 18 suites, full tests 739/739 across 29 files, check, typecheck, build, and diff-check. Real reboot/power loss, cross-machine recovery, unsupported platforms, live model/server behavior, arbitrary external application recovery, and owner authenticity remain unsupported. TASK-88.12.4 retains final documentation reconciliation and sequential owner review; no cutover action was authorized.
<!-- SECTION:FINAL_SUMMARY:END -->
