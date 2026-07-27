---
id: TASK-88.10
title: Integrate review and bounded remediation controller phases
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 16:03'
updated_date: '2026-07-27 13:05'
labels:
  - forbin
  - loop
  - controller
  - review
dependencies:
  - TASK-88.9
references:
  - src/commands/forbin-remediation.ts
  - src/commands/forbin-remediation-bundle.ts
  - src/commands/forbin-private-bundle-store.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88
priority: high
type: enhancement
ordinal: 121000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Make independent review, bounded remediation, and fresh re-review executable runtime-owned phases after implementation and split fan-in. Preserve current owner gates, TASK-87 machine-bound remediation contracts, serial execution, finding and task budgets, meaning-change invalidation, no-progress and regression stops, and exact private-bundle cleanup. Reviewers and remediation workers remain fresh direct children with bounded typed handoffs; their findings and outputs are evidence, not transition authority. Backlog remains authoritative for corrective task scope and status, Git for changes, and chat for owner decisions. Reuse existing remediation policy and bundle helpers rather than duplicating them. No autonomous scope expansion, parallel remediation, prompt fallback, unbounded retries, automatic owner decisions, or production cutover is in scope.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The controller launches one fresh independent reviewer after implementation fan-in, binds the request and result to exact run, generation, task, review pass, repository observation, and implementation evidence, and rejects stale or self-review evidence.
- [x] #2 Must-fix findings route through the existing versioned remediation evaluator and receipt-bound bundle contract with exact budgets, owner gates, allowed files and criteria, and intent-before-write evidence.
- [x] #3 Each successful remediation invalidates prior review evidence when implementation meaning changes and requires a fresh independent re-review before progression; serial worker and write-effect guarantees remain intact.
- [x] #4 No-progress, repeated equivalent failure, regression, stale or changed relevant state, exhausted budgets, owner uncertainty, unknown writes, malformed findings, and partial bundle outcomes produce explicit fail-closed pauses or terminal dispositions.
- [x] #5 Remediation and review cleanup uses exact acknowledged receipts and does not archive tasks, infer owner approval, rewrite Backlog or Git authority, or reconstruct results from chat.
- [x] #6 Focused and integration tests cover clean review, findings, bounded repair, fresh re-review, invalidation, reviewer failure, stale evidence, budget exhaustion, no-progress, regression, owner pause, crash boundaries, and cleanup; required project checks pass.
- [x] #7 Finalization records a one-line documentation-drift assessment and defers map-repo until TASK-88 completion.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Reconcile the three completed serial subtasks against parent acceptance criteria and authority/no-cutover constraints. 2. Verify the committed integrated state with project checks, typecheck, full tests, build evidence, and repository cleanliness. 3. Record aggregate validation and no-durable-drift evidence, check supported acceptance criteria, write the parent final summary, and mark it Done.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: needs-split. The current production-v2 controller contains only a skeletal review/remediation path: reviewer results are bound to generic worker identity but not an exact review generation/pass/repository/implementation record; must-fix routing prepares a receipt without carrying the canonical remediation evaluator input/result through protocol state; remediation uses a hard-coded aggregate attempt count and does not preserve TASK-87 finding budgets, owner gates, meaning-change invalidation, fresh independent re-review identity, regression/no-progress evidence, or complete exact-receipt cleanup semantics. Closing the task spans the durable run protocol/replay contract, fresh reviewer/remediator host handoffs, remediation evaluator and private bundle custody, controller adapters, and crash/integration coverage across multiple safety-critical files. Implementing it as one focused context risks mixing evidence schema, effect execution, and cleanup/recovery authority. No implementation files were edited; TASK-88.9 is Done, the worktree is clean, and decision-1/doc-3/doc-4 plus current controller, protocol, remediation, bundle, and tests were inspected. Proposed serial split: (1) durable independent-review generation/pass/evidence custody and stale/self-review rejection; (2) runtime-owned TASK-87 remediation evaluator/bundle/worker lifecycle with budgets, owner gates, intent-before-write, and exact cleanup; (3) meaning-change invalidation, fresh re-review, fail-closed recovery/crash boundaries, and end-to-end controller integration tests. Coverage classification: add/update, because each new protocol transition, receipt lifecycle, reviewer/remediator binding, budget stop, and crash boundary requires focused and integration regression tests.

Owner approved the needs-split proposal. Created three serial subtasks: TASK-88.10.1 durable independent-review generation/pass/evidence custody and stale/self-review rejection; TASK-88.10.2 runtime-owned TASK-87 remediation evaluator, private receipt, fresh worker, budget/owner-gate, intent-before-write, and exact-cleanup lifecycle (depends on TASK-88.10.1); and TASK-88.10.3 meaning-change invalidation, fresh independent re-review, fail-closed recovery/crash behavior, cleanup ordering, and end-to-end integration coverage (depends on TASK-88.10.2). The parent remains the bounded integration objective and is not implemented directly; each child must be executed and finalized separately before parent acceptance can be reconciled.

Parent reconciliation preflight: all three serial subtasks are Done and collectively map to AC #1-#7. Current committed-state verification passed pnpm check, pnpm typecheck, pnpm build, all 167 review/remediation-focused tests within the full run, and the isolated agent-browser SIGTERM cleanup test. Two full-suite attempts reached 677/678 but failed only the known unrelated timing-sensitive test 'cleans owned resources before preserving a host SIGTERM in a child process'; its immediate isolated retry passed 1/1. TASK-88.10.3 previously recorded a clean full-suite pass of 678/678 on the same implementation before commit. Parent finalization is paused for owner disposition on whether that evidence is sufficient or the unrelated flake must be repaired separately.

Final parent reconciliation: TASK-88.10.1, TASK-88.10.2, and TASK-88.10.3 are Done and provide the exact review custody, evaluator/receipt remediation lifecycle, meaning-change invalidation, fresh re-review, fail-closed disposition, cleanup, restart, and integration evidence required by AC #1-#6. The unrelated full-suite timing blocker was corrected and finalized separately as TASK-89 without changing production behavior. Final verification now passes: focused signal test 20 consecutive runs, pnpm check, pnpm typecheck, pnpm build, full pnpm test 678/678, and git diff --check. Independent reviews recorded by TASK-88.10.1 and TASK-88.10.2 passed after bounded remediation with no unresolved findings. Documentation drift: no-durable-drift; decision-1, doc-3, and doc-4 already capture the durable authority, serial remediation, owner-gate, fresh-review, cleanup, recovery, and no-cutover contracts. Defer map-repo until parent TASK-88 completes.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Integrated runtime-owned independent review and bounded remediation into the production Forbin controller through three completed serial subtasks. Review requests/results now carry exact run, generation, task, pass, repository, implementation, and fresh-identity custody; must-fix findings use the existing TASK-87 evaluator and intent-bound receipt-only private bundle lifecycle with exact budgets, owner gates, allowed scope, serial workers, and acknowledged cleanup; meaning-changing remediation invalidates prior review authority and requires fresh repository evidence and independent re-review. Stale, malformed, uncertain, no-progress, regression, budget, unknown-write, crash, and partial-cleanup paths fail closed without changing Backlog, Git, chat, or no-cutover authority. Verified with focused protocol/controller/remediation coverage, independent reviews with no unresolved findings, pnpm check, pnpm typecheck, pnpm build, full suite 678/678 after TASK-89 stabilized an unrelated test race, and git diff --check. No durable documentation drift; map-repo deferred until TASK-88.
<!-- SECTION:FINAL_SUMMARY:END -->
