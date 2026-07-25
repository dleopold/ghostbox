---
id: TASK-75
title: Add bounded recovery dispositions to Forbin loop mode
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-24 23:24'
updated_date: '2026-07-25 15:01'
labels:
  - forbin
  - loop
  - recovery
  - remediation
  - split
dependencies:
  - TASK-72
references:
  - TASK-72
  - TASK-74
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - src/commands/forbin-manifest.ts
  - src/commands/forbin-resume.ts
  - test/init.test.ts
  - test/forbin-manifest.test.ts
priority: high
type: enhancement
ordinal: 89000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Audit every non-done transition in primary Forbin loop mode and distinguish automatic recomputation, visible pause and resume, named-owner deferral, and terminal failure. Operate only after TASK-72 has recognized and normalized an authorized `/loop`, explicit loop-mode instruction, ordered task chain, or correction-plus-resume request. Let the in-session controller recover from mechanically correctable control-plane defects without weakening safety, ownership, verification, approval, or write boundaries. Trigger interpretation and ordered-chain validation remain pre-queue responsibilities and are never retried or reinterpreted here. This task does not introduce unbounded retries, infer product decisions, broaden worker scope, reorder explicit roots, or make partial Backlog writes silently retryable.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Every non-done controller and worker transition in primary Forbin loop mode is assigned one documented disposition: bounded automatic recovery, visible pause and resume, named-owner deferral, or terminal stop; progress and final reports expose the disposition, cause, attempts, and downstream implications.
- [x] #2 Automatic recovery is limited to side-effect-free or exactly bounded mechanically deterministic operations, is keyed to material input generation, and cannot repeat on unchanged inputs or conceal oscillation and no-progress defects.
- [x] #3 A split execution-order defect is mechanically corrected only when the dependency graph and an established canonical tie-break determine one scope-preserving acyclic order; ambiguous ownership, multiple semantically meaningful orders, cycles, changed state, or scope expansion remain terminal.
- [x] #4 A mixed review-finding batch may automatically repair an independently owned eligible subset only when scope, changed paths, criteria, and focused verification are disjoint from every owner-required or ineligible finding; unresolved findings remain paused and prevent finalization, while uncertain coupling retains whole-batch blocking.
- [x] #5 A transient invocation or malformed-output failure from a pure read-only deterministic helper permits at most one retry with byte-identical input and no intervening state change; repeated, changed, or semantically invalid results fail visibly.
- [x] #6 Stale approval evidence pauses for a renewed exact approval when state remains safe and the proposal can be regenerated; it does not immediately propagate downstream skips. Declined approval, changed scope, unsafe evidence, or missing owner authority remains blocking.
- [x] #7 Trigger recognition, ordered-chain grammar and validation, entry authorization, and root-order normalization are TASK-72 pre-queue boundaries rather than recoverable transitions; loop mode never retries natural-language interpretation, repairs a malformed chain, reorders explicit roots, or converts ambiguity into execution authority.
- [x] #8 Hard stops remain unchanged for concrete worktree overlap, destructive or unsafe operations, failed required verification, unsatisfied dependencies, unresolved owner decisions, ambiguous scope, required incompatible UI tooling, partial or mismatched Backlog writes, exhausted bounded budgets, and unavailable required ownership.
- [x] #9 Transition-matrix tests cover each disposition, attempt budget, unchanged-input loop defense, downstream skip behavior, deterministic ordering recovery, ambiguous ordering, independent and coupled mixed findings, evaluator retry, approval renewal, retained hard stops, and identical disposition behavior for normalized `/loop`, explicit loop-mode, ordered-chain, and correction-plus-resume entries without duplicating TASK-72 parsing tests.
- [x] #10 Source templates, the loop-mode skill and generated artifacts, README, compact managed guidance, and durable workflow and risk documentation use primary Forbin loop-mode terminology consistently; pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Final summary lists audited transitions by disposition, automatic recovery attempts taken, retained hard blockers, verification evidence, and a one-line documentation-drift assessment; recommend `/map-repo` after the completed milestone.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Preflight: ready (one coherent loop-recovery policy subsystem across policy module, two pure evaluators, generated templates, compact guidance, README, and tests). 2. forbin-policy.ts: add FORBIN_RECOVERY_POLICY (four dispositions, helper retry budget keyed to input generation, canonical children-declaration-order tie-break) and FORBIN_RECOVERY_TRANSITIONS machine-readable transition matrix plus guidance functions. 3. forbin-manifest.ts: canonical topological order with declaration tie-break; execution-order.dependency becomes revision-eligible only when the canonical rule determines one scope-preserving acyclic order (permutation + acyclic + no unconstrained inversions); result gains orderCorrection. 4. forbin-remediation.ts: findings gain required paths; mixed batches may subset-repair an independently owned eligible subset only when paths/criteria/verification are disjoint from blocked findings; result gains subsetRepair; regression/budget/coupling stay whole-batch terminal. 5. forbin.ts templates: loop-skill bounded-recovery section (matrix, dispositions, helper retry, stale-approval pause, pre-queue boundaries, retained hard stops, report fields), task-runner disposition reporting, split-reviser validator-computed order correction, remediation skill paths/subset contract. 6. agents.ts compact guidance + README sync. 7. Tests: new test/forbin-recovery.test.ts transition-matrix suite; extend forbin-manifest/forbin-remediation tests; init.test.ts template assertions. 8. Regenerate .opencode artifacts + AGENTS.md managed block via init. 9. Verify: focused vitest, pnpm check, typecheck, test, build, git diff --check; return review-ready with durable drift proposal for doc-3/doc-4.

