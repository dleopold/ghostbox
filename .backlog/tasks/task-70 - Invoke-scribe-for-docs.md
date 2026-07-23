---
id: TASK-70
title: Route durable documentation drift through Scribe
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-23 14:12'
updated_date: '2026-07-23 20:07'
labels:
  - scribe
  - forbin
  - loop
  - documentation
  - workflow
dependencies:
  - TASK-66
references:
  - TASK-32
  - TASK-55
  - TASK-66
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - src/features/scribe.ts
  - src/features/permissions.ts
  - src/features/agents.ts
  - test/init.test.ts
  - test/forbin-worktree.test.ts
priority: high
type: feature
ordinal: 79000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Ensure Forbin and /forbin-loop use Scribe when execution discovers that durable Backlog documentation, a decision record, or the managed AGENTS project block must change. Preserve ordinary executor ownership of source and generated documentation, and preserve /map-repo as the milestone-level context refresh rather than restoring mandatory Scribe ceremony for every task.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The workflow defines and reports a documentation-impact taxonomy that distinguishes source or generated documentation synchronization from durable Backlog documentation, decision, and managed AGENTS drift.
- [ ] #2 A normal Forbin worker returns concise structured documentation-impact evidence and, when durable drift is required, asks for explicit current-user authorization before delegating the bounded documentation work to Scribe.
- [ ] #3 A loop worker that identifies required durable documentation returns a dedicated documentation-required pause with the affected durable surface and evidence; the controller preserves the active task and dependency state, obtains explicit user authorization, and uses a fresh Scribe handoff rather than letting the task worker write durable documentation.
- [ ] #4 After an authorized Scribe handoff, the loop performs the existing Backlog semantic reread and worktree-policy re-evaluation before resuming the same task or advancing the queue; declined, blocked, or ambiguous authorization does not silently continue.
- [ ] #5 README, generated agents and commands, source templates, compact AGENTS guidance, and durable workflow and risk documentation remain synchronized, while Scribe retains documentation-only scope and never implements product code.
- [ ] #6 Ordinary source and generated documentation changes remain part of the owning implementation task; a one-line documentation-drift note and milestone /map-repo recommendation remain the no-durable-drift default.
- [ ] #7 Focused template, permission, worker-result, pause and resume, worktree, and Scribe-contract tests cover no drift, authorized durable drift, declined authorization, stale state, and source-only documentation; pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Final summary states the documentation-impact classification, Scribe authorization outcome, and one-line documentation-drift assessment.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Re-read the post-TASK-66 loop result taxonomy, Scribe boundaries, worktree semantic-reread behavior, and current generated workflow templates. Define the narrow documentation-impact envelope and the documentation-required pause without restoring blanket per-task Scribe assessment.
2. Update normal Forbin and fresh task-worker structured results to report source/generated versus durable documentation impact with concrete evidence and bounded recommended Scribe scope.
3. Add the controller transition for documentation-required: preserve task and dependency state, obtain explicit current-user authorization, hand off only durable documentation work to fresh Scribe, then perform the existing semantic reread and worktree re-evaluation before resuming.
4. Synchronize Scribe, Forbin, loop, permission, AGENTS, README, and durable workflow/risk guidance. Preserve source-template ownership and Scribe code-edit boundaries.
5. Add focused regression coverage for each classification and authorization outcome, run required verification, and finalize with documentation-drift evidence.
<!-- SECTION:PLAN:END -->
