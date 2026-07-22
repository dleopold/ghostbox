---
id: TASK-64.2
title: managed-workflow
status: In Progress
assignee: []
created_date: '2026-07-22 21:42'
updated_date: '2026-07-22 22:22'
labels: []
dependencies:
  - TASK-63
  - TASK-64.1
parent_task_id: TASK-64
ordinal: 68000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Manifest child ID: managed-workflow
Root task ID: TASK-64
Immediate parent task ID: TASK-64

Outcome:
Update managed direct UI-check workflow instructions to require task-scoped scenarios, fresh and refreshed references, bounded diagnostics, and structured results instead of scratch summaries.

Mapped parent acceptance criteria: #1, #2, #7

Scope exclusions:
- Do not alter normal Forbin or loop terminal-state handling.
- Do not broaden browser execution beyond explicitly approved task inputs.

Verification expectations:
- Run managed-template and generated-artifact tests for scenario setup, reference freshness, outcome evaluation, diagnostics bounds, and handoff constraints.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Parent criterion #1
- [x] #2 Parent criterion #2
- [x] #3 Parent criterion #7
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Audit the committed managed UI-check template/artifact and focused assertions against the mapped criteria. 2. Complete only missing scenario, reference-freshness, bounded-diagnostic, and structured-handoff guidance. 3. Run focused managed-template/generated-artifact tests and static checks; record evidence and finalize only if all mapped criteria pass.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Audited the committed managed UI-check template and installed artifact. Updated the stale canonical-template assertions from the superseded free-form result summary to the validated v1 envelope and expanded terminal outcomes; scenario, fresh/refresh reference, bounded-diagnostic, and scratch-free handoff coverage remains focused. Test disposition: update, because existing regression assertions had to track the new structured handoff contract. Validation passed: pnpm vitest run test/init.test.ts (176/176), pnpm check, pnpm typecheck, and tracked/untracked whitespace checks. Review trigger evidence: generated managed workflow template/artifact surface (hard trigger); no direct UI check was requested or run.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Updated stale canonical UI-check template regressions to assert the validated v1 structured envelope and expanded terminal outcomes, preserving the committed task-scoped scenario, fresh-reference, bounded-diagnostic, and scratch-free handoff guidance. Verified with test/init.test.ts (176/176), pnpm check, pnpm typecheck, and whitespace checks; no direct UI check ran because this task requested template/artifact validation only.
<!-- SECTION:FINAL_SUMMARY:END -->
