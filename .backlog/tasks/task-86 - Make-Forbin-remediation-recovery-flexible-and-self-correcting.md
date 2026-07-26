---
id: TASK-86
title: Make Forbin remediation recovery flexible and self-correcting
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 02:56'
updated_date: '2026-07-26 03:45'
labels:
  - forbin
  - loop
  - recovery
  - reliability
dependencies: []
references:
  - TASK-66.1
  - TASK-82
  - TASK-84
  - src/commands/forbin-remediation.ts
  - src/features/forbin-policy.ts
  - src/features/forbin.ts
  - test/forbin-remediation.test.ts
  - test/forbin-recovery.test.ts
priority: high
type: bug
ordinal: 109000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The Forbin loop remains too brittle for autonomous work. During TASK-79, a remediation worker made no writes but an incomplete controller handoff stopped the queue because recovery depended on one exact terminal status; after successful remediation and independent review, a deterministic mistake in controller-assembled remediation history produced a semantic evaluator rejection that could not be corrected despite unchanged state and no consumed authorization. Make remediation continuation flexible, evidence-driven, and self-correcting for mechanically safe pre-authorization defects without weakening fail-closed behavior for semantic ambiguity, owner decisions, unsafe scope, stale evidence, changed repository or task state, partial writes, consumed authorization, repeated failures, or exhausted budgets. Preserve root Forbin as the sole controller and keep serial queue, UI-check, split, review, documentation, and git boundaries intact.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Deterministic remediation-envelope or history inconsistencies detected before writes or authorization consumption receive a machine-readable controller-fixable classification distinct from policy ineligibility, owner-required decisions, unsafe scope, and terminal state drift.
- [x] #2 The controller may perform at most one visible mechanically determined correction and reevaluation when canonical review/remediation records remain available and fresh task, dependency, repository, approval, and generation rereads are unchanged.
- [x] #3 Repeated equivalent failures, changed or stale evidence, missing canonical records, semantic reinterpretation, owner or safety uncertainty, partial writes, consumed authorization, and exhausted recovery remain hard stops with downstream implications reported.
- [x] #4 Remediation history is constructed or canonicalized from an unambiguous transition model so resolved findings from earlier passes cannot be confused with findings resolved from the immediately prior review.
- [x] #5 Safe no-write handoff assembly recovery is based on validated evidence and canonical record identity rather than depending only on a worker choosing one exact status phrase; generic blockers without qualifying evidence remain terminal.
- [x] #6 The loop can autonomously continue from the two TASK-79 regressions: an incomplete no-write remediation handoff and a passed-review history envelope containing cumulative older resolved findings.
- [x] #7 Source policy, CLI helpers, controller and worker templates, generated managed artifacts, and runtime routing consistently implement the bounded self-correction lifecycle while preserving one-active-worker serial execution.
- [x] #8 Focused regression tests cover successful one-attempt correction plus changed-state, missing-record, semantic-ambiguity, owner-required, unsafe, write-crossed, repeated-failure, and budget-exhaustion refusals.
- [x] #9 README and durable workflow/risk context document flexible self-correction boundaries, remaining hard stops, and why autonomous loop liveness does not override safety.
- [x] #10 Focused tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass; finalization includes a one-line documentation-drift note and milestone-level /map-repo guidance.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Map the current remediation evaluator, handoff-assembly recovery, controller templates, generated artifacts, tests, and durable contracts against the two TASK-79 failure traces. 2. Define one versioned evidence-driven self-correction contract that canonicalizes transition-local history, classifies deterministic pre-authorization defects as controller-fixable, permits one unchanged-state correction, and preserves every semantic, owner, safety, write, staleness, repetition, and budget hard stop. 3. Implement the pure CLI/policy support and synchronize root controller, worker/remediation templates, generated managed artifacts, and runtime routing without weakening serial, UI-check, split, review, documentation, or git boundaries. 4. Add regressions for both TASK-79 failures and all required refusal cases, then update README and durable workflow/risk context with established behavior. 5. Run focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check; complete required review/documentation finalization gates.

6. Use evaluate-remediation v2 with prior-review key snapshots to derive completed passes, immediately prior keys, transition-local resolutions, progress, novelty streak, and per-finding pass counts; retain v1 compatibility and classify the exact cumulative-resolution defect as one controller-fixable retry with explicit unchanged/no-write evidence. 7. Replace boolean/status-only handoff recovery with typed transport-omission evidence, canonical record digests, baseline/current state digests, and explicit write-boundary/authorization state so a qualified generic blocked result can normalize safely while prose-only blocked remains terminal.

