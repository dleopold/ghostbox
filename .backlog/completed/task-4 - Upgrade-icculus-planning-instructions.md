---
id: TASK-4
title: Upgrade icculus planning instructions
status: Done
assignee:
  - '@opencode'
created_date: '2026-06-29 20:46'
updated_date: '2026-06-29 20:48'
labels: []
dependencies: []
modified_files:
  - src/features/icculus.ts
  - test/init.test.ts
ordinal: 4000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Refine the Ghostbox icculus agent so it remains Backlog-native while borrowing the strongest planning mechanics from Prometheus: lightweight exploration, clear/unclear routing, scoped approval gates, stronger verification criteria, and explicit forbin handoff.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 icculus instructions require lightweight exploration before task creation and CodeGraph-first behavior when available
- [x] #2 icculus distinguishes CLEAR and UNCLEAR planning requests and handles each with appropriate questioning or default adoption
- [x] #3 icculus creates single obvious tasks directly after search and brief, but waits for approval before ambiguous or multi-task plans
- [x] #4 icculus task quality rules require agent-executable verification where possible and preserve the no-implementation boundary
- [x] #5 Tests cover the new icculus planning, approval, verification, and forbin handoff instructions
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Inspect the current icculus template and tests. 2. Update icculus instructions with lightweight exploration, CLEAR/UNCLEAR routing, scoped approval gates, verification quality rules, and forbin handoff. 3. Add template assertions for the new behavior. 4. Run format, tests, typecheck, check, build, and sync CodeGraph. 5. Finalize the Backlog task.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Updated icculus to require lightweight exploration and CodeGraph-first behavior when available; added CLEAR/UNCLEAR routing; added scoped approval gate semantics; strengthened task quality requirements around agent-executable verification and assumptions; clarified handoff to forbin or normal build workflow. Added template tests for exploration, routing, approval, verification, and forbin handoff. Verification passed: corepack pnpm format, corepack pnpm test, corepack pnpm typecheck, corepack pnpm check, corepack pnpm build, codegraph sync.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Upgraded icculus instructions while keeping the workflow Backlog-native. The template now borrows selected Prometheus planning mechanics without adding .omo artifacts: lightweight exploration, CLEAR/UNCLEAR routing, scoped approval gates, stronger verification criteria, and explicit forbin handoff. Tests were added and the full verification pipeline passed.
<!-- SECTION:FINAL_SUMMARY:END -->
