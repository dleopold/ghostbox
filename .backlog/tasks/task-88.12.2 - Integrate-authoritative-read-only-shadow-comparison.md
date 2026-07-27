---
id: TASK-88.12.2
title: Integrate authoritative read-only shadow comparison
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 19:18'
updated_date: '2026-07-27 20:03'
labels:
  - forbin
  - loop
  - controller
  - shadow
dependencies:
  - TASK-88.12.1
references:
  - src/commands/forbin-production-controller.ts
  - src/program.ts
  - test/forbin-production-run-controls.test.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88.12
priority: high
type: task
ordinal: 135000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Integrate the approved comparison contract into the non-cutover shadow CLI so one normalized owner request, explicit legacy proposal, and fresh authoritative observations are compared with the executable controller's proposed transitions. Preserve the existing replay-only inspection path where appropriate, but comparison evidence must be identity-bound, mutation-free, and incapable of dispatch, transition selection, authorization consumption, or journal advancement. Chat remains authoritative for owner intent and approvals, Backlog for task state and relationships, Git/worktree for repository state, and existing journals for recorded runtime history. No normal loop routing, server/host ownership, storage, retention, compatibility, rollback, or cutover behavior changes. Add only mechanisms justified by read-only observation, comparison, and evidence emission; stop on stale, unsupported, ambiguous, or unsafe inputs.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Shadow comparison consumes one normalized owner request and explicit legacy proposal plus fresh Backlog, dependency, parent/child, Git/worktree, compatibility, journal, and controller observations bound to exact repository, run, generation, and evidence identities
- [ ] #2 The executable proposal is derived through the existing reducer/controller decision path while the shadow path cannot dispatch workers, invoke write-capable effects, mutate Backlog or Git, append or clean journals, acquire transition authority, or consume authorization
- [ ] #3 CLI output contains exactly one stable versioned JSON result with oracle classification, evidence identities and digests, proposed transitions, limitations, and mutation/authority invariants; exit behavior distinguishes completed comparison from typed refusal
- [ ] #4 Fresh-run and named-resume comparisons cover queue, split, review, remediation, documentation, finalization, inspection, and cleanup proposals without changing the normal prompt-authoritative loop workflow
- [ ] #5 Stale observations, changed repository state, malformed or mismatched identities, unsupported host/platform evidence, legacy ambiguity, and executable refusal fail closed and remain visible rather than being normalized into parity
- [ ] #6 Focused integration tests prove output and exit contracts, source-state byte preservation, zero dispatch and writes, no authority acquisition, same-input determinism, and all oracle outcomes
- [ ] #7 Source/generated public guidance is not broadened in this slice beyond exact CLI contract synchronization; owner cutover review and durable evidence conclusions remain downstream
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: blocked before implementation edits. Repository exploration found no existing pure integration that can satisfy the task without an owner-facing CLI decision: current gb loop runs shadow RUN_ID is a stable replay-only compatibility surface, while TASK-88.12.2 needs explicit normalized owner-request and legacy-proposal input. Replacing that positional command would break the documented TASK-88.11.3 contract; overloading it would make output and input semantics ambiguous. The safe bounded proposal is to retain shadow RUN_ID unchanged and add a distinct gb loop runs compare --input EXACT_V1_JSON command with one JSON result and exit 0 only for completed oracle classifications, exit 1 for malformed, stale, unsupported, or refused integration evidence. Further pure fresh and named-resume projection design remains paused until this first CLI ownership decision is resolved. No source files were edited and no checks were run.

Owner approved option A: preserve gb loop runs shadow RUN_ID unchanged as the TASK-88.11.3 replay-only compatibility surface, and add a separate gb loop runs compare --input EXACT_V1_JSON command for TASK-88.12.2. This approval selects command ownership only; it does not authorize cutover, dispatch, writes, transition selection, or journal authority.
<!-- SECTION:NOTES:END -->
