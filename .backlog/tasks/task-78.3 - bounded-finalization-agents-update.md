---
id: TASK-78.3
title: bounded-finalization-agents-update
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-25 15:09'
updated_date: '2026-07-25 15:36'
labels: []
dependencies: []
parent_task_id: TASK-78
ordinal: 98000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Split manifest lineage: rootTaskId=TASK-78; immediateParentTaskId=TASK-78; splitDepth=1; manifestChildId=bounded-finalization-agents-update. Outcome: Constrain automatic task-finalization Scribe handoffs to the exact authorized factual AGENTS.md update without whole-file cleanup or restructuring. Exclusive parent criterion: 6. Scope exclusions: Do not implement normal explicit map-repo reconciliation. Do not change init migration behavior. Do not update README or durable workflow documentation. Verification: Run focused Forbin/Scribe finalization-boundary tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Automatic task-finalization Scribe handoffs may make only the exact bounded factual AGENTS.md update authorized by the current handoff and cannot perform unrelated whole-file cleanup or restructuring
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Preserve TASK-78.1/.2 changes while locating the Scribe final-phase handoff contract. 2. Constrain only automatic task-finalization AGENTS.md updates to exact factual requested output, explicitly excluding whole-file reconciliation and unrelated cleanup. 3. Add focused template assertions and run Scribe/Forbin regression and static verification.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Constrained final-phase Scribe handoffs to the exact AGENTS.md update named in requestedOutputs; automatic task-finalization handoffs now reject inexact factual scope and explicitly cannot invoke map-repo-style reconciliation, cleanup, restructuring, or unrelated edits. Added focused template contract coverage. Verification: pnpm vitest run test/init.test.ts (201 passed); pnpm typecheck; pnpm check; git diff --check. Coverage classification: update — extended existing generated Scribe-template contracts because this changes a finalization safety boundary.
<!-- SECTION:NOTES:END -->
