---
id: TASK-88.9.2
title: Route split revision and materialization through fresh workers
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 23:43'
updated_date: '2026-07-27 00:10'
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
