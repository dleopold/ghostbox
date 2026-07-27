---
id: TASK-88.10.2
title: Integrate receipt-bound bounded remediation lifecycle
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 03:42'
updated_date: '2026-07-27 05:21'
labels:
  - forbin
  - loop
  - controller
  - remediation
dependencies:
  - TASK-88.10.1
references:
  - src/commands/forbin-remediation.ts
  - src/commands/forbin-remediation-bundle.ts
  - src/commands/forbin-private-bundle-store.ts
  - src/commands/forbin-production-run-protocol.ts
  - src/commands/forbin-production-controller.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88.10
priority: high
type: enhancement
ordinal: 128000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Make must-fix findings route through the existing TASK-87 versioned remediation evaluator and private receipt-bound bundle contract as a runtime-owned serial phase. Preserve exact finding and task budgets, repair-mode owner gates, allowed files and criteria, intent-before-write evidence, one fresh bounded remediation worker, and acknowledged exact-receipt cleanup. Evaluator and worker outputs remain evidence rather than transition authority; no autonomous scope expansion, parallel repair, or prompt reconstruction is allowed.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Must-fix findings are parsed into one exact versioned remediation generation and evaluated through the existing remediation evaluator without duplicating its policy in the controller
- [ ] #2 Every remediation request binds exact review evidence, task scope, allowed files and criteria, budgets, owner authorization when required, repository state, and intent-before-write evidence into one retained private bundle and opaque receipt
- [ ] #3 One fresh remediation worker runs serially from the exact receipt, and malformed findings, stale state, owner uncertainty, unknown writes, partial outcomes, or receipt mismatch fail closed
- [ ] #4 Finding and task budgets, no-progress, repeated equivalent failure, regression, and repair-mode owner gates retain their existing TASK-87 semantics
- [ ] #5 Every completed or stopped remediation path cleans only its exact receipt after result and authoritative reread acknowledgement; no broad cleanup or chat reconstruction is accepted
- [ ] #6 Focused evaluator, bundle, protocol, controller, worker, budget, owner-pause, crash-boundary, and cleanup tests pass
- [ ] #7 Finalization records one-line documentation drift and defers map-repo until TASK-88
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Extend the production review/remediation evidence model so must-fix results carry exact evaluator-shaped findings and the journal retains ordered finding history, evaluator input/result digests, authorization, repository/task scope, allowed paths, budgets, and intent-before-write custody. 2. Extend the existing TASK-87 private remediation bundle additively for production custody and authoritative exact-receipt cleanup while preserving legacy v1 preparation compatibility and pure evaluator policy ownership. 3. Bind the exact remediation generation before intent, execute prepare/evaluate through the existing bundle APIs, retain the opaque receipt, dispatch one fresh serial remediation worker from receipt-only handoff, and fail closed on stale/malformed/mismatched/partial/unknown evidence. 4. Add focused bundle, protocol, controller, worker-host, budget, owner-gate, crash/restart, and cleanup regressions; run focused tests, pnpm check, pnpm typecheck, pnpm test, and git diff --check. 5. Complete required independent review, classify documentation drift, and finalize without entering TASK-88.10.3 invalidation/re-review scope.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. TASK-88.10.1 is Done; repository exploration confirms the existing TASK-87 evaluator and private bundle APIs are reusable, while production protocol/controller currently stop at placeholder remediation effects and generic materialization-only cleanup. Scope remains bounded to the referenced runtime contracts and focused tests. Coverage classification: update/add—retain existing TASK-87 bundle compatibility, extend its custody/cleanup tests, and add missing production protocol/controller/worker regressions.

Implemented the receipt-bound remediation runtime slice. Must-fix review evidence now carries exact evaluator-shaped findings; the durable state retains ordered finding history and automatic/approved authorization. The controller binds an exact v2 evaluator generation and production custody before intent, prepares/evaluates the existing TASK-87 private bundle, dispatches one fresh serial receipt-only remediation worker, permits one unchanged no-write same-receipt retry, and routes exact acknowledged cleanup through bundle-kind-specific APIs. Remediation bundles add optional production custody for compatibility and enforce exact criteria, allowed paths, budgets, repository/review/intent digests plus authoritative absence rereads. Removed the duplicated controller 12-pass branch so TASK-87 evaluator remains policy authority. Coverage: add/update. Focused remediation/evaluator/bundle/protocol/controller/host tests pass 145/145; pnpm check and pnpm typecheck pass.

Verification complete: focused evaluator/bundle/protocol/controller/worker-host coverage 145/145; pnpm check; pnpm typecheck; full pnpm test 673/673; git diff --check. The only implementation-time failures were expected contract-test updates while replacing placeholder remediation effects with explicit generation/receipt/worker phases; each was corrected and all suites now pass. Documentation classification: no-durable-drift because decision-1, doc-3, and doc-4 already define the evaluator-owned budgets, serial receipt-only lifecycle, owner gates, private cleanup, and no-cutover boundary. Defer map-repo until TASK-88.

Independent review verdict: must-fix. Retained keys: R88.10.2-SUBSET-PATH-CUSTODY (controller derives allowed paths from all findings instead of evaluator-selected subset); R88.10.2-CRITERION-IDENTITY (production uses criterion prose rather than canonical Backlog criterion IDs); R88.10.2-PREPARE-CRASH-ORPHAN (random private bundle ID is not intent-bound before write); R88.10.2-STALE-NO-WRITE-RETRY (same-receipt retry lacks fresh repository-state comparison). Finalization remains blocked pending bounded remediation and re-verification.
<!-- SECTION:NOTES:END -->
