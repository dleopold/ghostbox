---
id: TASK-88.3
title: Define the production Forbin run protocol and authority contracts
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 16:01'
updated_date: '2026-07-26 19:33'
labels:
  - forbin
  - loop
  - controller
  - reliability
dependencies:
  - TASK-88.2
references:
  - src/commands/forbin-run-protocol.ts
  - test/forbin-run-protocol.test.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88
priority: high
type: enhancement
ordinal: 114000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Define the minimal versioned production event, effect, observation, result, and reducer contracts that later executable-controller slices must implement. Translate TASK-88.1 prototype evidence through decision-1 rather than promoting it unchanged. Chat remains authoritative for owner decisions, Backlog for task state and relationships, and Git/worktree for repository truth; the protocol may retain only safety-critical run sequencing and effect evidence. Cover every activated lifecycle phase up front so later slices do not invent incompatible authority or journal semantics. No storage, host I/O, CLI wiring, production cutover, daemon, database, second index, multi-writer, distributed lease or fencing, automatic resume, prompt fallback, or duplicated Backlog/Git state is in scope. Any need for a non-activated branch or broader authority must stop for an owner decision.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Versioned contracts bind every accepted event, typed effect, observation, worker result, recovery disposition, and cleanup acknowledgement to the exact run, generation, task, role, effect, and canonical payload identity.
- [x] #2 The pure reducer models fresh runs, named resumes, serial execution, owner pauses, retries and no-progress budgets, split, review, remediation, documentation, finalization, and terminal outcomes without treating worker prose as transition authority.
- [x] #3 Fresh runs compile current Backlog state, while named resumes preserve recorded effects and refresh only untouched pending structure; completed, partial, or uncertain effects cannot be replayed or reinterpreted.
- [x] #4 Persistable state is limited to normalized authorization, identities, event order and phase, observation digests, intent and outcome uncertainty, write boundaries, worker correlation, budgets, cleanup, and outcomes; queue and relationship evidence does not become a second authoritative Backlog graph.
- [x] #5 Deterministic replay yields byte-identical derived state and next effects, and rejects malformed, duplicate, stale, out-of-order, mismatched, post-terminal, and authority-invalid inputs with explicit fail-closed dispositions.
- [x] #6 Focused tests cover every transition family and authority class, including correction-plus-resume, split approval, abort, remediation decisions, and unresolved effects; required project checks pass.
- [x] #7 Finalization records a one-line documentation-drift assessment and leaves milestone-level map-repo work until the TASK-88 implementation sequence is complete.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Freeze the TASK-88.1 v1 protocol, store, host adapter, and their tests as prototype evidence. Add a separate pure production-v2 protocol module and focused test suite so no v1 journal or consumer is silently reinterpreted and no storage, host, CLI, or cutover occurs. 2. Define exact v2 envelopes for fresh start, named/correction-plus resume, effect intent and observation, typed worker result, owner decision/pause/abort, recovery disposition, cleanup acknowledgement, and terminal outcome. Bind each applicable record to run, run generation, task, role/purpose, effect, and canonical digest-only payload/evidence identity; keep worker prose and Backlog/Git copies out. 3. Implement a deterministic reducer with coarse entry/scheduling/task-work/review/documentation/finalization/terminal stages plus running/owner-paused/recovery-paused/unresolved gates. Derive one serial effect at a time across current Backlog/worktree/history compilation, host lifecycle, split/materialization, review/remediation, documentation, finalization, and receipt cleanup. 4. Enforce fresh current-state compilation and named-resume generation advancement with pending-only refresh. Preserve old completed/partial/uncertain/write-crossed effects, permit only read-only reconciliation referencing unresolved prior effects, consume correction-plus-resume authority on the first resumed transition, and enforce exact recovery/no-progress budgets without replay or prose authority. 5. Add focused production-v2 tests for every transition/authority family, exact schema and identity rejection, correction-plus-resume, split approval, abort, remediation, owner pauses, cleanup, unresolved resume, deterministic byte-identical replay, terminal absorption, and absence of persisted Backlog/Git graphs. Leave v1 compatibility tests unchanged. 6. Verify production-v2 and existing v1 host/store suites, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check; classify documentation drift and finalize per Backlog guidance.