10. Review remediation: reject computed canonical corrections that invert dependency-unconstrained declaration pairs; canonicalize/reject remediation paths and block lexical ancestor overlap; bind recovery tests to the exact transition key/disposition/budget/downstream matrix; exempt done from non-done recovery-disposition reporting; regenerate artifacts and rerun focused/full verification before fresh review.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Resumed after the prior loop worker reached its step budget. Preflight remains ready; owned partial paths are the four recorded source files plus temporary test/scratch-size.test.ts, with no concrete unrelated overlap observed. Continuing from the existing plan of record; direct UI check remains not requested.

Completed recovery-policy implementation and source/generated sync. Added transition matrix, canonical order correction, disjoint mixed-finding subset repair, compact/full workflow guidance, README updates, and focused regression suites; removed the temporary size probe. Verification: focused 285 tests passed; pnpm check passed; pnpm typecheck passed after a bounded Oracle-guided test-fixture typing repair; pnpm test passed 412/412; pnpm build passed; git diff --check passed. Coverage disposition: add/update because validator/evaluator outputs and workflow contracts changed. Direct UI check not requested.

Independent review initially requested four bounded corrections: prevent computed unconstrained-order inversions, canonicalize and overlap-check remediation paths, make transition-matrix tests exhaustive, and exempt done from recovery-disposition reporting. Implemented all four, regenerated managed artifacts, and reran verification: focused 291 tests passed; pnpm check passed; pnpm typecheck passed; pnpm test passed 418/418; pnpm build passed; git diff --check passed. Fresh independent re-review verdict: pass with zero must-fix findings. Durable documentation: one bounded Scribe handoff updated doc-3/doc-4; post-remediation review confirmed both remain accurate. Unrelated .opencode/opencode.json model-selection change was preserved and is not TASK-75-owned.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added a machine-readable primary-Forbin recovery matrix covering automatic recovery, visible pause/resume, named-owner deferral, and terminal stop, with cause, attempt, and downstream reporting for every non-done transition. Automatic recovery is bounded to shared two-attempt split revision for same-child dedup or validator-computed canonical ordering, one recomputation per materialized generation, one byte-identical retry for pure read-only helpers, one stale-document reclassification, and bounded disjoint-subset remediation; no automatic recovery attempts were consumed during this task execution. Canonical split correction now rejects cycles, incomplete orders, unconstrained inversions, changed state, and scope/ownership ambiguity. Mixed remediation requires canonical repository-relative paths and disjoint paths including ancestor overlap, mappings, and verification; blocked findings remain paused. Retained hard blockers include concrete overlap, unsafe/destructive work, failed verification, unsatisfied dependencies, unresolved owner decisions, ambiguous/expanded scope, incompatible required UI tooling, partial/mismatched Backlog writes, exhausted budgets, and unavailable ownership; TASK-72 entry recognition and root normalization remain non-recoverable. Source templates, generated artifacts, README, compact AGENTS guidance, doc-3, and doc-4 are synchronized. Verification: focused suite 291 tests; pnpm check; pnpm typecheck; pnpm test 418/418; pnpm build; git diff --check; fresh independent review passed with zero must-fix findings after one bounded remediation round. Documentation-drift assessment: no durable drift remains after the bounded doc-3/doc-4 Scribe handoff and reread. Direct UI check was not requested. Recommend /map-repo after the completed milestone.
<!-- SECTION:FINAL_SUMMARY:END -->
