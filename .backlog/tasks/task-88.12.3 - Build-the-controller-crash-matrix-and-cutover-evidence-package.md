---
id: TASK-88.12.3
title: Build the controller crash matrix and cutover evidence package
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 19:18'
updated_date: '2026-07-27 20:42'
labels:
  - forbin
  - loop
  - controller
  - reliability
dependencies:
  - TASK-88.12.2
references:
  - src/commands/forbin-production-controller.ts
  - src/commands/forbin-production-run-protocol.ts
  - src/commands/forbin-run-store.ts
  - test/forbin-production-controller.test.ts
  - test/forbin-production-run-protocol.test.ts
  - test/forbin-production-run-ledger.test.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88.12
priority: high
type: task
ordinal: 136000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Build and run the consolidated cross-component shadow, crash, restart, recovery, and cleanup matrix required to judge production-v2 cutover prerequisites. Aggregate objective machine-readable evidence across protocol replay, journal/store ownership, direct-child host boundaries, queue compilation, split/materialization, review/remediation, documentation/finalization, inspection, and retention cleanup without live model or host exercises unless separately authorized. Map results to every TASK-88 acceptance criterion, identify approved differences, refusals, unsupported guarantees, recovery outcomes, and residual risks, and recommend either owner review or one bounded corrective task. Backlog, Git, chat, and journals retain their decision-1 authority boundaries. Do not activate the controller, alter compatibility or rollback policy, migrate journals, infer prompt fallback, or add machinery solely to make the matrix pass.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A deterministic versioned matrix enumerates every intent and acknowledgement boundary across fresh-run, named-resume, queue, split/materialization, review/remediation, documentation/finalization, inspection, and cleanup, with exact fixture, injected interruption, expected recovery, and observed result identities
- [ ] #2 Coverage includes replay, repository ownership rejection and process-crash release, process/application restart, machine-reboot assumptions, host interruption, cancellation, complete and partial child creation, unknown writes, unrelated dirty changes, concrete overlap, corrupt history, no-progress, and orphaned private-bundle cleanup
- [ ] #3 The matrix distinguishes guarantees proven in-process or by subprocess tests from unsupported host, platform, reboot, cross-machine, live-server, or model behavior; any opt-in live exercise requires separate current-user authorization and is reported independently
- [ ] #4 A bounded machine-readable evidence package maps every TASK-88 acceptance criterion to exact tests, artifacts, comparison outcomes, recovery evidence, unsupported guarantees, and unresolved risks without treating summaries or task completion as proof
- [ ] #5 Evidence generation is deterministic and read-only with respect to Backlog, Git, production journals, workers, authorization, and transition authority; corrupt, incomplete, stale, conflicting, or unexplained evidence fails closed
- [ ] #6 Focused matrix tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass, or the task recommends one exact bounded corrective task without weakening decision-1
- [ ] #7 The package recommends owner cutover-prerequisite review only when evidence passes and explicitly states that review, cutover-task creation, authority handoff, compatibility, and rollback decisions remain unapproved
<!-- AC:END -->
