---
id: TASK-108
title: Define Harpua checklist and Backlog workflow authority
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-16 03:13'
updated_date: '2026-08-16 04:10'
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
- [x] #1 The accepted durable decision names Harpua as the exclusive autonomous multi-task workflow orchestrator and keeps Forbin as the interactive single-task executor.
- [x] #2 OpenCode's built-in checklist is explicitly session-local working state for ordered task and action tracking; it is not treated as durable authority or synchronized bidirectionally with Backlog.
- [x] #3 Backlog is the durable source for each task's status, assignee, verified executable plan, latest meaningful execution checkpoint, review state, and final summary.
- [x] #4 Git is the source of truth for branch, dirty paths, implementation state, verification-relevant diff, and commits; Harpua cross-checks checklist and Backlog claims against Git.
- [x] #5 A standard execution checkpoint records STATE, EVIDENCE, SURPRISES or DEAD ENDS, REVIEW, and NEXT at meaningful worker, review, remediation, or stop boundaries rather than after every tool call.
- [x] #6 A current-user continue instruction resumes from the existing checklist when available or reconstructs a new checklist from Backlog and Git; ambiguity about active tasks, ordering, ownership, or dirty overlap stops for one owner decision.
- [x] #7 The custom charter ledger, per-task iteration and review budgets, park/resume state machine, driver binding, idle-injection counter, and code-generated continuation protocol are no longer product requirements.
- [x] #8 Harpua delegates substantive implementation and remediation to gb-builder or gb-tester, independently verifies results, requires gb-reviewer before finalization, and routes commits through gb-committer without pushing.
- [x] #9 Multi-task scope remains the explicit ordered set named by the user or recorded in a lightweight workflow receipt; Harpua never adds goals, creates tasks, or silently changes order.
- [x] #10 Decision-2 is superseded or amended through Scribe with the rationale that repository-level deterministic loop recovery is intentionally traded for a simpler user-resumable checklist workflow.
- [x] #11 No active charter is converted implicitly; cutover requires completion, explicit abandonment, or an owner-approved reconstruction into the new workflow.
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

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Activation checkpoint

STATE: TASK-108 is ready and bounded to the durable authority decision and exact durable guidance drift. TASK-109 owns Harpua/profile/runtime implementation, TASK-112 owns checkpointed continuation mechanics, and TASK-110 owns end-to-end proof.
EVIDENCE: decision-2 currently requires the ledger, budgets, park/resume, driver binding, and continuation plugin; doc-3 currently presents that charter workflow as active; doc-4 still presents single-task Forbin and the prior loop as retired. Current code confirms no Harpua agent exists and the custom loop remains shipped.
SURPRISES OR DEAD ENDS: The acceptance criteria overlap downstream behavior by design, but dependent task descriptions prove TASK-108 is the binding contract rather than the code cutover. Expanding into their code is rejected. The Draft Plan otherwise survives.
REVIEW: No independent review is required by this decision-only task. A blocker-focused self-review will compare the durable records with all twelve criteria.
NEXT: Use one fresh Scribe handoff to create the accepted replacement decision, supersede decision-2, and reconcile doc-3/doc-4 without editing generated or runtime files.

Validation checkpoint

STATE: The binding authority contract is accepted as decision-3; decision-2 is superseded; doc-3 and doc-4 now identify decision-3 as active authority and preserve the old runtime as historical pending safe cutover.
EVIDENCE: Backlog CLI views show decision-3 accepted with the Harpua/Forbin split, checklist/Backlog/Git authority, exact checkpoint headings and cadence, continuation ambiguity stop, retired product requirements, delegation/review/committer rules, closed ordered scope, cutover choices, lost guarantees, rejected alternatives, and downstream task boundaries. The decision-2 view shows superseded. The Scribe handoff reports creating decision-3 and updating decision-2/doc-3/doc-4. Git status is clean; git diff --check passes; the execution diff from the activation boundary touches only decision-2, decision-3, doc-3, doc-4, and TASK-108.
SURPRISES OR DEAD ENDS: Backlog automatic commit history contains two successive doc-3 updates, but the final CLI view is coherent and the cumulative diff is bounded. No runtime or generated-template change was attempted because TASK-109 owns that cutover.
REVIEW: Blocker-focused self-review found all contract criteria represented in accepted decision-3 and no unrelated dirty state. Test disposition remains none because this task changes durable decisions and guides only; implementation tests belong to TASK-109/TASK-112/TASK-110.
NEXT: Check criteria 1-11, write and verify the required final summary, check criterion 12, and mark TASK-108 Done.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Accepted decision-3 as Ghostbox's binding Harpua authority contract and superseded decision-2 through a fresh Scribe handoff. Harpua is now the exclusive autonomous multi-task orchestrator; Forbin remains interactive and single-task. OpenCode's checklist is session-local working state, Backlog durably owns task workflow records and meaningful checkpoints, and Git owns branch, dirty paths, implementation state, verification-relevant diffs, and commits.

Lost guarantees: Ghostbox intentionally gives up repository-level deterministic transition enforcement, custom budget/park/resume controls, driver and idle-injection state, code-generated continuation, and exact recovery without a durable ordered receipt in exchange for simpler current-user continuation. Rejected alternatives were two-way checklist/Backlog synchronization, porting the ledger/plugin/budgets to Harpua, automatic in-flight ledger translation, and claiming exact replacement-session recovery from incomplete evidence.

Migration consequences: no active charter converts implicitly; it must finish under the old promoted runtime, be explicitly abandoned, or receive owner-approved Harpua reconstruction. Existing .gb/loop state and unmanaged or changed artifacts remain preserved. TASK-109 owns profile/runtime cutover, TASK-112 owns checkpointed continuation, and TASK-110 owns end-to-end proof.

Verification evidence: Backlog CLI views confirmed decision-3 accepted, decision-2 superseded, and doc-3/doc-4 aligned to the new authority. Git status was clean, git diff --check passed, and the activation-to-finalization diff was limited to the two decisions, two durable docs, and TASK-108. Test disposition was none because no source, generated artifact, or runtime code changed.

Documentation drift: resolved for durable decision, workflow, glossary, and risk records; README, AGENTS guidance, generated templates, and runtime documentation remain deliberately pending TASK-109.
<!-- SECTION:FINAL_SUMMARY:END -->
