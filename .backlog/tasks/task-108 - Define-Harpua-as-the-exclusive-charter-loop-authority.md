---
id: TASK-108
title: Define Harpua as the exclusive charter-loop authority
status: To Do
assignee: []
created_date: '2026-08-16 03:13'
updated_date: '2026-08-16 03:26'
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
  - src/features/forbin.ts
priority: high
type: enhancement
ordinal: 166000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Establish the binding authority and migration contract for a new primary autonomous workflow agent, Harpua. Forbin remains the interactive executor for one existing Backlog task and small direct non-task work; Harpua becomes the sole driver of approved charter loops and delegates substantive implementation to focused workers. Resolve the exact commit/finalize transaction, active-charter cutover behavior, shared-worktree concurrency policy, worker ownership, and direct-edit exceptions before implementation. Use Scribe for the durable decision update because decision-2 currently assigns loop ownership to Forbin.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The accepted durable decision names Harpua as the exclusive charter-loop driver and removes charter-loop authority from Forbin.
- [ ] #2 Forbin remains the interactive single-task executor and may handle small direct non-task work without gaining multi-task or autonomous-loop authority.
- [ ] #3 Harpua is builder-first: substantive implementation and remediation slices go to gb-builder or gb-tester, while Harpua owns dispatch, verification, checkpoints, Backlog state, review, reconciliation, advancement, and reporting.
- [ ] #4 The contract defines any narrow Harpua direct-edit exceptions and prevents those exceptions from becoming the normal implementation path.
- [ ] #5 The commit transaction is explicit and recoverable, including review evidence, unchanged-diff verification, hidden gb-committer invocation, machine finalization, reconciliation, advancement, and commit-failure behavior.
- [ ] #6 The concurrency policy states whether an active charter requires exclusive repository use or a dedicated worktree, and defines how Forbin responds when a charter is active.
- [ ] #7 No in-flight Forbin charter is migrated implicitly; cutover requires completion or an explicitly recorded park at a clean ownership boundary.
- [ ] #8 The final summary records the approved authority model, rejected alternatives, migration consequences, verification evidence, and one documentation-drift line.
- [ ] #9 The authority contract treats session-native resume as an explicit current-user capability: Harpua cannot unpark itself, while a narrowly scoped OpenCode command may resume a parked charter or hand an interrupted active charter to the invoking root session without resetting history.
- [ ] #10 The Standard Charter default is 20 implementation iterations and 6 review cycles per task; counters remain independent per task.
- [ ] #11 An explicit current-user instruction to continue is sufficient authority for interrupted-driver recovery or a one-unit extension of an exhausted implementation or review budget, but it does not bypass unsafe, invalidated, needs-split, rejected-permission, or other decision-bearing parks.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Draft Plan (advisory — verify findings at activation).

Verified findings:
- decision-2 currently assigns charter-loop ownership to Forbin and binds code-owned state, model-owned behavior, mandatory review, bounded budgets, per-task commits, and no pushes.
- src/features/forbin.ts currently combines interactive execution and charter orchestration; its loop skill permits direct implementation or optional worker delegation.
- The loop ledger binds one root driver session but does not serialize concurrent drivers, so leaving both Forbin and Harpua loop-capable would create unsafe duplicate authority.
- TASK-95 restored /commit and /commit-push as hidden child-subtask workflows; TASK-100 requires loop commits through the hidden committer.
- Current finalize guidance is inconsistent about whether commit occurs before or after the finalize transition and must be made canonical before transfer.

Planning seams:
- Amend or supersede decision-2 through one Scribe handoff after owner choices are explicit.
- Treat this as an authority migration, not a persona addition: one loop driver, one active-charter ownership rule, and no in-flight implicit migration.
- Decide direct-edit exceptions using observable categories such as operational ledger notes or tiny integration fixes, not subjective convenience.

Ruled out:
- Keeping Forbin and Harpua both loop-capable, because loop state writes are atomic but concurrent drivers are not serialized.
- Making Harpua a cosmetic alias over unchanged Forbin behavior, because it would not address implementation/orchestration separation.
- Requiring all Forbin work to use builders, because interactive light tasks and small direct work remain useful.

Additional verified recovery constraint:
- TASK-104 intentionally made gb loop resume user-only and terminal-driven so Forbin could not erase its own park. The Harpua design must preserve that authority boundary while replacing terminal-only interaction with an explicit session-native command. Parked recovery and active interrupted-driver handoff are distinct state cases and must both be specified.

Approved owner decisions:
- Standard Charter budgets are 20 implementation iterations and 6 review cycles per task.
- A current-user instruction to continue authorizes session-native recovery from an interrupted driver and, for budget exhaustion, adds one unit to the exhausted per-task budget without resetting counters or history.
- Bare continue is not authorization to override parks that require a substantive safety, scope, permission, split, or invalidation decision.
<!-- SECTION:PLAN:END -->
