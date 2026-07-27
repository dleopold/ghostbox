---
id: TASK-88.10.1
title: Add durable independent-review evidence custody
status: In Progress
assignee: []
created_date: '2026-07-27 03:42'
updated_date: '2026-07-27 03:51'
labels:
  - forbin
  - loop
  - controller
  - review
dependencies: []
references:
  - src/commands/forbin-production-run-protocol.ts
  - src/commands/forbin-production-controller.ts
  - src/commands/opencode-production-worker-host.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88.10
priority: high
type: enhancement
ordinal: 127000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Make each post-implementation or post-fan-in review a fresh independent runtime-owned phase whose request and result are durably bound to the exact run, generation, task, review pass, repository observation, and implementation evidence. Reject stale, malformed, mismatched, or self-review evidence before it can authorize remediation or progression. Preserve serial execution, current review-mode owner gates, Backlog and Git authority, and the no-cutover boundary.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Each review launch uses one fresh independent reviewer and records exact run, generation, task, review-pass, repository-observation, implementation-evidence, and reviewer-identity bindings
- [ ] #2 Review results are accepted only when they match the active request and reviewer independence requirements; stale, malformed, mismatched, replayed, or self-review evidence fails closed
- [ ] #3 Clean review, must-fix review, reviewer failure, stale evidence, replay, self-review, and crash/restart boundaries have focused protocol and controller regression coverage
- [ ] #4 Review-mode owner gates and serial worker guarantees remain intact without granting reviewers transition authority
- [ ] #5 Required focused checks pass and finalization records one-line documentation drift while deferring map-repo until TASK-88
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Trace the production review request/result and replay protocol across controller, host, and focused tests. 2. Add exact generation, pass, repository-observation, implementation-evidence, and independent-reviewer custody plus fail-closed validation. 3. Exercise clean, findings, reviewer failure, stale/replayed/self-review, and restart boundaries with focused protocol/controller tests.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented durable review request/result custody: launch intents now bind run, generation, task, pass, worktree observation, implementation evidence, and source worker identity; review results bind the retained request and a fresh non-self reviewer identity. Replay rejects stale/self/malformed review evidence before progression. Added protocol/controller regression coverage; pnpm check, pnpm typecheck, focused 66/66 tests, and git diff --check pass. Coverage: add—new durable state and fail-closed branches require regression tests.
<!-- SECTION:NOTES:END -->
