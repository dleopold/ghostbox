---
id: TASK-107
title: Treat explicit single-task loop requests as Standard Charter approval
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-15 20:40'
updated_date: '2026-08-15 21:38'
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
- [x] #1 An explicit current-user request to execute exactly one named existing Backlog task in loop mode authorizes a Standard Charter without a second approval question.
- [x] #2 The Standard Charter has fixed, documented terms: the named task is the complete task set, budgets are 10 implementation iterations and 3 review cycles, Ghostbox establishes a generated workflow branch, one commit is allowed after task finalization, pushes are forbidden, mandatory review remains enabled, and a permission ask parks the loop.
- [x] #3 Before execution, Forbin displays a concise non-blocking receipt containing the task id, budgets, branch, commit and push policy, and park behavior.
- [x] #4 A request that omits the task id, relies on inferred context, includes multiple tasks, changes budgets or Git policy, requests a custom branch, adds dependencies, or changes task ordering continues through explicit charter proposal and approval.
- [x] #5 The Standard Charter never adds dependency tasks automatically. An unmet dependency or task that is not execution-ready parks or stops under existing loop rules.
- [x] #6 Decision-2, managed loop guidance, and durable workflow documentation use Standard Charter as the canonical term and distinguish invocation-as-approval from the customized charter approval flow.
- [x] #7 Template tests cover the exact single-task authorization boundary, fixed terms, receipt, and cases that still require approval.
- [x] #8 A real OpenCode smoke test after TASK-106 proves an explicit single-task loop request starts from one user authorization, emits the receipt, initializes the branch and ledger, and reaches the active task without another question.
- [x] #9 Project verification passes with `pnpm check`, `pnpm typecheck`, `pnpm test`, and `pnpm build`.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 The final summary includes a one-line documentation-drift assessment. Run `/map-repo` only after the broader charter-loop milestone, not solely for this task.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Executable Implementation Plan

1. Define Standard Charter in the managed Forbin and gb-loop guidance. Invocation-as-approval applies only when the current user message contains loop intent and exactly one explicit existing Backlog task id, with no customization or inferred scope.
2. Fix the Standard Charter terms at one-task closed scope, 10 implementation iterations, 3 review cycles, generated `workflow/<lowercase-task-id>` branch, mandatory review, one post-finalization commit, no push, and permission-ask parking. Require a concise informational receipt before `gb loop init`.
3. Preserve proposal-plus-explicit-approval for missing or inferred ids, multiple tasks, custom budgets/branch/Git policy, dependency expansion, or ordering changes. Never auto-add dependencies; unmet dependencies and non-ready tasks use existing park/stop rules.
4. Extend `test/init.test.ts` with exact template assertions for invocation-as-approval, fixed terms, receipt fields, and every customized-flow boundary.
5. Run focused and full project verification, promote the paired CLI/profile, and run a fresh real OpenCode smoke from one explicit single-task loop request.
6. After verified behavior establishes the durable contract, hand off once to Scribe to minimally amend decision-2 and doc-3 with Standard Charter terminology and the customized-charter distinction. Do not run `/map-repo`.

Rejected complexity: no CLI state-schema change, no parser or deterministic prose interpreter, no multi-task invocation-as-approval, no bare-loop authorization, and no automatic dependency inclusion.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Owner feedback on 2026-08-15: when an existing TASK-12 was explicitly requested in loop mode, the separate one-task charter approval showed no apparent value. The owner accepted the Standard Charter recommendation and explicitly approved creation of this separate task. Keep TASK-107 distinct from TASK-106 and execute it second.

Activation verification (2026-08-15): classified ready. Decision-2 requires owner-approved closed scope and explicit budgets/Git policy but does not require a second question; the current gb-loop skill does. TASK-106 is Done and its real OpenCode smoke proved branch bootstrap. The Draft Plan survives. Newly confirmed durable drift: doc-3 still describes loop execution as unavailable, so one bounded finalization Scribe handoff must amend decision-2 and doc-3 after behavior is verified. Test disposition: update existing template coverage; no runtime state tests are needed because this is a managed authorization-guidance contract.

Implementation slice complete: managed Forbin guidance now treats one explicit current-message task id plus loop intent as Standard Charter approval, fixes all terms, requires the non-blocking receipt, and routes every incomplete/inferred/multi-task/customized case to proposed Customized Charter approval. It explicitly forbids automatic dependency inclusion and preserves readiness parking. Template coverage adds exact boundary, fixed-term, receipt, and customized-flow assertions. Focused evidence: `pnpm vitest run test/init.test.ts` passed 173 tests; `pnpm check` and `git diff --check` passed.

Validation evidence (2026-08-15): `pnpm check` passed 54 files, `pnpm typecheck` passed, `pnpm test` passed 15 files/416 tests, and `pnpm build` passed. After paired `pnpm local:install` promotion, a fresh OpenCode 1.18.18 process received only `loop TASK-1. Stop after confirming the task is active, as required by the smoke fixture.` It loaded gb-loop, asked no question, emitted the complete Standard Charter receipt, ran one allowed `gb loop init --tasks TASK-1 --branch workflow/task-1 --max-iterations 10 --max-review-cycles 3` command, and confirmed TASK-1 active at 0/10 iterations and 0/3 review cycles. The branch and ledger were verified, the repository remained clean, and the owned temporary repository was removed with cleanup verified.

Durable documentation: one finalization Scribe handoff canonically amended decision-2 and doc-3 with Standard Charter invocation-as-approval and Customized Charter proposal/approval. Verification caught that the handoff had stripped pre-existing inline-code formatting from doc-3 through repeated CLI rewrites; Forbin repaired the bounded formatting regression through one Backlog doc update and re-read the final record. Decision-2 and doc-3 now retain the required scope, budgets, generated branch, review, commit/no-push, ask-park, no-auto-dependency, and customized-flow distinctions. No unresolved drift remains; `/map-repo` was not run.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented Standard Charter invocation-as-approval for explicit current-user single-task loop requests. Managed Forbin guidance now fixes the one-task scope, 10/3 budgets, generated `workflow/<lowercase-task-id>` branch, mandatory review, one post-finalization commit, no push, permission-ask parking, and a visible non-blocking receipt. Missing, inferred, multi-task, dependency-expanding, reordered, or otherwise customized requests remain on the proposed Customized Charter approval path.

Evidence: focused template coverage passed 173 tests; the full suite passed 416 tests; `pnpm check`, `pnpm typecheck`, and `pnpm build` passed. A fresh OpenCode 1.18.18 process started from only `loop TASK-1`, emitted the complete receipt, asked no second question, initialized `workflow/task-1` at 10/3 budgets, and reached TASK-1 active.

Changed implementation files: src/features/forbin.ts and test/init.test.ts. Durable records updated: decision-2 and doc-3.

Documentation drift: resolved in decision-2 and doc-3, including repair of inline-code formatting detected during verification; no unresolved drift remains, and `/map-repo` was intentionally not run.
<!-- SECTION:FINAL_SUMMARY:END -->
