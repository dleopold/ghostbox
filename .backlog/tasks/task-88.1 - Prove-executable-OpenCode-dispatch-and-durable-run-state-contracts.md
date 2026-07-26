---
id: TASK-88.1
title: Prove executable OpenCode dispatch and durable run-state contracts
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 05:56'
updated_date: '2026-07-26 05:56'
labels:
  - forbin
  - loop
  - architecture
  - reliability
dependencies:
  - TASK-87
references:
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - src/commands/forbin-split-lifecycle.ts
  - src/commands/forbin-materialization-bundle.ts
  - src/commands/forbin-remediation.ts
  - src/commands/forbin-remediation-bundle.ts
  - src/commands/forbin-private-bundle-store.ts
  - src/program.ts
  - 'https://opencode.ai/docs/sdk/'
  - 'https://opencode.ai/docs/server/'
parent_task_id: TASK-88
priority: high
type: spike
ordinal: 112000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Establish the two foundations required before TASK-88 can be decomposed safely: a supported executable host boundary for exactly one fresh role-scoped OpenCode worker, and a versioned durable run-state design proven against current Forbin helpers. Produce executable prototypes and tests rather than a production cutover. Preserve TASK-87 bundle contracts, explicit user authority, serial execution, fail-closed unknown-write handling, and unrelated worktree changes. Do not implement the full queue, split, review, remediation, documentation, or finalization runtime in this spike; use the evidence to define their later dependency-ordered slices.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A compatibility-gated host adapter uses documented OpenCode server or SDK contracts to validate the installed host and requested role before launch, create exactly one fresh role-scoped session, correlate durable operation identity with session and message evidence, observe completion, request cancellation, and reconcile through supported reads after stream or client interruption
- [ ] #2 The host proof records launch and acknowledgement boundaries explicitly and treats missing results, unproven cancellation, outstanding write-capable work, host mismatch, stale observations, and ambiguous recovery as fail-closed outcomes that cannot be automatically redispatched
- [ ] #3 A versioned typed run, event, effect, and observation model captures immutable ordered roots and effective modes, generation and effect identity, active phase, authorization and write-boundary state, worker lifecycle, retry or no-progress accounting, pauses, cleanup, and terminal outcomes without giving worker output transition authority
- [ ] #4 A deterministic reducer and canonical serializer prove that replaying the same accepted events yields byte-identical state and next effects, while duplicate, stale, out-of-order, mismatched, or schema-invalid observations fail closed
- [ ] #5 An executable durable-store prototype proves schema validation, atomic persistence, single-controller lease rejection, restart inspection, and conservative handling of an outstanding or write-capable effect without inferring that no write occurred
- [ ] #6 The proof maps existing split-lifecycle, materialization, TASK-87 remediation-bundle, recovery-policy, Backlog, and worktree observations into typed future runtime effects without replacing their supported contracts
- [ ] #7 Focused tests cover successful launch and reconciliation, cancellation, compatibility and role rejection, deterministic replay, concurrent lease rejection, crash boundaries, stale or duplicate observations, and outstanding-effect restart behavior without requiring live network access in the default suite
- [ ] #8 The final evidence identifies supported and unsupported host guarantees, pins an explicit compatibility policy, and proposes reviewable dependency-ordered TASK-88 follow-up subtasks without creating them automatically
<!-- AC:END -->
