---
id: TASK-88.9.1
title: Add durable split-saga protocol and replay custody
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 23:43'
updated_date: '2026-07-27 00:09'
labels:
  - forbin
  - loop
  - controller
  - split
  - protocol
dependencies:
  - TASK-88.8
references:
  - src/commands/forbin-production-run-protocol.ts
  - src/commands/forbin-manifest.ts
  - src/commands/forbin-split-lifecycle.ts
  - src/commands/forbin-run-store.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88.9
priority: high
type: enhancement
ordinal: 124000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Extend the internal production-v2 run contract so one split proposal and its subsequent lifecycle generation are durable, exact, replayable controller state rather than digest-only or in-memory evidence. Preserve pre-edit eligibility, immutable manifest validation, exclusive criterion ownership, bounded revision evidence, automatic versus owner-approved authorization, and fail-closed replay. Existing or incomplete journal generations must remain inspectable and stop safely when exact saga evidence is unavailable. This task defines durable custody and reducer transitions only; worker routing, Backlog materialization writes, post-write verification, cleanup execution, and production cutover remain outside scope.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A split-proposed execution result is accepted only with implementationEdits false and one exact versioned manifest whose identity binds the originating run, generation, effect, task, and result.
- [x] #2 The journal durably records the exact effective manifest, validator and lifecycle evidence, relevant-state generation, revision attempts and rejected signatures, and distinguishes automatic, approved-and-run, and approved-create-and-stop authorization.
- [x] #3 Owner approval is requested only after full lifecycle validation and binds one immutable effective manifest, validator result, relevant-state digest, and materialization attempt token.
- [x] #4 Reducer state and derived effects enforce bounded acyclic child scope, exclusive acceptance-criterion ownership, complete parent criterion coverage, and pre-edit-only splitting without reconstructing policy outside supported helpers.
- [x] #5 Named resume reproduces the exact split saga from journal events; legacy, incomplete, stale, malformed, mismatched, or ambiguous evidence stops visibly without inference or replay.
- [x] #6 Focused protocol, parser, reducer, and replay tests cover no-split, automatic and both approved modes, invalid and revision-required manifests, stale evidence, approval staleness, interruption at each new durable event boundary, and backward fail-closed journal handling.
- [x] #7 Required project checks pass and finalization records one-line documentation drift while deferring map-repo until TASK-88 completion.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Extend the production run protocol with additive, journaled split-saga evidence: status-specific exact pre-edit proposal/revision worker evidence, exact lifecycle input/result evidence, effective-manifest validation, deterministic digests, revision history, and split-specific authorization state. Preserve legacy version-2 event parsing by allowing absent new fields only as legacy evidence, then route any attempted legacy split transition to an explicit fail-closed stop rather than normalizing or reconstructing it. 2. Add reducer-owned split-saga state and exact binding helpers so a controller can bind one lifecycle input to the derived helper effect before intent persistence; validate observations by freshly rerunning the supported manifest and lifecycle helpers and correlating result codes, modes, identities, and digests. 3. Change split transitions so split=ask never requests approval before successful lifecycle validation; model automatic, approved-and-run, and approved-create-and-stop authorization distinctly with immutable manifest, validator, relevant-state, and attempt-token bindings. Add durable protocol transitions for bounded split revision custody while leaving host/controller routing unavailable for TASK-88.9.2. 4. Strengthen named replay/resume classification so exact saga state survives, while incomplete, stale, malformed, mismatched, ambiguous, or legacy split evidence stops visibly without inference. 5. Add/update focused production protocol and ledger tests for no-split compatibility, exact proposals, invalid/revision flows, all authorization modes, approval staleness, event interruption/replay boundaries, and fail-closed legacy evidence. Run focused suites, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check; then classify documentation drift and finalize while deferring map-repo until TASK-88 completion.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. The parent was deliberately split into serial safety slices; this child is now bounded to the production protocol, append-only replay custody, and focused tests. It excludes controller/host worker routing, Backlog writes, post-materialization verification, cleanup execution, generated templates, public CLI cutover, and parallel writers. Dependency TASK-88.8 is Done and the worktree is clean. Existing decision-1/doc-3/doc-4 establish the exact authority and fail-closed replay boundaries. Coverage classification: add/update because new status-specific event evidence, reducer transitions, legacy compatibility stops, owner authorization variants, and interruption points require direct protocol and ledger regression defense.

Implemented the durable protocol/replay slice in src/commands/forbin-production-run-protocol.ts. Added additive production-v2 split proposal, lifecycle evaluation, and split-authorization evidence; reducer-owned splitSaga custody with immutable origin identity, exact effective manifest and derived validator/lifecycle results, revision evidence, and automatic/approved authorization variants; an intent binder that persists the exact lifecycle generation before evaluation; fresh helper revalidation of all observation evidence; approval only after lifecycle evaluation and an approval-satisfied second evaluation; stale-approval invalidation; and explicit fail-closed handling for legacy digest-only proposal or helper evidence. Revision-required state is durably preserved and pauses at the intentionally unavailable worker-routing boundary for TASK-88.9.2. No controller/host routing, Backlog writes, cleanup execution, generated templates, or cutover were added. Coverage disposition: add/update. Expanded focused protocol fixtures and regressions for automatic, approved-and-run, approved-create-and-stop, relevant-state drift, exact proposal mismatch, revision evidence, clean/interrupted named resume, legacy replay, and forged derived evidence. Focused production protocol/ledger/controller/host suites passed 76/76 before the tester addition; manifest/lifecycle/materialization helper suites passed 77/77; gb-tester added one bounded forged/legacy evaluation regression and reported the protocol suite passing 33/33 with no production blocker.

Owner declined optional independent gb-reviewer review and requested progression to TASK-88.9.2 after finalization.

Final validation: pnpm check and pnpm typecheck pass; focused production protocol/ledger/controller/host suites pass 76/76 and manifest/lifecycle/materialization helper suites pass 77/77; the final protocol suite passes 33/33 after the tester regression. The first full pnpm test run had the repository's known unrelated agent-browser SIGTERM cleanup marker ENOENT while 646 tests passed; the exact fixture then passed 1/1 in isolation and an unchanged serial full rerun passed 647/647. pnpm build and git diff --check pass. Optional independent review was declined. Documentation drift: no-durable-drift because decision-1, doc-3, and doc-4 already state exact machine-bound split custody, relevant-state, approval, write-boundary, and fail-closed replay constraints; map-repo remains deferred until TASK-88 completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added exact append-only split-saga custody to the production-v2 protocol without activating worker routing or production cutover. Split proposals now require pre-edit versioned manifest evidence bound to the originating result; helper intents persist one exact lifecycle generation; replay freshly verifies manifest and lifecycle derivations; reducer state retains immutable origin, effective manifest, validation, relevant-state, revision, and authorization evidence; ask mode validates before approval and distinguishes approved-and-run from approved-create-and-stop; stale approval and legacy, malformed, mismatched, or forged evidence stop fail-closed. Added focused automatic/approval/revision/resume/interruption/legacy regressions. Verified pnpm check, pnpm typecheck, focused suites, final full pnpm test 647/647, pnpm build, and git diff --check. Optional independent review was declined. Documentation drift: no-durable-drift; map-repo deferred until TASK-88 completion.
<!-- SECTION:FINAL_SUMMARY:END -->
