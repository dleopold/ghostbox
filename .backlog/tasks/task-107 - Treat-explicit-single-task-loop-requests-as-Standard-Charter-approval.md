---
id: TASK-107
title: Treat explicit single-task loop requests as Standard Charter approval
status: To Do
assignee: []
created_date: '2026-08-15 20:40'
labels:
  - forbin
  - loop
  - ux
  - authorization
dependencies:
  - TASK-106
references:
  - decision-2
  - TASK-99
  - TASK-100
  - TASK-106
  - src/features/forbin.ts
  - test/init.test.ts
modified_files:
  - src/features/forbin.ts
  - test/init.test.ts
priority: high
type: enhancement
ordinal: 165000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Streamline charter-loop startup when the current user explicitly requests loop execution of exactly one named existing Backlog task. Treat that request as approval of a fixed Standard Charter rather than presenting the same charter and requiring a second confirmation. Preserve closed scope, bounded execution, mandatory review, workflow-branch commits, no push, and permission-ask parking. Keep the full approval flow for inferred, expanded, multi-task, or customized charters.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 An explicit current-user request to execute exactly one named existing Backlog task in loop mode authorizes a Standard Charter without a second approval question.
- [ ] #2 The Standard Charter has fixed, documented terms: the named task is the complete task set, budgets are 10 implementation iterations and 3 review cycles, Ghostbox establishes a generated workflow branch, one commit is allowed after task finalization, pushes are forbidden, mandatory review remains enabled, and a permission ask parks the loop.
- [ ] #3 Before execution, Forbin displays a concise non-blocking receipt containing the task id, budgets, branch, commit and push policy, and park behavior.
- [ ] #4 A request that omits the task id, relies on inferred context, includes multiple tasks, changes budgets or Git policy, requests a custom branch, adds dependencies, or changes task ordering continues through explicit charter proposal and approval.
- [ ] #5 The Standard Charter never adds dependency tasks automatically. An unmet dependency or task that is not execution-ready parks or stops under existing loop rules.
- [ ] #6 Decision-2, managed loop guidance, and durable workflow documentation use Standard Charter as the canonical term and distinguish invocation-as-approval from the customized charter approval flow.
- [ ] #7 Template tests cover the exact single-task authorization boundary, fixed terms, receipt, and cases that still require approval.
- [ ] #8 A real OpenCode smoke test after TASK-106 proves an explicit single-task loop request starts from one user authorization, emits the receipt, initializes the branch and ledger, and reaches the active task without another question.
- [ ] #9 Project verification passes with `pnpm check`, `pnpm typecheck`, `pnpm test`, and `pnpm build`.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 The final summary includes a one-line documentation-drift assessment. Run `/map-repo` only after the broader charter-loop milestone, not solely for this task.
<!-- DOD:END -->
