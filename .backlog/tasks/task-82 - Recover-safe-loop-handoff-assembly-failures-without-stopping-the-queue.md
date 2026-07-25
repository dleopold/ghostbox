---
id: TASK-82
title: Recover safe loop handoff assembly failures without stopping the queue
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-25 16:24'
updated_date: '2026-07-25 18:05'
labels:
  - forbin
  - loop
  - recovery
  - documentation
dependencies:
  - TASK-78
references:
  - TASK-78.4
  - TASK-74
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - src/features/scribe.ts
  - test/init.test.ts
priority: high
type: bug
ordinal: 100000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A Forbin loop can currently stop permanently when the root controller omits an otherwise available immutable proposal or remediation field from a worker handoff, even when the worker correctly performs no writes and no semantic, safety, or owner-decision blocker exists. This occurred while closing TASK-78.4: implementation review had passed, but documentation-proposal evidence was summarized or incompletely packaged, and the resulting no-write worker block was treated as terminal. Preserve fail-closed workers while restoring bounded liveness. The root Forbin controller remains solely responsible for canonical envelope custody, pre-dispatch validation, recovery classification, and queue transitions; workers still generate corrected proposals and Scribe alone performs bounded durable-documentation writes. This task must not weaken terminal handling for stale authorization, semantic ambiguity, unsafe scope, partial writes, owner decisions, or changed repository state.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Implementation review and final-phase documentation-proposal validation are separate lifecycle stages; documentation-only proposal correction preserves a passed implementation review unless source, generated artifacts, tests, acceptance meaning, or verification changes.
- [x] #2 The root loop controller retains and identifies the complete canonical remediation envelope, evaluator action, prior immutable documentation proposal, current generation evidence, and task/dependency snapshot needed by each handoff.
- [x] #3 A pre-dispatch validation gate rejects incomplete, mismatched, stale, or malformed remediation, review, documentation, and Scribe handoffs before a worker is launched or authorization is consumed.
- [x] #4 An incomplete controller-assembled handoff may receive at most one visible fresh-worker redispatch when no writes or state changes occurred, all missing canonical records remain available, and the correction is purely transport or envelope assembly rather than semantic reinterpretation.
- [x] #5 No automatic redispatch occurs after any partial write, changed task or repository state, semantic or ownership uncertainty, unsafe scope, stale approval, missing canonical source record, or repeated assembly failure; those cases retain their existing blocking or terminal disposition.
- [x] #6 Recovery reporting identifies the assembly defect, validates unchanged state, records the single retry and canonical record identities, and preserves one-active-worker, serial queue, split, remediation-budget, UI-check, and git restrictions.
- [x] #7 Regression tests reproduce the TASK-78.4 failure modes: omitted exact proposal during review, incomplete remediation envelope during proposal-only correction, fail-closed no-write worker response, bounded controller repair, successful documentation-gate continuation, and terminal behavior for non-recoverable variants.
- [x] #8 Source templates, generated Forbin/task-runner/remediation/loop artifacts, README, and durable workflow/risk context document the distinction between recoverable no-write assembly failures and genuine semantic blockers.
- [x] #9 Focused tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Map the loop-controller, worker, remediation, and documentation handoff contracts against TASK-82 recovery criteria. 2. Add fail-closed pre-dispatch and one-retry transport-assembly guidance while preserving semantic and state blockers. 3. Update focused template regressions and implementation-owned generated/README/durable workflow-risk context. 4. Run focused tests, full required checks, build, and diff validation; collect review evidence without finalizing.

5. Remediate the evaluator-authorized recovery-disposition, scenario-coverage, and primary-Forbin synchronization findings; re-run focused and full verification for re-review.

6. Remediation pass 2: add the omitted cause-specific automatic recovery transition and table-driven full lifecycle regression scenarios, then rerun focused and full verification for independent re-review.

7. Direct corrective pass: define a distinct handoff-assembly-no-write normalized result, add an executable lifecycle evaluator with recoverable omission and terminal-disqualifier fixtures, synchronize generated artifacts, rerun focused/full verification, and obtain independent re-review before finalization.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented controller-only no-write handoff assembly recovery: canonical envelope custody, pre-dispatch validation, one visible unchanged-state retry, and retained terminal blockers. Regenerated managed Forbin artifacts; updated README and workflow/risk docs; focused template and recovery tests pass.

Remediation pass 1 addressed task82-recovery-disposition-conflict, task82-regression-scenarios-not-covered, and task82-primary-forbin-artifact-omitted. Added the exhaustive one-attempt no-write assembly transition, positive/terminal scenario coverage, and primary Forbin template/generated-artifact synchronization. Passed focused Vitest, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check; task remains In Progress for independent re-review.

Remediation pass 2 addressed task82-recovery-disposition-conflict and task82-regression-scenarios-not-covered. The source and generated loop guidance now exhaustively enumerate the cause-specific no-write assembly retry alongside every automatic-recovery transition; table-driven lifecycle coverage asserts successful one-attempt recovery plus terminal partial-write, repeated-assembly-failure, and missing-canonical-record variants. Passed focused Vitest (213/213), pnpm check, pnpm typecheck, pnpm test (425/425), pnpm build, and git diff --check. Documentation classification refreshed: source-generated-sync only; task remains In Progress for independent re-review.

Direct corrective pass resolved the normalized-result and causal-coverage residuals. Added distinct handoff-assembly-no-write routing exclusively to handoff.no-write-assembly-retry while retaining generic blocked terminal handling; added executable lifecycle evaluation for both omitted-proposal/remediation cases, exact unchanged/canonical prerequisites, one fresh retry, documentation completion/output reread, and terminal disqualifiers. Regenerated managed Forbin artifacts. Verification passed: focused tests 227/227, pnpm check, pnpm typecheck, pnpm test 439/439, pnpm build, and git diff --check. The first two init attempts with --force were rejected as argument parsing errors and made no changes; plain selected-target init succeeded. Documentation classification: source-generated-sync only; durable doc-3/doc-4 updates from the prior pass remain current, with no remaining durable drift.

Final independent review passed with no findings. All prior stable findings are resolved: distinct recovery disposition, primary Forbin artifact synchronization, and executable lifecycle coverage including consumed failed retries. Final validation remains focused 227/227, pnpm check, pnpm typecheck, full tests 439/439, pnpm build, and git diff --check. Documentation drift: no remaining durable drift; source/generated sync is complete. Recommend milestone-level /map-repo after the global-profile task sequence completes.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented bounded recovery for controller-only no-write handoff assembly failures. A distinct handoff-assembly-no-write result now permits one exact unchanged-state redispatch while generic blocked, writes, drift, stale approval, missing canonical records, uncertainty, unsafe scope, and repeated failures remain terminal. Added executable lifecycle regressions, synchronized source/generated Forbin artifacts, README, and durable workflow/risk context, and passed independent review. Verified with focused tests 227/227, full tests 439/439, pnpm check, pnpm typecheck, pnpm build, and git diff --check. Documentation drift: none remaining; recommend milestone-level /map-repo after the task sequence completes.
<!-- SECTION:FINAL_SUMMARY:END -->
