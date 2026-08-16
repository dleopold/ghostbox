---
id: TASK-112
title: Add Backlog-checkpointed Harpua continuation
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-16 03:18'
updated_date: '2026-08-16 05:38'
labels:
  - workflow
  - loop
  - opencode
  - recovery
dependencies:
  - TASK-109
references:
  - TASK-104
  - src/features/forbin.ts
  - src/features/backlog-guidance.ts
  - src/commands/global-profile.ts
  - test/init.test.ts
  - test/global-profile.test.ts
priority: high
type: feature
ordinal: 170000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implement simple user-resumable Harpua execution without a custom resume command or state machine. Harpua uses the current OpenCode checklist while its session exists and writes concise structured progress to the active Backlog task at meaningful boundaries. When the user says continue, Harpua reconciles checklist, Backlog, and Git; in a replacement session it reconstructs the checklist from durable task checkpoints and a lightweight ordered workflow receipt when present. Ambiguous or conflicting evidence stops for one owner decision.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 When Harpua activates a task, it assigns and marks it In Progress when needed, verifies or updates the executable Implementation Plan, and records its place in the approved ordered workflow.
- [ ] #2 At every meaningful worker-slice, review, remediation, or deliberate-stop boundary, Harpua records one concise Backlog checkpoint with STATE, EVIDENCE, SURPRISES or DEAD ENDS, REVIEW, and NEXT.
- [ ] #3 Checkpoint cadence excludes per-tool and speculative updates; every recorded claim is cross-checked against worker provenance, command exit status, and the current Git diff before the Backlog write.
- [ ] #4 Backlog writes use only approved direct CLI forms, preserve existing notes and task semantics, contain no secrets or oversized logs, and remain compatible with Backlog automatic commits.
- [ ] #5 For multi-task work, a lightweight workflow receipt records the exact ordered task IDs, workflow branch, no-push rule, mandatory review, and committer routing in durable Backlog context without creating a new runtime file or task.
- [ ] #6 A current-user continue instruction in the same OpenCode session resumes from the checklist after reconciling it with the active Backlog task and Git; no extra slash command, terminal command, or approval question is required.
- [ ] #7 In a replacement session, continue finds the relevant Harpua-assigned In Progress task, reads its plan and latest checkpoint plus any workflow receipt, inspects branch and Git state, and rebuilds the checklist before dispatching new work.
- [ ] #8 If multiple candidate tasks, missing workflow order, ownership conflicts, unexpected dirty paths, stale review evidence, or inconsistent Backlog and Git state make reconstruction ambiguous, Harpua asks one precise owner question and performs no mutation first.
- [ ] #9 Continuation never resets history, invents completed work, repeats recorded dead ends without new evidence, expands scope, or treats a checklist entry as proof of implementation or review.
- [ ] #10 No /loop-resume command, hidden resumer agent, driver handoff transition, budget-extension mechanism, .gb/loop write, or custom continuation plugin is introduced.
- [ ] #11 Focused generated-template and workflow tests cover checkpoint format and cadence, same-session continue, replacement-session reconstruction, ambiguity stops, workflow receipt preservation, Backlog auto-commit compatibility, and absence of retired resume machinery.
- [ ] #12 pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass; finalization includes independent review and one documentation-drift line.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Executable Implementation Plan

Classification: ready. TASK-109 and decision-3 establish the Harpua authority and retired-runtime baseline. The current worktree is clean, the generated Harpua template already owns ordered checklists, delegation, review, and committer routing, and this task adds the bounded continuation/checkpoint contract without a runtime state machine.

1. Add reusable Harpua checkpoint and workflow-receipt guidance in [1msrc/features/backlog-guidance.ts[0m, then compose it into [1msrc/features/forbin.ts[0m. Specify activation, direct Backlog writes, bounded append-only checkpoints, meaningful cadence, evidence verification, exact receipt fields, and Backlog automatic-commit handling.
2. Expand the managed Harpua template with same-session continue reconciliation; replacement-session discovery and checklist reconstruction from Backlog plus Git; fail-closed ambiguity handling; and prohibitions on custom resume commands, hidden agents, loop state, history rewriting, invented evidence, repeated dead ends, or scope expansion.
3. Update existing focused template/profile tests to prove checkpoint headings and cadence, note preservation, workflow receipt fields, same-session and replacement-session behavior, ambiguity stops, automatic-commit compatibility, and absence of retired machinery. Update only exact stale README or AGENTS workflow guidance if the generated contract creates user-facing drift.
4. Run focused init/global-profile tests, then [1mpnpm check[0m, [1mpnpm typecheck[0m, [1mpnpm test[0m, [1mpnpm build[0m, and [1mgit diff --check[0m. Obtain independent blocker-focused review because the task requires it, remediate verified findings, record criterion evidence, and finalize.

Test disposition: update existing generated-template and global-profile suites; do not add a new suite unless implementation introduces executable logic beyond templates.

Rejected complexity: no ledger, parser, plugin, budget, hidden resumer, terminal resume command, two-way checklist synchronization, or new runtime file. Backlog prose remains durable evidence that Harpua reconciles against Git, not a replacement state machine.
<!-- SECTION:PLAN:END -->