7. Review remediation: harden no-write retry proof and stable budgets; reject resume across pending owner gates and preserve unresolved root ancestry; refresh Backlog after each finalized task; enforce same-receipt evaluation/result/cleanup barriers; route aborted/error reconciliation to recovery; validate exact result-code matrices and recovery task bindings; add missing authority/transition regressions, rerun full verification, and obtain fresh re-review.

8. Second-review remediation after oracle critique: deactivate automatic handoff no-write retry in production v2 (retain typed result as terminal-stop evidence only), preserve uncertain/consumed authorization, clean any remediation receipt before terminal recovery without reevaluation, reject touched-task refresh replay, reject resume across every pending recovery state, enforce an exact owner subject/decision/target matrix, replace the unsafe positive retry test with fail-closed coverage, then rerun full verification and fresh re-review.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. The task is high-risk contract work but bounded to one pure protocol module plus focused/dependent tests; TASK-88.2 and decision-1 resolve authority choices, TASK-88.2 is Done, the worktree is clean, and storage/host I/O/CLI/cutover remain excluded. Coverage classification: update/add because production event/reducer semantics require direct regression coverage across every lifecycle and authority family. Initial research found the current v1 prototype fully defends host dispatch/reconciliation but only names later loop effects without reducing them; the production delta is fresh-versus-resume semantics, typed lifecycle results/authority, complete phase transitions, minimal persisted evidence, and explicit fail-closed recovery/cleanup behavior.

Implemented the production protocol as an isolated v2 module (src/commands/forbin-production-run-protocol.ts) so TASK-88.1 v1 journals, store, host adapter, and tests remain frozen prototype evidence and no implicit cutover occurs. The v2 exact-schema journal binds all events/effects/observations/results/owner decisions/recovery records/cleanup acknowledgements to run generation, task, role/purpose, effect, and canonical digest-only payload identity. Its pure reducer uses coarse stage/gate plus a safety cursor, derives exactly one serial effect, covers fresh compilation, pending-only named/correction resume, backlog/worktree/history reads, worker dispatch/reconcile/abort, split/materialization, review/remediation, documentation, finalization, cleanup, retries/no-progress, pauses, recovery, and terminal outcomes, and stores no Backlog graph or Git snapshot. Added 12 focused tests covering deterministic replay, full happy path, split approval/materialization, remediation, abort, unresolved and correction resumes, recovery authority, retry/no-progress exhaustion, cleanup acknowledgement, malformed/stale/duplicate/order/post-terminal rejection, and worker-prose exclusion. Coverage classification: add. Verified focused v2 tests 12/12, existing v1 protocol/store/host suites 33/33, pnpm check, and pnpm typecheck.

Independent review outcome: changes requested with nine bounded owned findings. Must fix: no-write retry lacked unchanged/no-write/unconsumed proof; resume could erase pending owner approval or orphan an older unresolved effect; successful finalization stopped after one task; remediation cleanup was not strict same-receipt completion barrier; aborted/error reconciliation dead-ended; result-code/effect matrices were incomplete; recovery task binding was missing; focused coverage omitted those paths. No owner-decision domain or excluded storage/host/CLI/cutover scope is required. TASK-88.3 remains In Progress for bounded remediation and fresh re-review.

Review remediation completed across all nine findings. Worker results now carry controller-validated boundary and canonical unchanged-state evidence; same-generation no-write retries use one stable task/material/purpose budget and reject consumed, crossed, unknown, changed, or repeated evidence. Resume rejects pending owner decisions, retains one root unresolved write through nested reconciliation, resolves the full evidence chain, and cannot terminate done while uncertainty or cleanup remains. Finalization now refreshes authoritative pending Backlog work between serial tasks. Materialization/remediation evaluation, result, cleanup, and acknowledgement require the same receipt. Aborted/error reconciliation routes through explicit recovery. Effect/outcome/result-code matrices and recovery task bindings are exact. Added multi-task, approval/decline/defer, pending-gate resume, nested resume, abort/error, no-write, receipt, result-code, recovery-task, and cleanup barrier regressions. Focused production v2 passes 20/20; frozen v1 suites 33/33; pnpm check, pnpm typecheck, full tests 564/564, pnpm build, and git diff --check pass. Coverage classification: update/add.

