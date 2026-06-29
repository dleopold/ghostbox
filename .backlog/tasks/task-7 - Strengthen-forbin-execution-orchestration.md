---
id: TASK-7
title: Strengthen forbin execution orchestration
status: Done
assignee:
  - '@opencode'
created_date: '2026-06-29 22:57'
updated_date: '2026-06-29 23:02'
labels: []
dependencies: []
modified_files:
  - src/features/forbin.ts
  - test/init.test.ts
ordinal: 7000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Review oh-my-openagent execution orchestrator patterns and refine Ghostbox forbin so it coordinates Backlog task execution with stronger state discipline, delegation verification, wisdom capture, and finalization rules while staying simpler and Backlog-native.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 forbin instructions reflect useful execution-orchestrator lessons from oh-my-openagent without adopting .omo plan/notepad artifacts
- [x] #2 forbin records execution learnings, decisions, issues, and verification results through Backlog task notes/final summary rather than unmanaged files
- [x] #3 forbin verifies subagent outputs before accepting them and keeps the Backlog task plan of record updated
- [x] #4 forbin includes clear loop and stop rules for task execution, acceptance criteria, finalization, and scope conflicts
- [x] #5 Tests assert the strengthened forbin orchestration guidance is present
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Review current forbin instructions and tests. 2. Compare against oh-my-openagent Atlas/Sisyphus/Hephaestus orchestration patterns. 3. Add Backlog-native execution loop, wisdom capture, verification, and stop rules to forbin. 4. Add tests for the strengthened guidance. 5. Run format, test, typecheck, check, build, CodeGraph sync, and finalize.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented Backlog-native forbin execution orchestration guidance: focused one-slice loop, Backlog notes/final summary as durable execution memory, worker-output verification, scope/conflict stop rules, and acceptance-criteria finalization discipline. Verification passed: corepack pnpm format; corepack pnpm test; corepack pnpm typecheck; corepack pnpm check; corepack pnpm build; codegraph sync.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Strengthened forbin's generated agent instructions with Backlog-native execution loop, learning capture, subagent verification, and stop/finalization rules. Added tests asserting the new orchestration guidance. Verified with format, tests, typecheck, Biome check, build, and CodeGraph sync.
<!-- SECTION:FINAL_SUMMARY:END -->
