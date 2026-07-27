---
id: TASK-88.12.5
title: Adopt bounded OpenCode patch compatibility for production-v2
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 22:00'
updated_date: '2026-07-27 22:02'
labels:
  - forbin
  - loop
  - controller
  - compatibility
dependencies:
  - TASK-88.12.3
references:
  - src/commands/opencode-production-worker-host.ts
  - src/commands/opencode-worker-host.ts
  - src/commands/forbin-shadow-integration.ts
  - src/commands/forbin-cutover-evidence.ts
  - test/opencode-production-worker-host.test.ts
  - test/forbin-shadow-integration.test.ts
  - test/forbin-cutover-evidence.test.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88.12
priority: high
type: task
ordinal: 138000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implement and verify the owner-selected production-v2 compatibility correction discovered during TASK-88.12.4 review: replace the current single tested-version gate with the bounded OpenCode release policy >=1.18.5 <1.19.0, including installed release 1.18.7, while retaining mandatory fail-closed compatibility evidence. OpenCode publishes no SemVer/API compatibility promise, so range membership is necessary but never sufficient: required health/version, gb-task-runner role, endpoint/response-shape, lifecycle, and durable-attestation checks must still pass, and any malformed, unavailable, stale, mismatched, or unsupported evidence blocks before worker dispatch. Preserve decision-1 authority, non-cutover routing, exact journal recovery, retention, and owner-only future-run rollback. Do not activate production-v2, weaken uncertainty handling, add capability-only acceptance, perform a live model/server exercise without separate current-user authorization, create a cutover task, or infer cutover approval. After implementation, refresh comparison/crash evidence and return TASK-88.12.4 to the remaining visible cutover-task-creation decision.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The production host compatibility policy accepts OpenCode releases >=1.18.5 and <1.19.0 only when every required compatibility check passes, including deterministic acceptance coverage for 1.18.5 and 1.18.7 and rejection coverage below the lower bound, at 1.19.0 or above, and for malformed versions
- [ ] #2 Range membership alone grants nothing: fresh non-mutating health/version, required gb-task-runner role, endpoint and response-shape, lifecycle-contract, and durable-attestation evidence is validated before dispatch, with unavailable, stale, changed, mismatched, or unsupported evidence failing closed
- [ ] #3 Compatibility results remain identity- and generation-bound, cannot dispatch, select transitions, consume authorization, write Backlog/Git/journals, approve rollback, or authorize cutover, and preserve outstanding-effect and uncertain-acknowledgement recovery stops
- [ ] #4 Read-only shadow comparison and the cutover evidence package bind the revised compatibility policy exactly, reject stale prior-policy evidence, and retain all unsupported live host/model, platform, reboot, cross-machine, and semantic-drift guarantees
- [ ] #5 Source templates, generated OpenCode artifacts, README, compact AGENTS guidance, doc-3, and doc-4 consistently describe the bounded range as a fail-closed owner-selected policy rather than an upstream compatibility guarantee
- [ ] #6 Focused compatibility, host, controller, shadow, crash-evidence, and synchronization tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass; any separately authorized live OpenCode 1.18.7 exercise is reported as optional distinct evidence
- [ ] #7 Finalization records the corrected compatibility evidence and residual semantic-drift risk, preserves future-run-only rollback, performs no cutover action, and returns TASK-88.12.4 to the still-unanswered separate cutover-task-creation owner decision
<!-- AC:END -->
