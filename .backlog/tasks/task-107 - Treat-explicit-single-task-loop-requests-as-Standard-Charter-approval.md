---
id: TASK-107
title: Treat explicit single-task loop requests as Standard Charter approval
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-15 20:40'
updated_date: '2026-08-15 21:31'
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

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Draft Plan (advisory). Verify these findings against current code and the completed TASK-106 behavior at activation.

Verified findings:
- Decision-2 requires a closed user-approved charter with explicit budgets and Git policy, but it does not require that approval to occur in a second interactive question.
- TASK-99 and the current `gbLoopSkillTemplate` make the second ceremony mandatory by instructing Forbin to present the ordered set, budgets, and Git policy and then require explicit approval before execution.
- The reported Kilter flow named exactly TASK-12 and requested loop execution. The generated one-task charter repeated the already-stated intent without introducing a real owner choice.
- The charter still carries valuable containment: closed scope, fixed budgets, mandatory review, workflow-branch commits, no push, and permission asks as park signals. The UX problem is redundant authorization, not the charter contract itself.
- No existing Ghostbox task tracks this authorization distinction. TASK-106 fixes branch bootstrap and should land first because this task needs that path for an honest end-to-end smoke test.

Suggested implementation seams:
1. Define Standard Charter in `src/features/forbin.ts` as a named, fixed authorization profile for a current-user request that contains both loop intent and exactly one explicit existing Backlog task id. Merely selecting Forbin, opening a session, saying only loop, or relying on prior conversational context is not authorization.
2. Keep the terms fixed at the existing defaults and policies. Do not let the model silently customize budgets, branch policy, review, commits, push behavior, dependencies, or task ordering under the Standard Charter label.
3. Replace the blocking approval question with a concise receipt immediately before `gb loop init`. The receipt is informational and records the task, budgets, generated branch, one-finalized-task commit authority, no-push rule, and ask-gate park behavior.
4. Preserve the existing proposal and explicit approval flow whenever the request is incomplete, inferred, multi-task, customized, dependency-expanding, or reordered. Keep the never-add-goals rule unchanged.
5. Synchronize decision-2 and durable workflow guidance through the normal Scribe path so invocation-as-approval is a durable commitment rather than prompt-only behavior. Keep the decision amendment minimal and retain every other decision-2 invariant.
6. Add focused template assertions in `test/init.test.ts`. After TASK-106, run one real OpenCode smoke scenario that begins with one explicit request and proves no second question appears before an active ledger exists on the generated branch.

Ruled out:
- Removing charters for single-task loops. The durable state, budgets, review gate, Git policy, and stop signals still need a binding execution envelope.
- Treating a bare loop keyword or session selection as approval. That would permit inferred scope and weaken owner authorization.
- Applying invocation-as-approval to multiple tasks in this change. Ordering, dependency inclusion, and broader autonomous scope are genuine owner decisions.
- Hiding the defaults. A non-blocking receipt keeps the authorization terms visible without asking the user to approve the same intent twice.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Owner feedback on 2026-08-15: when an existing TASK-12 was explicitly requested in loop mode, the separate one-task charter approval showed no apparent value. The owner accepted the Standard Charter recommendation and explicitly approved creation of this separate task. Keep TASK-107 distinct from TASK-106 and execute it second.
<!-- SECTION:NOTES:END -->