8. Review remediation: require optional canonical prior-review key-set provenance before classifying any legacy v1 cumulative-resolution correction; prove each removed key appears only in an older retained review and the final provenance snapshot exactly matches immediatelyPriorFindingKeys. 9. Validate the full v2 chronology across every prior/current snapshot, rejecting any key reappearance after absence and any review after an empty passed snapshot; add v2 no-progress and exact per-finding/task budget-boundary tests before regenerating artifacts and rerunning review.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented the core self-correction contract. evaluate-remediation now supports event-derived v2 prior-review snapshots, returns normalized transition-local history and a stable digest, retains v1 compatibility, and classifies the exact cumulative-resolution mistake as one controller-fixable correction requiring canonical review evidence, unchanged state, no write boundary, and unconsumed authorization. Handoff recovery now uses typed transport-omission evidence, canonical record digests, baseline/current task/dependency/repository/approval/generation digests, and explicit write-boundary/authorization state; a qualifying generic blocked result can normalize safely while prose-only blocked remains terminal. Coverage classification: add/update for a new public evaluator contract and recovery lifecycle. Focused remediation/recovery verification passes: 80/80; pnpm typecheck passes.

Completed source/template/generated synchronization and full regression coverage. Event-derived evaluate-remediation v2 is CLI-routed through the existing command and returns normalizedHistory plus historyDigest; legacy v1 remains supported with one exact controller-fixable cumulative-resolution correction and attempt-1 unchanged/no-write recovery evidence. Handoff assembly now uses typed omission codes, canonical record SHA-256 identities, baseline/current state digests, explicit write-boundary and authorization state, and can normalize a qualifying generic blocked result without relying on wording. Updated recovery matrix, Forbin/runner/loop/remediation templates, generated artifacts, README, and TASK-79 regression/refusal tests. Verification passed: focused 283/283, pnpm check, pnpm typecheck, full pnpm test 495/495, pnpm build, and git diff --check.

Independent review requested changes: task86-v1-correction-lacks-canonical-provenance and task86-v2-history-sequence-not-validated. Both are bounded owned correctness/safety findings with no owner-decision domain. Durable doc-3/doc-4 proposal remains pending and must bind the remediated generation.

Review remediation addressed task86-v1-correction-lacks-canonical-provenance and task86-v2-history-sequence-not-validated. Legacy v1 controller correction now requires retained prior-review provenance: every dropped key must occur in an older canonical snapshot and the final snapshot must match immediatelyPriorFindingKeys; arbitrary, stale, or missing provenance stays terminal. V2 now validates the complete chronology, rejects key reappearance after absence and reviews after an empty passed snapshot, and derives budgets only from valid sequences. Added preferred-v2 no-progress and exact 3/4 per-finding and 11/12 task-budget boundaries plus provenance/refusal regressions; synchronized templates, generated artifacts, README, and init assertions. Focused remediation/recovery/init verification passes 284/284 with pnpm check and pnpm typecheck.

Fresh independent implementation re-review passed with both prior findings resolved and no new findings. Final-phase documentation classification remained durable-doc-drift for doc-3 and doc-4 only. The single Scribe handoff failed closed with no writes because its generation evidence listed TASK-86-owned paths but omitted explicit classification of existing unrelated TASK-79 worktree paths (src/program.ts, src/commands/global-profile.ts, test/global-profile.test.ts); doc-3/doc-4 rereads confirm unchanged baselines. TASK-86 remains In Progress and unfinalized. Safe resume requires a fresh explicit request and a new current-generation proposal that names those paths as unrelated preserved state without adding them to documentation scope.

Finalization validation: independent implementation re-review passed with no findings after both remediation keys were resolved. Full verification remains pnpm check, pnpm typecheck, focused remediation/recovery/init 284/284, pnpm test 496/496, pnpm build, and git diff --check. Fresh bounded Scribe handoff updated and reread doc-3 and doc-4 only; unrelated TASK-79 paths were explicitly preserved and no source/test/acceptance meaning changed, so passed review remains valid. Documentation drift: no remaining durable drift. Recommend milestone-level /map-repo after the TASK-79 global-profile sequence completes.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Made Forbin remediation continuation flexible and self-correcting without weakening safety. Added event-derived evaluate-remediation v2 chronology and budgets; provenance-gated one-attempt legacy correction; typed digest-bound no-write handoff recovery independent of status wording; synchronized policy, controller/worker templates, generated artifacts, README, doc-3, and doc-4; and covered both TASK-79 regressions plus hard-stop boundaries. Independent review passed after two bounded fixes. Verified with focused 284/284, full 496/496, pnpm check, pnpm typecheck, pnpm build, and git diff --check. Documentation drift: none remains; recommend milestone-level /map-repo after the TASK-79 sequence.
<!-- SECTION:FINAL_SUMMARY:END -->
