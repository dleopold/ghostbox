---
id: TASK-78.1
title: init-operational-retirement
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-25 15:08'
updated_date: '2026-07-25 15:18'
labels: []
dependencies: []
parent_task_id: TASK-78
ordinal: 96000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Split manifest lineage: rootTaskId=TASK-78; immediateParentTaskId=TASK-78; splitDepth=1; manifestChildId=init-operational-retirement. Outcome: Stop init from adding retired Backlog, Forbin, and Scribe operational AGENTS.md blocks; safely remove only exact retired managed blocks and migrate useful repo-native project guidance. Exclusive parent criteria: 1, 2. Scope exclusions: Do not implement map-repo whole-file reconciliation. Do not change finalization handoff policy. Do not update README or durable workflow documentation. Verification: Run focused init guidance migration and idempotence tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 New initialization does not add Ghostbox Backlog, Forbin, or Scribe operational blocks to root AGENTS.md
- [x] #2 Rerunning initialization removes only exact retired Ghostbox-managed operational blocks and safely migrates useful repo-native content from the former managed project block into the shared document
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Replace retired Backlog, Forbin, and Scribe root AGENTS.md injection with exact-block retirement while retaining project-native guidance migration. 2. Add focused absent/existing/mixed-content and repeated-init coverage. 3. Run focused migration/idempotence verification.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Retired selected Ghostbox Backlog/Forbin/Scribe (including legacy steward) AGENTS blocks, unwraps the former project block, and preserves foreign/default guidance. Verified: pnpm vitest run test/init.test.ts (200 passed); pnpm typecheck; pnpm check.

Final validation: pnpm vitest run test/init.test.ts (200 passed); pnpm typecheck, pnpm check, and git diff --check passed. Documentation drift: no durable drift; source-generated sync is implementation-owned. Recommend milestone-level /map-repo after TASK-78 completes.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Retired selected Ghostbox operational AGENTS.md blocks while preserving native and foreign content; verified focused init coverage (200 passed), typecheck, Biome check, and diff check.
<!-- SECTION:FINAL_SUMMARY:END -->
