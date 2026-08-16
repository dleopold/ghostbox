---
id: TASK-110
title: Prove checklist-driven Harpua continuation end to end
status: To Do
assignee: []
created_date: '2026-08-16 03:14'
updated_date: '2026-08-16 03:57'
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
  - src/features/forbin.ts
  - src/commands/global-profile.ts
  - test/init.test.ts
  - test/global-profile.test.ts
priority: high
type: task
ordinal: 168000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Evaluate the checklist-driven Harpua workflow against realistic autonomous execution and interruption before completing the cutover. Prove that focused workers perform substantive implementation, the OpenCode checklist keeps live order within a session, Backlog checkpoints plus Git reconstruct work in a replacement session, and plain current-user continue resumes without custom ledger, plugin, budget, park, or driver-handoff machinery. Use disposable or fixture repositories and never convert an active real charter during evaluation.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A representative ordered workflow of at least two existing Backlog tasks is loaded into Harpua's OpenCode checklist with exactly one in-progress item and no task outside the user-approved scope.
- [ ] #2 At least one substantive implementation and one remediation slice are performed by fresh gb-builder or gb-tester children; Harpua remains limited to orchestration-owned Backlog, checklist, verification, review, and finalization actions.
- [ ] #3 Verified worker boundaries produce durable Backlog checkpoints in the approved format and cadence, and every checkpoint is consistent with child provenance, command results, and the actual Git diff.
- [ ] #4 After OpenCode stops the current Harpua turn, a plain current-user continue instruction in the same session resumes from the persisted checklist after reconciling Backlog and Git, without any terminal or resume command.
- [ ] #5 After process interruption and reopening the same OpenCode session, the checklist and durable repository facts support continuation without repeating completed work or recorded dead ends.
- [ ] #6 A replacement Harpua session reconstructs the exact remaining ordered workflow from the Backlog workflow receipt, active task checkpoint, statuses, branch, diff, and commits, then rebuilds the checklist before new dispatch.
- [ ] #7 Missing or contradictory receipt data, multiple active Harpua tasks, unrelated dirty overlap, stale review evidence, and checklist divergence each stop before mutation with one precise owner question or deterministic correction where Git and Backlog make the answer unambiguous.
- [ ] #8 A mandatory gb-reviewer finding triggers worker remediation and fresh review; a passing unchanged review routes the implementation commit through gb-committer and advances to the next checklist task without direct Harpua implementation or Git publication.
- [ ] #9 Backlog automatic commits are accepted as durable workflow checkpoints and are distinguished in evidence from implementation commits produced by gb-committer.
- [ ] #10 The evaluated workflow neither creates nor reads .gb/loop state, invokes gb loop transitions, depends on loop plugin injection, applies custom loop budgets, or uses a hidden resume agent.
- [ ] #11 Retirement verification confirms Forbin cannot start autonomous multi-task execution and stale managed loop artifacts are removed only through hash-verified global-profile migration while existing repository state remains untouched.
- [ ] #12 Final evidence reports checklist transitions, Backlog checkpoints, worker and reviewer provenance, Git and commit evidence, same-session and replacement-session recovery results, lost deterministic guarantees, remaining risks, and one documentation-drift line; pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Draft Plan (advisory — verify TASK-109/TASK-112 implementation and installed OpenCode behavior at activation).

Verified findings:
- TASK-102 proved the former ledger's process-level handoff, but not a real fresh model session; this evaluation must exercise actual OpenCode checklist and session behavior rather than only CLI fixtures.
- OpenCode checklist persistence is session-scoped. Backlog and Git must therefore carry all facts required for replacement-session reconstruction.
- The reported production failures involved a large root orchestrator turn, direct implementation, review-budget parking, and terminal recovery. The replacement must directly test the absence of those behaviors.

Evaluation shape:
- Prepare a disposable repository with two reviewable Backlog tasks, automatic Backlog commits, a workflow branch, and one deliberate reviewer finding.
- Start Harpua from explicit ordered task IDs and capture checklist, worker, reviewer, Backlog, Git, and committer evidence.
- Interrupt once after a verified worker checkpoint and once with uncheckpointed partial worker output; continue in the same session and verify reconciliation before redispatch.
- Reopen the same session and verify checklist persistence against repository truth.
- Start a replacement Harpua session, provide only continue, and require reconstruction from the workflow receipt, task checkpoint, Backlog status, and Git.
- Exercise ambiguous multiple-active-task or dirty-overlap evidence and confirm fail-closed owner clarification.
- Confirm no custom loop runtime artifact participates, then run focused and full project verification.

Ruled out:
- Prompt/template assertions as the sole proof, because the original concern came from observed runtime behavior.
- A CLI-only fixture that never uses OpenCode todos.
- Treating successful same-session continuation as proof of replacement-session reconstruction.
- Using a real active project or migrating an existing .gb/loop ledger as the evaluation target.
<!-- SECTION:PLAN:END -->
