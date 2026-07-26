---
id: TASK-88.9.1
title: Add durable split-saga protocol and replay custody
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 23:43'
updated_date: '2026-07-26 23:48'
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
