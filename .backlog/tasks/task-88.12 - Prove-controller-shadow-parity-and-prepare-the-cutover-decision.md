---
id: TASK-88.12
title: Prove controller shadow parity and prepare the cutover decision
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 16:04'
updated_date: '2026-07-27 18:58'
labels:
  - forbin
  - loop
  - controller
  - cutover
dependencies:
  - TASK-88.11
references:
  - src/features/forbin.ts
  - src/program.ts
  - test/init.test.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88
priority: high
type: task
ordinal: 123000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implement and run the final read-only shadow comparison and cross-component crash matrix needed for an owner production-cutover decision. Compare legacy prompt-controller decisions with executable-controller proposed transitions without dispatching workers, writing Backlog or Git, or creating a second transition authority. Validate the full fresh-run, named-resume, queue, split, review, remediation, documentation, finalization, inspection, and cleanup lifecycle against decision-1 and TASK-88 criteria. Produce a bounded evidence package that identifies parity, intentional differences, unsupported host or platform behavior, recovery outcomes, and remaining risks. This task does not perform cutover, change the default loop workflow, migrate unresolved journals, enable prompt fallback, or create a rollback path from runtime journals to chat. After evidence passes, conduct the required visible one-decision-at-a-time owner review; actual cutover remains a separately created owner-approved task.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Read-only shadow mode consumes the same normalized owner request and fresh authoritative observations as the legacy controller, records comparison evidence without dispatching or mutating task or repository state, and cannot become a second writer or transition authority.
- [ ] #2 An explicit comparison oracle classifies exact parity, approved intentional differences, legacy ambiguity, executable refusal, and unsafe divergence across ordered roots, dependencies, skips, parent fan-in, splitting, review, remediation, documentation, finalization, pauses, retries, and cleanup.
- [ ] #3 The cross-component matrix covers deterministic replay, repository ownership rejection and crash release, every intent and acknowledgement boundary, process and application restart, machine-reboot assumptions, host interruption, cancellation, complete and partial child creation, unknown writes, dirty unrelated changes, concrete overlap, corrupt history, no-progress, and orphaned private-bundle cleanup.
- [ ] #4 Full verification passes focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check, with any opt-in live host or model exercise separately authorized and reported.
- [ ] #5 The final evidence package maps every TASK-88 acceptance criterion to objective evidence, names unsupported guarantees and unresolved risks, confirms source and generated documentation synchronization, and recommends either owner cutover review or a bounded corrective task without weakening decision-1.
- [ ] #6 A visible sequential owner review decides whether shadow and crash evidence satisfy cutover prerequisites, whether compatibility and rollback policy remain acceptable, and whether to authorize creation of a separate cutover task; no approval is inferred from task completion.
- [ ] #7 Finalization records documentation drift, recommends milestone-level map-repo after the eventual TASK-88 cutover sequence rather than during this evidence task, and leaves TASK-88 open until cutover is separately resolved.
<!-- AC:END -->
