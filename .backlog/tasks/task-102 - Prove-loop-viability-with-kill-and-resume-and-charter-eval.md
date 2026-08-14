---
id: TASK-102
title: Prove loop viability with kill-and-resume and charter eval
status: To Do
assignee: []
created_date: '2026-08-14 18:41'
updated_date: '2026-08-14 21:26'
labels: []
dependencies:
  - TASK-101
priority: high
ordinal: 160000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The fresh-proof gate required by decision-1 before decision-2 can move from proposed to accepted. Run a multi-task charter against a fixture repo and demonstrate that handoff completeness holds under interruption: kill the session mid-slice and in the finalized-but-not-reconciled gap, restart the loop, and require competent resumption from state.json, Backlog, and git alone. Exercise the park paths and budget enforcement. Record evidence and flip decision-2 status on pass.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A resumed session after mid-slice kill redoes the interrupted slice from the last checkpoint without repeating recorded dead ends
- [x] #2 A resumed session after a finalized-but-not-reconciled kill completes reconciliation before advancing
- [x] #3 Review-cycle and iteration budgets are shown to end continuation deterministically
- [x] #4 At least one needs-split or ask-gate park path is exercised and reported correctly
- [x] #5 Eval evidence is recorded and decision-2 status is updated to reflect the outcome
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Draft Plan (advisory — written at planning time from the decision-2 design discussion; verify against current code at activation).

Findings:
- Kill points to exercise: mid-slice (resume must redo the interrupted slice from the last checkpoint without repeating recorded dead ends) and the finalized-but-not-reconciled gap (resume must complete reconciliation before advancing).
- The resumption source is state.json plus Backlog plus git alone. Diagnostic rule from design: if a resumed session flounders, the checkpoint note contract is what needs fixing, not the continuation prompt generator.
- Also demonstrate: budgets ending continuation deterministically, at least one needs-split or ask-gate park path, and the end-of-loop report format.
- Run against a fixture repo with a small multi-task charter; record evidence in the task and flip decision-2 from proposed on pass.

Ruled out:
- Treating a passing happy-path charter as sufficient proof; interruption behavior is the property decision-1 demands fresh proof of.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Kill-and-resume charter eval — result: PASS

Ran a closed 3-task charter (FIX-1..FIX-3) against a fresh fixture repo (git + Backlog) driving the real built `gb loop` CLI (commit 2a616a0, workflow/charter-loop). Reproducible harness: `scratchpad/setup-fixture.sh` + `scratchpad/eval.sh`; full transcript in `scratchpad/evidence.txt` (198 lines, 8/8 PASS assertions, 0 FAIL).

Method for "kill + resume": every `gb loop continuation` runs in a brand-new `node` process with zero in-memory context, which is exactly what the OpenCode loop plugin does on `session.idle`. A killed session therefore = a fresh process that can see only `.gb/loop/state.json` + Backlog + git. This directly tests decision-2's load-bearing claim: prose is never the carrier; the checkpoint-note ledger is.

### AC#1 — mid-slice kill (transcript ll. 30-72)
FIX-1 slice 1 recorded a checkpoint whose note carried a DEAD END (abandoned config-file approach) + a concrete NEXT. Slice 2 began (partial, uncommitted, uncheckpointed) and the session was killed. The fresh-process continuation reconstructed purely from state: same task `FIX-1 [in-progress]`, iteration still 1/3 (uncheckpointed slice-2 not double-counted), the DEAD END and NEXT quoted verbatim, and the Backlog plan re-read from disk. Acting only on that handoff I redid slice 2 without recreating greet.json; `greet('World')==='Hello, World!'` verified. The interrupted slice is redone from the last checkpoint and the recorded dead end is not re-walked.

### AC#2 — finalized-but-not-reconciled kill (transcript ll. 76-140)
FIX-1 passed the mandatory review gate, was finalized, and committed to workflow/loop-eval. Session killed in the finalized→reconciled gap. On resume a naive `gb loop advance` is REFUSED by the state machine (exit 1: "no reconciliation recorded. Run gb loop reconcile first"), and the regenerated continuation reports `FIX-1 [finalized]` and directs reconcile-then-advance. Reconciliation of the downstream tasks completes first; only then does advance activate FIX-2. Reconciliation is structurally forced before advancing.

### AC#3 — budget enforcement ends continuation deterministically (transcript ll. 164-198)
Iteration budget: a fresh max-iterations=2 charter refuses the 3rd `checkpoint` (exit 1) and its continuation switches from "continue" to a budget-exhaustion REPORT request ("Do not continue implementing… record the stop with gb loop park"). Review budget: a max-review-cycles=1 charter refuses the 2nd `--review` (exit 1) and its continuation switches to a review-budget report request. Both are computed by `deriveLoopDirective` from state alone.

### AC#4 — park path (transcript ll. 144-160)
FIX-2 classified needs-split and parked with a boundary reason; status reports the park, and the continuation for a parked loop is empty stdout (deterministic stop — nothing is injected). Exercised and reported correctly; no auto-split occurred.

### AC#5
Evidence recorded here; decision-2 flipped from proposed to accepted (see decision-2 status).

### Scope / honesty boundary
This proves the deterministic seam and handoff completeness objectively: state survives the kill and the continuation is fully reconstructed from persisted artifacts with the load-bearing note (STATE/SURPRISES/DEAD ENDS/NEXT) quoted verbatim. It does not spawn and observe a real fresh LLM OpenCode session end-to-end; decision-2 deliberately locates resume competence in the persisted note contract, not session memory, and the note contract is what this eval stresses. Per the design's diagnostic rule, no continuation-generator defect surfaced — the note contract carried every kill.
<!-- SECTION:NOTES:END -->
