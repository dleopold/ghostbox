---
id: TASK-6
title: Strengthen Ghostbox subagent templates
status: Done
assignee:
  - '@opencode'
created_date: '2026-06-29 22:43'
updated_date: '2026-06-29 22:50'
labels: []
dependencies: []
modified_files:
  - src/features/forbin.ts
  - src/features/icculus.ts
  - test/init.test.ts
ordinal: 6000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Expand Ghostbox gb-* subagent and gb-ui-debug templates with clear use/avoid guidance, output contracts, evidence expectations, verification rules, and delegation boundaries. gb-oracle should cover both technical-advisor and pre-planning critique roles.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 gb-scout, gb-librarian, gb-oracle, gb-builder, and gb-tester templates include use/avoid guidance and concrete output expectations
- [x] #2 gb-oracle explicitly covers high-risk technical advice and Metis-style pre-planning critique without becoming an implementation agent
- [x] #3 gb-builder and gb-tester preserve focused execution/test boundaries and include verification expectations
- [x] #4 gb-ui-debug remains opt-in and includes browser-debug evidence expectations
- [x] #5 forbin and icculus include a concise delegation prompt contract for subagent use
- [x] #6 Tests assert the strengthened template guidance is present
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Update forbin and icculus delegation guidance with a concise subagent prompt contract. 2. Expand gb-scout, gb-librarian, gb-oracle, gb-builder, gb-tester, and gb-ui-debug templates with use/avoid rules, required behavior, output contracts, and verification/evidence expectations. 3. Add tests that assert the strengthened instructions and boundaries. 4. Run format, test, typecheck, check, build, and CodeGraph sync. 5. Finalize the Backlog task.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Expanded gb-scout, gb-librarian, gb-oracle, gb-builder, gb-tester, and gb-ui-debug templates with use/avoid guidance, required behavior, output contracts, evidence expectations, and clear boundaries. gb-oracle now covers both senior technical advice and Metis-style pre-planning critique while remaining read-only. Added forbin and icculus delegation prompt contracts. Added template tests for all strengthened guidance. Verification passed: corepack pnpm format, test, typecheck, check, build, and codegraph sync.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Strengthened Ghostbox subagent templates and orchestration guidance. The gb-* agents now have explicit use/avoid rules, required behavior, output formats, and verification/evidence expectations; gb-oracle covers technical advice plus pre-planning critique; gb-ui-debug remains opt-in. Tests assert the new contracts and all verification passed.
<!-- SECTION:FINAL_SUMMARY:END -->
