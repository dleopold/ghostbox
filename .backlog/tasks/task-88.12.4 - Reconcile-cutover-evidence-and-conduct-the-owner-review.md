---
id: TASK-88.12.4
title: Reconcile cutover evidence and conduct the owner review
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 19:19'
updated_date: '2026-07-27 21:03'
labels:
  - forbin
  - loop
  - controller
  - cutover
dependencies:
  - TASK-88.12.3
references:
  - src/features/forbin.ts
  - src/program.ts
  - README.md
  - AGENTS.md
  - test/init.test.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88.12
priority: high
type: task
ordinal: 137000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Reconcile the completed shadow-comparison and crash-matrix evidence, synchronize exact source/generated/public/durable guidance, run integrated verification, and conduct the required visible one-decision-at-a-time owner review of production cutover prerequisites. The review must separately decide evidence sufficiency, compatibility and rollback acceptability, and authorization to create a distinct cutover task; no answer, task completion, prior architecture text, or prototype default implies another answer. Chat owns these owner decisions, Backlog owns task status and plans, Git owns repository state, and journals remain non-cutover runtime evidence only. Do not perform cutover, change the default loop workflow, activate a second authority, migrate unresolved journals, enable prompt fallback, create runtime-to-chat rollback, or create the cutover task without explicit approval. Documentation changes must be exact and bounded; no new controller mechanism is justified unless the evidence identifies one named corrective requirement.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The final evidence reconciliation independently verifies every TASK-88.12 and applicable TASK-88 criterion against exact shadow, crash-matrix, test, source, generated-artifact, documentation, and repository-state evidence and preserves all unsupported guarantees and unresolved risks
- [ ] #2 Source templates, generated OpenCode artifacts, README, compact AGENTS guidance, doc-3, and doc-4 state the same authority, shadow comparison, recovery, compatibility, rollback, retention, and owner-gated cutover boundaries, with source/generated synchronization proven by tests
- [ ] #3 Integrated focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass from the reconciled state; any separately authorized live host/model evidence is identified as optional and distinct
- [ ] #4 A visible sequential owner review asks one unresolved decision at a time: first whether shadow and crash evidence satisfy cutover prerequisites, then whether compatibility and rollback policy remain acceptable, then whether to authorize creation of one separate cutover task
- [ ] #5 Each review decision presents minimal alternatives, tradeoffs, unsupported guarantees, and residual risks; exact current-user answers are recorded in TASK-88.12, and refusal or uncertainty pauses without inferred approval
- [ ] #6 No cutover, authority handoff, default-workflow change, journal migration, prompt fallback, rollback implementation, or cutover-task creation occurs unless and until its exact owner gate is explicitly approved
- [ ] #7 Finalization records documentation drift, recommends milestone-level map-repo only after the eventual TASK-88 cutover sequence, leaves TASK-88 open until cutover is separately resolved, and either finalizes TASK-88.12 with the review record or reports the exact bounded blocker/corrective task
<!-- AC:END -->