Fresh re-review still requested changes. Resolved seven prior keys (owner-gate resume, unresolved-root ancestry, serial refresh, receipt cleanup, abort/error recovery, result-code matrix, recovery task binding), but no-write retry remained unsafe because uncertain authorization could be downgraded and remediation retry lost its cleaned receipt. New blockers: pending refresh could return a touched task, resume could clear pending recovery, and approval-gate pause could be reinterpreted as decline. Because this is the second failed review of the remediation slice and touches authority design, implementation pauses for gb-oracle critique before further edits.

Second-review remediation followed gb-oracle's smallest-safe recommendation: production v2 no longer activates automatic handoff no-write retry. Typed no-write results must bind exact effect input, authorization, material generation, and unchanged no-write evidence, but now always route to terminal-stop and never downgrade consumed/uncertain authority. Remediation no-write cleanup consumes and acknowledges the retained receipt before recovery termination, with no reevaluation or receipt recreation. Pending refresh rejects touched tasks; resume rejects expected, outstanding, and observed-but-undisposed recovery; owner decisions use an exact subject/decision/target matrix. Focused tests now pass 24/24, including all new fail-closed paths. Frozen v1 suites pass 33/33, pnpm check/typecheck/build and git diff --check pass. The first full-suite run had one unrelated agent-browser SIGTERM cleanup timing failure; its exact focused rerun passed, and a fresh full-suite rerun passed 568/568.

Third-review remediation preserves the exact paused transition instead of refreshing/replaying the touched active task: clean owner pauses now retain stage/cursor and resume directly, while deferred approvals survive named resume as the same pending Chat-owned gate and require an exact later decision. The reducer now retains terminal consumed/uncertain authorization digests and rejects same-identity resume renewal while permitting only a distinct explicit resume authorization. Added end-to-end clean-pause correction continuation, deferred-remediation resume/approval, and consumed/uncertain authorization-reuse regressions. Focused production v2 passes 25/25; frozen v1 suites 33/33; pnpm check/typecheck/build, full tests 569/569, and git diff --check pass.

Fresh final re-review passed with no must-fix, should-fix, or nit findings. Reviewer confirmed exact clean-pause continuation, deferred approval preservation, terminal authorization identity rejection with distinct resume authority, all prior review keys resolved, and AC #1-#6 met. No remaining implementation review blocker.

Documentation drift: no-durable-drift — decision-1, doc-3, and doc-4 already describe the approved production authority boundary; this pure non-cutover protocol adds code-owned contract/test detail only, so milestone-level /map-repo remains deferred until the TASK-88 implementation sequence completes.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added an isolated production-v2 pure Forbin run protocol without changing the TASK-88.1 v1 prototype or activating storage, host I/O, CLI wiring, or cutover. The exact-schema reducer binds events, serial effects, observations, worker results, owner decisions, recovery, cleanup, authorization, generations, paused continuations, and terminal evidence; models fresh and named/correction resume, split/materialization, review/remediation, documentation/finalization, budgets, uncertainty, and fail-closed recovery; and persists no Backlog/Git graph. Added 25 focused transition/authority regressions, resolved all independent review findings through bounded remediation and oracle critique, and passed final review. Verified focused v2 25/25, frozen v1 suites 33/33, pnpm check, pnpm typecheck, full tests 569/569, pnpm build, and git diff --check. Documentation drift: no-durable-drift; defer /map-repo until the TASK-88 milestone.
<!-- SECTION:FINAL_SUMMARY:END -->
