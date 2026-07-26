---
id: TASK-88.9.1
title: Add durable split-saga protocol and replay custody
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 23:43'
updated_date: '2026-07-26 23:50'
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
- [ ] #1 A split-proposed execution result is accepted only with implementationEdits false and one exact versioned manifest whose identity binds the originating run, generation, effect, task, and result.
- [ ] #2 The journal durably records the exact effective manifest, validator and lifecycle evidence, relevant-state generation, revision attempts and rejected signatures, and distinguishes automatic, approved-and-run, and approved-create-and-stop authorization.
- [ ] #3 Owner approval is requested only after full lifecycle validation and binds one immutable effective manifest, validator result, relevant-state digest, and materialization attempt token.
- [ ] #4 Reducer state and derived effects enforce bounded acyclic child scope, exclusive acceptance-criterion ownership, complete parent criterion coverage, and pre-edit-only splitting without reconstructing policy outside supported helpers.
- [ ] #5 Named resume reproduces the exact split saga from journal events; legacy, incomplete, stale, malformed, mismatched, or ambiguous evidence stops visibly without inference or replay.
- [ ] #6 Focused protocol, parser, reducer, and replay tests cover no-split, automatic and both approved modes, invalid and revision-required manifests, stale evidence, approval staleness, interruption at each new durable event boundary, and backward fail-closed journal handling.
- [ ] #7 Required project checks pass and finalization records one-line documentation drift while deferring map-repo until TASK-88 completion.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Extend the production run protocol with additive, journaled split-saga evidence: status-specific exact pre-edit proposal/revision worker evidence, exact lifecycle input/result evidence, effective-manifest validation, deterministic digests, revision history, and split-specific authorization state. Preserve legacy version-2 event parsing by allowing absent new fields only as legacy evidence, then route any attempted legacy split transition to an explicit fail-closed stop rather than normalizing or reconstructing it. 2. Add reducer-owned split-saga state and exact binding helpers so a controller can bind one lifecycle input to the derived helper effect before intent persistence; validate observations by freshly rerunning the supported manifest and lifecycle helpers and correlating result codes, modes, identities, and digests. 3. Change split transitions so split=ask never requests approval before successful lifecycle validation; model automatic, approved-and-run, and approved-create-and-stop authorization distinctly with immutable manifest, validator, relevant-state, and attempt-token bindings. Add durable protocol transitions for bounded split revision custody while leaving host/controller routing unavailable for TASK-88.9.2. 4. Strengthen named replay/resume classification so exact saga state survives, while incomplete, stale, malformed, mismatched, ambiguous, or legacy split evidence stops visibly without inference. 5. Add/update focused production protocol and ledger tests for no-split compatibility, exact proposals, invalid/revision flows, all authorization modes, approval staleness, event interruption/replay boundaries, and fail-closed legacy evidence. Run focused suites, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check; then classify documentation drift and finalize while deferring map-repo until TASK-88 completion.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. The parent was deliberately split into serial safety slices; this child is now bounded to the production protocol, append-only replay custody, and focused tests. It excludes controller/host worker routing, Backlog writes, post-materialization verification, cleanup execution, generated templates, public CLI cutover, and parallel writers. Dependency TASK-88.8 is Done and the worktree is clean. Existing decision-1/doc-3/doc-4 establish the exact authority and fail-closed replay boundaries. Coverage classification: add/update because new status-specific event evidence, reducer transitions, legacy compatibility stops, owner authorization variants, and interruption points require direct protocol and ledger regression defense.
<!-- SECTION:NOTES:END -->
