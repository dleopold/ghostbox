---
id: TASK-110
title: Prove Harpua autonomous charter execution end to end
status: To Do
assignee: []
created_date: '2026-08-16 03:14'
updated_date: '2026-08-16 03:26'
labels:
  - workflow
  - agents
  - loop
  - evaluation
dependencies:
  - TASK-112
references:
  - TASK-102
  - decision-2
  - test/loop-continuation.test.ts
  - test/loop-cli.test.ts
priority: high
type: task
ordinal: 168000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Evaluate the transferred Harpua workflow under realistic autonomous execution before treating the cutover as complete. Prove that Harpua remains an orchestrator while fresh focused workers perform substantive implementation, that deterministic loop state survives interruption, and that review, remediation, hidden committing, reconciliation, parking, and completion preserve their authority boundaries. Use disposable or fixture repositories and never migrate an active real charter during the evaluation.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 An evaluation charter demonstrates at least one substantive implementation slice performed by a fresh gb-builder or gb-tester child, with Harpua limited to orchestration-owned actions and objective fan-in verification.
- [ ] #2 Kill-and-resume during an implementation boundary restores the exact active task, latest structured checkpoint, budgets, branch, and next worker-dispatch action without relying on session prose.
- [ ] #3 A reviewer finding triggers bounded worker remediation and independent re-review; Harpua does not implement the remediation itself.
- [ ] #4 A passing review routes the task commit through gb-committer, never direct Harpua Git mutation, and the committed file set matches the reviewed and verified diff.
- [ ] #5 Commit failure leaves the task recoverable without recording a false finalize, reconciliation, or advance transition.
- [ ] #6 Normal and auto permission modes preserve explicit denies, child-session scoping, user-only resume, no-push behavior, and visible park conditions.
- [ ] #7 A competing Forbin or unrelated session cannot advance the active charter or inherit Harpua charter permissions.
- [ ] #8 The evaluation covers successful completion plus at least interruption, malformed worker report, worker verification failure, review remediation, and commit failure paths.
- [ ] #9 Any discovered contract defect is fixed and re-evaluated within this task only when bounded; architecture-invalidating findings park the task for owner review.
- [ ] #10 Final evidence reports worker provenance, transitions, commands and exit statuses, commit provenance, remaining limitations, and one documentation-drift line; milestone verification includes pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check.
- [ ] #11 The evaluation resumes both a parked charter and an active interrupted-driver charter through /loop-resume inside OpenCode, without any external terminal command, and proves continuation returns to the invoking root session.
- [ ] #12 The Standard Charter evaluation uses 20 implementation iterations and 6 review cycles per task and proves each new task starts with independent zero-valued counters.
- [ ] #13 After deliberate budget exhaustion, a plain current-user continue instruction in Harpua grants exactly one applicable budget unit, resumes without a terminal command or counter reset, and does not authorize a decision-bearing park.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Draft Plan (advisory — verify TASK-109 implementation and available OpenCode harnesses at activation).

Verified findings:
- TASK-102 is the prior viability precedent for kill-and-resume and charter evaluation; this task should extend that evidence to the new role boundary rather than repeat only unit tests.
- The durable seams are .gb/loop/state.json, code-generated continuation and compaction prompts, root-session binding, bounded injection counts, mandatory review checkpoints, and user-only resume.
- Worker provenance is not currently recorded in the loop ledger, so the evaluation must use observable OpenCode child-session/tool evidence or add the minimum deterministic evidence required by TASK-108; do not infer provenance from checkpoint prose.
- Backlog automatic commits are expected and are distinct from the reviewed implementation commit produced by gb-committer.

Evaluation shape:
- Establish a disposable representative task with a clearly substantive owned implementation slice and named verification.
- Capture baseline Harpua, builder/tester, reviewer, and committer session/tool evidence.
- Interrupt at a checkpoint boundary and verify state-driven resume into a fresh root session.
- Exercise malformed report and verification-failure stops, one review-remediation cycle, commit failure, successful commit, reconciliation, and completion.
- Verify Forbin and unrelated-session isolation in both normal and auto permission modes.
- Run focused tests after each bounded remediation and the full project checks at completion.

Ruled out:
- Treating prompt assertions alone as end-to-end proof, because the reported defect was observed behavior despite existing guidance.
- Using a real active project charter as the destructive evaluation target.
- Declaring success from model-authored checkpoint claims without diff, exit-code, child-session, and commit evidence.

Additional evaluation seam:
- TASK-112 adds session-native parked resume and active-driver handoff after the Harpua transfer. Replace any terminal-driven recovery step in this evaluation with /loop-resume, capture the invoking root and hidden resumer provenance, and prove the former driver and unrelated sessions cannot receive or advance the resumed continuation.

Approved budget evaluation:
- Run the representative Standard Charter with 20 implementation iterations and 6 review cycles per task and assert that advancement activates each new task at iteration 0 and review cycle 0.
- Deliberately exhaust one bounded fixture budget, issue a plain current-user continue instruction to Harpua, and verify a one-unit allowance increase, preserved consumed counters/history, hidden recovery provenance, and resumed continuation in the same root session. Also prove the same phrase cannot bypass a non-budget decision-bearing park.
<!-- SECTION:PLAN:END -->
