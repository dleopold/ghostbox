---
id: TASK-88.10.3
title: Enforce remediation invalidation and fresh re-review
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 03:42'
updated_date: '2026-07-27 06:10'
labels:
  - forbin
  - loop
  - controller
  - review
  - remediation
dependencies:
  - TASK-88.10.2
references:
  - src/commands/forbin-production-run-protocol.ts
  - src/commands/forbin-production-controller.ts
  - src/commands/forbin-run-store.ts
  - src/commands/opencode-production-worker-host.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88.10
priority: high
type: enhancement
ordinal: 129000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Complete the review/remediation controller saga by invalidating prior review evidence whenever successful remediation changes implementation meaning and requiring a fresh independent re-review before documentation or finalization. Integrate fail-closed dispositions, exact cleanup ordering, fresh reviewer identity, serial worker custody, and end-to-end crash/restart behavior across the production controller. Preserve Backlog task authority, Git repository authority, chat owner decisions, and the no-cutover boundary.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A successful remediation with changed implementation meaning invalidates all prior review authorization and cannot progress until a newly bound independent review pass succeeds
- [x] #2 Meaning-preserving and meaning-changing outcomes are distinguished by exact runtime evidence; ambiguous or stale evidence fails closed rather than preserving review
- [x] #3 Fresh re-review uses a new reviewer lifecycle and exact post-remediation repository and implementation evidence, with no reviewer or remediation worker transition authority
- [x] #4 No-progress, equivalent repeated failure, regression, stale relevant state, exhausted budgets, owner uncertainty, unknown writes, malformed results, and partial cleanup produce explicit bounded pause or terminal dispositions
- [x] #5 Cleanup acknowledgement precedes re-review or terminal progression and binds the exact remediation receipt and authoritative absence reread
- [x] #6 End-to-end controller tests cover clean review, findings, bounded repair, invalidation, fresh re-review, reviewer/remediator failure, budgets, no-progress, regression, owner pause, stale state, every effect boundary, restart, and cleanup
- [x] #7 Required project checks pass and finalization records one-line documentation drift while deferring map-repo until TASK-88
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Extend the production-v2 result and replay contracts with exact receipt-bound remediation meaning evidence plus durable review-authorization/invalidation custody, rejecting malformed, stale, ambiguous, or mismatched evidence before progression. 2. Route successful remediation through exact-receipt absence-verified cleanup before any post-remediation action; bind changed meaning to invalidation and require a fresh repository observation, reviewer lifecycle, and independent pass before documentation/finalization, while retaining explicit evidence for meaning-preserving outcomes. 3. Preserve evaluator-owned no-progress, regression, budgets, owner gates, and serial worker custody; make every failure, stale state, unknown-write, and cleanup boundary resolve to the existing bounded pause or terminal recovery machinery. 4. Add focused protocol, controller, and production-host tests for semantic evidence, invalidation, fresh identities, cleanup ordering, effect interruptions/resume, failures, owner pause, stale state, budgets, no-progress, regression, and successful fresh re-review. 5. Run focused suites, pnpm check, pnpm typecheck, full pnpm test, build if emitted CLI shape changes, and git diff --check; then finalize with one-line documentation drift and defer map-repo until TASK-88.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. TASK-88.10.2 is Done. Current uncommitted protocol/controller/bundle/test changes are the completed dependency baseline and overlap the assigned files; they are preserved rather than treated as new ownership. The runtime already provides fresh review requests, receipt-bound remediation, and acknowledgement-gated cleanup, but successful remediation has no typed meaning-change evidence or explicit durable review invalidation custody. Focused baseline protocol/controller/host tests pass 89/89. Coverage classification: add/update because the worker result contract, replay state/transitions, host evidence gate, cleanup ordering, restart boundaries, and end-to-end dispositions require regression coverage.

Implemented the focused invalidation/re-review slice. Production-v2 worker results now carry exact receipt-bound remediation meaning evidence (classification, reviewed baseline request/repository, implementation evidence, changed paths, and verification digest). Replay rejects absent, ambiguous, stale, mismatched, wrong-receipt, or contradictory evidence; durable state distinguishes meaning-preserving outcomes from meaning-changing outcomes, records every invalidated prior review request, clears remediation authorization, binds post-remediation repository evidence, and requires cleanup acknowledgement before the post-remediation observation. Changed meaning cannot preserve a same-repository baseline and always reaches a new review pass/identity bound to the remediation result and fresh worktree observation. Host validation requires the same result contract without granting worker transition authority. Coverage: add/update. Focused evaluator/bundle/protocol/controller/ledger/controls/host suites pass 167/167; pnpm check, pnpm typecheck, and git diff --check pass.

Final verification: focused remediation/evaluator/bundle/protocol/controller/ledger/controls/host coverage passes 167/167; pnpm check; pnpm typecheck; full pnpm test 678/678; git diff --check. The post-remediation restart regression resumes at generation 2 with a new reviewer identity and rejects pass-1 evidence; the controller integration proves receipt cleanup and acknowledgement precede the fresh pass. Existing evaluator/protocol regressions retain owner gates, budget exhaustion, no-progress, regression, stale-state, unknown-write, malformed-result, partial-cleanup, and effect-boundary terminal behavior. Documentation drift: no-durable-drift; decision-1, doc-3, and doc-4 already state authority separation, serial receipt-only remediation, acknowledgement-gated cleanup, fail-closed recovery, fresh review custody, and no-cutover. Defer map-repo until TASK-88.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added exact receipt-bound remediation meaning evidence and durable invalidation custody to production-v2 replay. Meaning-changing repair now invalidates every prior review request, clears remediation authority, requires absence-verified acknowledged cleanup, captures fresh post-repair repository evidence, and permits documentation only after a new independent review pass; preserving, stale, ambiguous, contradictory, malformed, failure, budget, no-progress, regression, restart, and cleanup cases remain explicit fail-closed evidence. Updated host validation and end-to-end protocol/controller regressions, including generation-2 restart and stale pass replay rejection. Verified with focused 167/167, pnpm check, pnpm typecheck, full suite 678/678, and git diff --check. No durable documentation drift; map-repo deferred until TASK-88.
<!-- SECTION:FINAL_SUMMARY:END -->
