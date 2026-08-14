---
id: TASK-102
title: Prove loop viability with kill-and-resume and charter eval
status: To Do
assignee: []
created_date: '2026-08-14 18:41'
updated_date: '2026-08-14 20:10'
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
- [ ] #1 A resumed session after mid-slice kill redoes the interrupted slice from the last checkpoint without repeating recorded dead ends
- [ ] #2 A resumed session after a finalized-but-not-reconciled kill completes reconciliation before advancing
- [ ] #3 Review-cycle and iteration budgets are shown to end continuation deterministically
- [ ] #4 At least one needs-split or ask-gate park path is exercised and reported correctly
- [ ] #5 Eval evidence is recorded and decision-2 status is updated to reflect the outcome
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
