---
id: TASK-88.10.2
title: Integrate receipt-bound bounded remediation lifecycle
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 03:42'
updated_date: '2026-07-27 05:38'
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
- [x] #1 Must-fix findings are parsed into one exact versioned remediation generation and evaluated through the existing remediation evaluator without duplicating its policy in the controller
- [x] #2 Every remediation request binds exact review evidence, task scope, allowed files and criteria, budgets, owner authorization when required, repository state, and intent-before-write evidence into one retained private bundle and opaque receipt
- [x] #3 One fresh remediation worker runs serially from the exact receipt, and malformed findings, stale state, owner uncertainty, unknown writes, partial outcomes, or receipt mismatch fail closed
- [x] #4 Finding and task budgets, no-progress, repeated equivalent failure, regression, and repair-mode owner gates retain their existing TASK-87 semantics
- [x] #5 Every completed or stopped remediation path cleans only its exact receipt after result and authoritative reread acknowledgement; no broad cleanup or chat reconstruction is accepted
- [x] #6 Focused evaluator, bundle, protocol, controller, worker, budget, owner-pause, crash-boundary, and cleanup tests pass
- [x] #7 Finalization records one-line documentation drift and defers map-repo until TASK-88
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Correct generation assembly to use canonical criterion indices and derive allowed paths only from the existing evaluator-selected finding set, with bundle-level exact matching and mixed subset tests. 2. Make remediation preparation crash-recoverable by deriving one deterministic private bundle identity from the intent-bound custody, accepting only byte-identical existing bytes, and routing named resume of an unresolved prepare through the same retained generation and receipt. 3. Route the one allowed same-receipt no-write retry back through receipt evaluation so controller preflight freshly compares Backlog, task fingerprint, repository identity, and worktree custody before any redispatch; changed or unavailable evidence marks exact cleanup and stops. 4. Re-run focused evaluator/bundle/protocol/controller/host tests, pnpm check, pnpm typecheck, full tests, and diff-check; then obtain a fresh independent review. 5. Finalize with no-durable-drift unless verification establishes an exact bounded documentation change; do not enter TASK-88.10.3 re-review invalidation scope.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. TASK-88.10.1 is Done; repository exploration confirms the existing TASK-87 evaluator and private bundle APIs are reusable, while production protocol/controller currently stop at placeholder remediation effects and generic materialization-only cleanup. Scope remains bounded to the referenced runtime contracts and focused tests. Coverage classification: update/add—retain existing TASK-87 bundle compatibility, extend its custody/cleanup tests, and add missing production protocol/controller/worker regressions.

Implemented the receipt-bound remediation runtime slice. Must-fix review evidence now carries exact evaluator-shaped findings; the durable state retains ordered finding history and automatic/approved authorization. The controller binds an exact v2 evaluator generation and production custody before intent, prepares/evaluates the existing TASK-87 private bundle, dispatches one fresh serial receipt-only remediation worker, permits one unchanged no-write same-receipt retry, and routes exact acknowledged cleanup through bundle-kind-specific APIs. Remediation bundles add optional production custody for compatibility and enforce exact criteria, allowed paths, budgets, repository/review/intent digests plus authoritative absence rereads. Removed the duplicated controller 12-pass branch so TASK-87 evaluator remains policy authority. Coverage: add/update. Focused remediation/evaluator/bundle/protocol/controller/host tests pass 145/145; pnpm check and pnpm typecheck pass.

Verification complete: focused evaluator/bundle/protocol/controller/worker-host coverage 145/145; pnpm check; pnpm typecheck; full pnpm test 673/673; git diff --check. The only implementation-time failures were expected contract-test updates while replacing placeholder remediation effects with explicit generation/receipt/worker phases; each was corrected and all suites now pass. Documentation classification: no-durable-drift because decision-1, doc-3, and doc-4 already define the evaluator-owned budgets, serial receipt-only lifecycle, owner gates, private cleanup, and no-cutover boundary. Defer map-repo until TASK-88.

Independent review verdict: must-fix. Retained keys: R88.10.2-SUBSET-PATH-CUSTODY (controller derives allowed paths from all findings instead of evaluator-selected subset); R88.10.2-CRITERION-IDENTITY (production uses criterion prose rather than canonical Backlog criterion IDs); R88.10.2-PREPARE-CRASH-ORPHAN (random private bundle ID is not intent-bound before write); R88.10.2-STALE-NO-WRITE-RETRY (same-receipt retry lacks fresh repository-state comparison). Finalization remains blocked pending bounded remediation and re-verification.

Review remediation completed for all four retained keys. R88.10.2-SUBSET-PATH-CUSTODY: controller now invokes the existing evaluator before custody assembly and grants paths only from evaluator-selected finding keys; bundle tests cover mixed disjoint subsets and reject blocked-path authority. R88.10.2-CRITERION-IDENTITY: evaluator/custody criteria now use canonical Backlog criterion indices, with controller crash integration asserting ID-based mapping. R88.10.2-PREPARE-CRASH-ORPHAN: deterministic intent-derived bundle IDs recover only byte-identical bytes; named resume reuses the retained generation, resolves the old intent, and exact cleanup is tested after acknowledgement loss. R88.10.2-STALE-NO-WRITE-RETRY: the one retry now re-enters receipt evaluation, whose fresh preflight/custody comparison blocks changed repository evidence before redispatch and still cleans the exact receipt. Focused coverage passes 147/147; check/typecheck/diff-check pass. Full suite first hit one unrelated agent-browser SIGTERM timing failure, its focused retry passed, and the complete rerun passed 675/675.

Fresh independent re-review passed with no findings. All four retained keys are resolved; reviewer confirmed AC #1-#7, receipt-only serial dispatch, evaluator-owned budgets and owner gates, exact cleanup, v1 bundle compatibility, and the TASK-88.10.3 boundary. Documentation drift: no-durable-drift; existing decision-1, doc-3, and doc-4 remain accurate. Map-repo deferred until TASK-88.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Integrated the existing TASK-87 remediation evaluator and private receipt bundle into the production controller as an intent-bound serial phase. Must-fix review evidence now produces one exact v2 generation with canonical criterion IDs, evaluator-selected paths, ordered finding history, budgets, authorization, repository/task evidence, and durable production custody. Preparation uses a deterministic private identity and byte-identical crash recovery; receipt evaluation gates one fresh receipt-only worker, including one unchanged-state retry through fresh preflight. Malformed, stale, owner-uncertain, partial, unknown-write, replayed, or mismatched evidence fails closed, and every stopped/completed path uses exact-receipt absence-verified acknowledged cleanup. Preserved v1 bundle compatibility and removed duplicated controller budget policy. Verified with focused tests 147/147, pnpm check, pnpm typecheck, full suite 675/675 on rerun after one unrelated timing test passed focused retry, git diff --check, and a fresh independent re-review with no findings. No durable documentation drift; map-repo deferred until TASK-88.
<!-- SECTION:FINAL_SUMMARY:END -->
