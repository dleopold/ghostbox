---
id: TASK-108
title: Define Harpua checklist and Backlog workflow authority
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-16 03:13'
updated_date: '2026-08-16 04:03'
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
Draft Plan (advisory — verify findings at activation).

Verified findings:
- OpenCode todos are persisted per session as ordered content, status, and priority fields; transitions and the one-in-progress convention are model-guidance rather than enforced workflow invariants.
- Backlog already carries durable task status, assignee, Implementation Plan, Implementation Notes, comments, acceptance criteria, and final summary, with CLI-owned writes and optional automatic Git commits.
- Git already provides the authoritative branch, diff, and commit history needed to verify implementation state after interruption.
- decision-2 adopted the custom ledger after prompt-only handoff failures, but the resulting resume, driver, budget, park, and continuation machinery is the complexity the owner now chooses to retire.
- Recent defects were role, interaction, and recovery-policy defects; the replacement intentionally accepts softer workflow enforcement in exchange for simpler continuation.

Decision seams:
- Use OpenCode checklist only for current-session orchestration.
- Write one structured Backlog checkpoint at meaningful boundaries so a replacement session can reconstruct current work without parsing a custom ledger.
- Let a same-session continue use the persisted checklist; let a replacement session rebuild from Backlog and Git and ask when evidence is ambiguous.
- Preserve hard safety through agent permissions, explicit user scope, worker ownership, review, committer routing, and Git inspection rather than a loop transition machine.
- Record a lightweight ordered workflow receipt only when multiple tasks must survive session replacement; keep it in Backlog context rather than a new runtime file.

Ruled out:
- Checklist as a second authority synchronized with a ledger, because dual state creates more complexity.
- Retaining custom budgets and resume grants, because user-driven continue replaces those controls.
- Promising exact recovery after session deletion when no ordered workflow receipt exists; Harpua must ask rather than infer.
- Migrating an active .gb/loop ledger automatically.
<!-- SECTION:PLAN:END -->
