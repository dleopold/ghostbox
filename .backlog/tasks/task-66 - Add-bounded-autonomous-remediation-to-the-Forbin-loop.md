---
id: TASK-66
title: Add bounded autonomous remediation to the Forbin loop
status: To Do
assignee: []
created_date: '2026-07-22 17:16'
labels:
  - forbin
  - loop
  - workflow
  - review
  - remediation
dependencies: []
references:
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - src/features/agents.ts
  - test/init.test.ts
  - README.md
priority: high
type: feature
ordinal: 60000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Extend /forbin-loop so concrete, in-scope review blockers can be repaired autonomously by fresh task workers while project-direction, security, permission, destructive, irreversible, scope-expanding, or materially ambiguous decisions remain owner-gated. The loop must retain serial dependency behavior, accepted cumulative worktree attribution, visible progress, bounded retry limits, and reviewer independence. Before any implementation file edit, the assigned worker must present the proposed controller state machine, repair policy options and defaults, automatic-repair eligibility rules, owner-decision gates, task-status lifecycle, retry budget, worker roles, and affected generated workflow surfaces for interactive review and obtain explicit current-user approval.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Before any implementation file edit, the worker presents the complete proposed remediation contract and affected surfaces for interactive review; implementation proceeds only after explicit current-user approval of that exact proposal, and changed proposals require renewed approval.
- [ ] #2 The loop provides an explicit bounded remediation policy with documented default, ask, and disabled behavior, a finite per-task attempt budget, and no unbounded mode.
- [ ] #3 Concrete reviewer must-fix findings that map to existing acceptance criteria or established repository policy, stay within owned task scope, require no owner decision, and have a bounded correction plus known verification path can dispatch a fresh remediation worker instead of immediately stopping the queue.
- [ ] #4 Ambiguous product or project direction, changed public-contract choices not already settled, security or permission policy, authentication or secrets, destructive or irreversible operations, migrations, production or shared data, external effects, dependency changes, scope expansion, acceptance-criteria changes, material verification uncertainty, and exhausted remediation budgets pause or stop for owner input rather than being repaired autonomously.
- [ ] #5 Review-required tasks remain unfinalized while review or remediation is pending; remediation workers may reopen a prematurely finalized task, update only its implementation plan and notes as needed, and must not alter scope, acceptance criteria, dependencies, or create tasks without explicit authorization.
- [ ] #6 After each autonomous repair, focused verification and a fresh read-only review run before task finalization; reviewer pass permits finalization and queue continuation, while failed, blocked, unsafe, scope-expanding, unclear, or budget-exhausted remediation preserves normal downstream skip behavior.
- [ ] #7 The controller visibly reports remediation eligibility, finding-to-criterion mapping, attempt count and limit, worker transitions, verification, re-review, owner-decision pauses, and final dependency implications without streaming scratch context.
- [ ] #8 Worktree attribution, Backlog auto-commit auditing, direct UI-check authorization, split and parent-reconciliation semantics, commit and push restrictions, and one-active-worker serial execution remain unchanged during remediation cycles.
- [ ] #9 Reviewer and worker structured summaries expose enough evidence to classify findings conservatively, including criterion references, exact evidence, correction clarity, scope impact, owner-decision domains, verification requirements, and remediation result.
- [ ] #10 Canonical policy sources, managed Forbin controller and worker templates, generated artifacts, compact AGENTS guidance, README, relevant durable workflow and risk documentation, and focused tests remain synchronized.
- [ ] #11 Tests cover successful bounded repair and queue continuation, review pass finalization, ask and disabled policies, owner-decision gates, security and direction gates, premature-Done reopening, retry exhaustion, repeated findings, remediation failure, worktree attribution, Backlog status lifecycle, and downstream skips; focused tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Record the explicit interactive approval evidence for the exact pre-implementation remediation contract before any implementation file edit.
- [ ] #2 Final review confirms the implemented behavior matches the interactively approved contract or records renewed approval for every material contract change.
<!-- DOD:END -->
