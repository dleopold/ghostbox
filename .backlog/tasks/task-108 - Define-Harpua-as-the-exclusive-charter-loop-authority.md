---
id: TASK-108
title: Define Harpua checklist and Backlog workflow authority
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-16 03:13'
updated_date: '2026-08-16 04:05'
labels:
  - workflow
  - agents
  - loop
  - architecture
dependencies: []
references:
  - decision-2
  - TASK-99
  - TASK-100
  - TASK-104
  - src/features/forbin.ts
  - src/commands/loop.ts
  - src/features/loop-plugin.ts
priority: high
type: enhancement
ordinal: 166000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Establish the binding authority model for Harpua as Ghostbox's autonomous workflow orchestrator without a custom charter state machine. OpenCode's built-in checklist owns the live session plan, Backlog tasks own durable plans and recovery checkpoints, and Git owns implementation truth. Forbin remains the interactive executor for one existing task and small direct non-task work. Supersede decision-2's custom ledger, transition, budget, park, resume, and continuation-plugin commitments while preserving explicit user scope, focused workers, mandatory review, committer routing, unrelated-change safety, and conservative cutover.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The accepted durable decision names Harpua as the exclusive autonomous multi-task workflow orchestrator and keeps Forbin as the interactive single-task executor.
- [ ] #2 OpenCode's built-in checklist is explicitly session-local working state for ordered task and action tracking; it is not treated as durable authority or synchronized bidirectionally with Backlog.
- [ ] #3 Backlog is the durable source for each task's status, assignee, verified executable plan, latest meaningful execution checkpoint, review state, and final summary.
- [ ] #4 Git is the source of truth for branch, dirty paths, implementation state, verification-relevant diff, and commits; Harpua cross-checks checklist and Backlog claims against Git.
- [ ] #5 A standard execution checkpoint records STATE, EVIDENCE, SURPRISES or DEAD ENDS, REVIEW, and NEXT at meaningful worker, review, remediation, or stop boundaries rather than after every tool call.
- [ ] #6 A current-user continue instruction resumes from the existing checklist when available or reconstructs a new checklist from Backlog and Git; ambiguity about active tasks, ordering, ownership, or dirty overlap stops for one owner decision.
- [ ] #7 The custom charter ledger, per-task iteration and review budgets, park/resume state machine, driver binding, idle-injection counter, and code-generated continuation protocol are no longer product requirements.
- [ ] #8 Harpua delegates substantive implementation and remediation to gb-builder or gb-tester, independently verifies results, requires gb-reviewer before finalization, and routes commits through gb-committer without pushing.
- [ ] #9 Multi-task scope remains the explicit ordered set named by the user or recorded in a lightweight workflow receipt; Harpua never adds goals, creates tasks, or silently changes order.
- [ ] #10 Decision-2 is superseded or amended through Scribe with the rationale that repository-level deterministic loop recovery is intentionally traded for a simpler user-resumable checklist workflow.
- [ ] #11 No active charter is converted implicitly; cutover requires completion, explicit abandonment, or an owner-approved reconstruction into the new workflow.
- [ ] #12 The final summary records the accepted source-of-truth split, lost guarantees, rejected alternatives, migration consequences, verification evidence, and one documentation-drift line.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Executable Implementation Plan

Classification: ready. This task accepts the durable authority contract only; TASK-109 implements Harpua and retires the loop runtime, TASK-112 implements checkpointed continuation, and TASK-110 proves the workflow end to end. Pulling those code changes into TASK-108 is rejected as duplicate scope.

1. Record the verified source-of-truth split, checkpoint schema and cadence, continuation/reconstruction rule, closed ordered scope, worker/reviewer/committer obligations, lost guarantees, and conservative active-charter cutover in an accepted durable decision.
2. Supersede decision-2 through one fresh Scribe handoff and update only durable workflow/glossary guidance whose current charter-loop language conflicts with the accepted contract. Preserve decision-2 as historical rationale.
3. Verify the decision and documentation through Backlog CLI reads, cross-check the dependent TASK-109/TASK-112/TASK-110 boundaries, and inspect the resulting Git diff for unrelated changes.
4. Record criterion evidence and finalize TASK-108.

Test disposition: none. This task changes Backlog decision/documentation contracts only; generated templates, runtime code, structural tests, and full build verification belong to TASK-109 and later proof tasks.
<!-- SECTION:PLAN:END -->
