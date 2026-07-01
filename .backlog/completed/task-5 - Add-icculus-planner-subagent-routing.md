---
id: TASK-5
title: Add icculus planner subagent routing
status: Done
assignee:
  - '@opencode'
created_date: '2026-06-29 21:58'
updated_date: '2026-06-29 22:01'
labels: []
dependencies: []
modified_files:
  - src/features/icculus.ts
  - test/init.test.ts
ordinal: 5000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Document which Ghostbox subagents icculus may use during planning, and keep the boundary clear between planning support and forbin execution work.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 icculus instructions list planning-appropriate subagents and when to use gb-scout, gb-librarian, and gb-oracle
- [x] #2 icculus instructions explicitly keep gb-builder, gb-tester, and gb-ui-debug out of normal planning except for read-only planning advice when appropriate
- [x] #3 Tests assert the planner routing guidance is present in the managed icculus template
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Update the managed icculus agent template with a planner subagent routing section. 2. Add tests asserting the routing guidance and execution boundary. 3. Run format, test, typecheck, check, build, and CodeGraph sync. 4. Finalize the Backlog task.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added planner subagent routing to icculus: gb-scout for read-only codebase exploration, gb-librarian for docs/API/framework research, gb-oracle for high-risk plan review, and explicit boundaries keeping gb-builder, gb-tester, and gb-ui-debug out of normal planning except read-only planning advice when necessary. Added template test coverage. Verification passed: corepack pnpm format, test, typecheck, check, build, and codegraph sync.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
icculus now documents which Ghostbox subagents may support planning and preserves the boundary that implementation/debugging belongs to forbin. Tests cover the managed template guidance and all verification passed.
<!-- SECTION:FINAL_SUMMARY:END -->
