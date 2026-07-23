---
id: TASK-69
title: Allow Backlog-only worktree changes during Forbin loop execution
status: To Do
assignee:
  - '@forbin'
created_date: '2026-07-22 23:58'
updated_date: '2026-07-23 16:01'
labels:
  - forbin
  - loop
  - workflow
  - safety
dependencies: []
references:
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - test/init.test.ts
  - README.md
  - AGENTS.md
priority: high
type: bug
ordinal: 78000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Update /forbin-loop worktree attribution so unrelated Backlog metadata changes do not block startup or later task transitions. Preserve fail-closed protection for implementation files and semantically relevant task, dependency, queue, configuration, and approval drift. Do not add a broad .gbignore: classify the repository Backlog root as a separately audited metadata channel, and retain existing attribution review for mixed or unexplained repository changes.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 An initially dirty invocation may dispatch when every staged, unstaged, untracked, renamed, or deleted path is confined to the stable and readable Backlog metadata root; any initial non-Backlog dirtiness or conflict still blocks before dispatch.
- [ ] #2 Unrelated Backlog task changes during loop execution do not alter the accepted implementation state or stop a transition when the non-Backlog state still exactly matches the accepted cumulative state.
- [ ] #3 HEAD movement is admissible only on the same branch through a linear fast-forward whose every intervening non-empty, non-merge commit changes only Backlog paths; mixed commits, merges, rewinds, divergence, branch switches, unexplained empty commits, conflicts, or in-progress Git operations fail closed.
- [ ] #4 The controller re-reads a bounded watched Backlog authority set, including active queue tasks, dependency closure, parent or generated-child relationships, Backlog configuration, and approval-bound records, and accepts a transition only when repository and semantic snapshots remain stable; relevant drift recomputes queue state, invalidates stale approval, or blocks rather than being ignored.
- [ ] #5 Backlog metadata remains visible in a separate audited snapshot and worker attribution envelope; no broad .gbignore, commit-message heuristic, implicit commit authority, cleanup, reset, stash, or automatic repair is introduced.
- [ ] #6 Mixed or unexplained non-Backlog changes retain the existing worktree-attribution-review path and supported-drift downstream skip behavior.
- [ ] #7 Source Forbin controller and task-runner templates, generated managed agents, compact AGENTS guidance, README behavior, and focused template assertions remain synchronized without duplicating the full protocol outside the controller and worker contracts.
- [ ] #8 Regression tests cover clean startup, Backlog-only dirty startup, mixed dirty startup, unrelated task edits with and without Backlog-only HEAD movement, relevant task or dependency drift, unstable snapshots, mixed commits, history topology changes, conflicts and cross-boundary renames, and preservation of existing cumulative attribution behavior; focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 A blocker-focused final review confirms that Backlog tolerance does not weaken non-Backlog worktree attribution, semantic stale-state checks, or commit and destructive-operation restrictions.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Preflight: ready — this is a bounded generated-workflow safety change. It is not light because it changes controller and worker contracts plus managed templates. Planning decision: do not add .gbignore and do not remove worktree safety. Replace the blanket clean-worktree predicate with a clean non-Backlog implementation-state predicate and a separately audited Backlog metadata channel. No implementation edits have begun. Because this changes workflow safety, present this exact contract for approval before implementation if the approach materially changes.\n\n1. Update the /forbin-loop controller contract in src/features/forbin.ts to capture two coordinated startup and transition snapshots: accepted implementation state excluding the Backlog root, and complete Backlog metadata evidence. Allow a stable Backlog-only dirty startup while preserving pre-dispatch blocking for any non-Backlog or conflicted state.\n2. Define fail-closed transition evidence. Permit same-branch linear fast-forward HEAD movement only after inspecting every intervening commit and proving it is non-empty, non-merge, and Backlog-only; compare residual staged, unstaged, untracked, deleted, renamed, and conflicted state, treating cross-boundary renames and mixed commits as foreign drift. Do not rely on commit author, message, timestamp, or an external auto-commit guarantee.\n3. Separate path attribution from semantic authority. Re-read active queue tasks, dependency closure, parent or generated-child relationships, Backlog configuration, and any approval-bound task or document inputs between matching repository snapshots. Recompute queue state or invalidate approval when supported; block on ambiguity, unreadable state, or changes during validation. Unrelated task records outside this watched set may proceed.\n4. Update the task-runner contract and compact attribution envelope so workers receive and verify both accepted channels, tolerate unrelated Backlog metadata churn, report Backlog path and HEAD effects separately, and continue to return worktree-attribution-review for mixed or unexplained non-Backlog deltas. Preserve explicit commit-only and no-cleanup restrictions.\n5. Synchronize generated gb-forbin-loop and gb-task-runner artifacts, compact AGENTS guidance, and README. Do not add a user-configurable ignore file or a new public helper command unless implementation proves the prompt contract cannot classify the required evidence reliably; that would be a material plan change requiring renewed approval.\n6. Update focused template regression coverage for the acceptance scenarios and retain prior TASK-61 cumulative-attribution cases. Test disposition: update, because the changed safety boundary requires explicit positive and fail-closed assertions.\n7. Run focused Forbin template tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check, then request the task-required blocker-focused review and remediate must-fix findings before finalization. Documentation drift: durable workflow and risk docs will need a later /map-repo refresh after the milestone.
<!-- SECTION:PLAN:END -->
