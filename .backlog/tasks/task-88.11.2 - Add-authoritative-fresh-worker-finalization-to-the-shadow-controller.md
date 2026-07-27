---
id: TASK-88.11.2
title: Add authoritative fresh-worker finalization to the shadow controller
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 13:30'
updated_date: '2026-07-27 16:10'
labels:
  - forbin
  - loop
  - controller
  - finalization
dependencies:
  - TASK-88.11.1
references:
  - src/commands/forbin-production-run-protocol.ts
  - src/commands/forbin-production-controller.ts
  - src/commands/opencode-production-worker-host.ts
  - src/commands/forbin-execution-graph.ts
  - test/forbin-production-run-protocol.test.ts
  - test/forbin-production-controller.test.ts
  - test/forbin-host-boundary.test.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88.11
priority: high
type: enhancement
ordinal: 132000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Integrate the final task-status lifecycle into the internal non-cutover production controller after documentation routing. Dispatch one fresh finalize-task direct child with an exact passed-review or legitimate review-bypass envelope, then use fresh authoritative Backlog and Git rereads to determine whether every acceptance criterion, test claim, dependency barrier, documentation acknowledgement, and unchanged finalization identity supports scoped Backlog finalization. The journal records intents, observations, status outcomes, cleanup, recovery, and acknowledgements but never replaces Backlog task authority. Refuse stale, changed, contradictory, insufficient, partial, uncertain, or meaning-changing evidence. Never archive tasks, broaden criteria, remediate implementation, infer owner decisions, fall back to the prompt controller, or activate production cutover.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Only one fresh finalize-task direct child receives an exact run-, generation-, task-, review-or-bypass-, criterion-, verification-, dependency-, documentation-, and repository-bound finalization envelope.
- [x] #2 Immediately before and after finalization, authoritative Backlog and Git rereads verify task status, acceptance criteria, dependencies and relationships, exact changed paths, test evidence, documentation acknowledgements, and unchanged review/finalization identities.
- [x] #3 The worker uses existing scoped Backlog workflows to check only supported criteria, write a concise final summary, and move only the exact task to Done; it never archives a task or changes scope, dependencies, criteria, plans, implementation, or unrelated metadata.
- [x] #4 Stale task state, changed Git evidence, unsupported criteria, contradictory tests, invalidated review, incomplete documentation, wrong task identity, unknown writes, partial Backlog results, or uncertain cleanup leaves the task unfinished with an explicit fail-closed terminal or pause outcome.
- [x] #5 Terminal outcomes and every owned private-resource cleanup are journaled and acknowledged only after exact result and absence rereads; restart or named resume never duplicates finalization or cleanup.
- [x] #6 Protocol, controller, host, and integration tests cover success, review bypass, refusal, stale task state, changed Git evidence, unsupported criteria, Backlog write failure, terminal cleanup, interruption at each intent/observation/acknowledgement boundary, and named resume.
- [x] #7 Required focused checks, project check, typecheck, build, and git diff --check pass; finalization records one-line documentation drift and defers map-repo until TASK-88 completes.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Extend production-v2 protocol custody with an exact generation-bound finalization envelope, pre/post authoritative finalization observations, one fresh direct-child dispatch identity, strict result evidence, replay/resume invariants, and fail-closed transitions that never accept Done before verified Backlog/Git rereads. 2. Add controller-owned finalization assembly and verification using fresh task/dependency/relationship/criterion/worktree observations plus passed-review or legitimate-bypass and documentation acknowledgement evidence; route finalization through the existing host create/dispatch/reconcile lifecycle and reject stale, contradictory, partial, unknown-write, or identity-mismatched evidence. 3. Harden the OpenCode production host decoder and canonical handoff for finalize-task so only the exact bounded envelope and scoped result contract are accepted, with no duplicate dispatch on named resume. 4. Add or update focused protocol, controller, host, and boundary regressions for success, review bypass, stale task/Git, unsupported criteria, contradictory verification, Backlog failure, terminal cleanup, every journal boundary, and named resume. 5. Run focused suites, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check; then perform required review/finalization and record no-durable-drift or exact bounded durable drift while deferring map-repo until TASK-88.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. TASK-88.11.1 is Done; the existing production-v2 reducer, controller authority readers, direct-child host lifecycle, and journal/recovery machinery bound the work to protocol/controller/host plus focused tests without production cutover. The worktree has an unrelated user-owned .opencode/opencode.json modification that must remain untouched. Coverage classification: add/update because the new envelope, pre/post authority gates, host contract, failure matrix, and interruption/resume boundaries require direct regressions while existing serial lifecycle coverage should be strengthened.

Implemented the production-v2 finalization saga. Documentation completion now starts a fresh gb-task-runner host lifecycle, observes exact finalization authority immediately after child creation and before dispatch, binds one run/generation/task/review-or-policy-off-bypass/criterion/verification/dependency/relationship/documentation/repository envelope, and routes only that canonical handoff. Finalizer done results require exact criterion IDs, final-summary digest, Done identity, empty owned-resource custody, and cleanup-absence evidence; a controller-owned post-result Backlog/Git/byte reread verifies unchanged task meaning and relationships, all criteria checked, final summary, exact dependency state, repository paths/content, and identity before queue refresh. Stale task/Git, unsupported criteria, malformed identities, unknown or failed writes, incomplete documentation, and post-result contradictions fail closed. Named resume refreshes pre/post authority and retains one dispatch. Coverage classification: add/update. Focused protocol/controller/host/boundary suites pass 120/120; pnpm typecheck and git diff --check pass. pnpm check identified one test-only let-to-const diagnostic, now corrected; full required checks remain to rerun.

Final validation: focused protocol/controller/host/boundary suites pass 120/120; pnpm check passes; pnpm typecheck passes; full pnpm test passes 705/705 across 26 files; pnpm build passes; git diff --check passes. The finalizer handoff includes only scoped task-finalization Backlog commands and explicit forbidden mutations, host decoding rejects criterion/cleanup identity mismatches, authoritative finalization observations cover task/dependency/relationship/Git/byte/final-summary state, and no legacy worker.finalize adapter or prompt fallback remains. Documentation drift: no-durable-drift — this child implements the already documented finalization boundary in runtime protocol/controller/host code and regression tests; no Backlog guide, decision, managed agent, README, or generated template became stale. map-repo remains deferred until TASK-88 completes.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added authoritative fresh-worker finalization to the internal production-v2 shadow controller. Finalization now uses one exact direct-child handoff bound to run/generation/task, passed review or policy-off bypass, criteria, verification, dependency/relationship, documentation, and repository evidence; strict host/protocol result custody and fresh pre/post Backlog/Git/byte rereads prevent stale, broadened, partial, uncertain, or identity-mismatched finalization and duplicate resume dispatch. Added success, bypass, stale task/Git, unsupported criterion, write-failure, cleanup, and named-resume coverage. Verified with focused suites 120/120, pnpm check, pnpm typecheck, full pnpm test 705/705, pnpm build, and git diff --check.
<!-- SECTION:FINAL_SUMMARY:END -->
