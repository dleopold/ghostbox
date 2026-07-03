---
id: TASK-17
title: Add Forbin task-size preflight and split policy
status: Done
assignee:
  - '@forbin'
created_date: '2026-07-02 23:04'
updated_date: '2026-07-03 02:31'
labels:
  - forbin
  - workflow
dependencies:
  - TASK-16
modified_files:
  - src/features/forbin.ts
  - test/init.test.ts
priority: high
ordinal: 9000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Add a preflight policy to Forbin task execution that keeps each implementation pass bounded. Forbin may subdivide a task into internal execution slices for planning and notes, but it must detect oversized or ambiguous tasks before implementation and propose Backlog subdivision instead of silently widening scope.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Forbin guidance defines a preflight classification such as ready, needs-split, blocked, or unsafe before implementation starts.
- [x] #2 Internal execution slices are allowed without creating Backlog tasks when they stay within one focused task and one implementation context.
- [x] #3 Oversized, ambiguous, or multi-subsystem work is not implemented immediately; Forbin reports why it needs splitting and asks for approval before creating or changing Backlog tasks.
- [x] #4 Any explicit auto-split behavior is opt-in and cannot silently create and execute new Backlog tasks without an approved mode or follow-up user approval.
- [x] #5 The preflight policy applies to normal single-task Forbin execution and to any loop task runner introduced later.
- [x] #6 Tests cover the generated guidance for internal slices, oversized-task skip/propose-split behavior, and opt-in Backlog task creation.
- [x] #7 Preflight classification occurs before implementation file edits begin.
- [x] #8 Classification semantics are explicit: ready may proceed to implementation; needs-split, blocked, and unsafe do not proceed to implementation in that pass.
- [x] #9 In loop mode, needs-split is terminal for that task and participates in downstream dependency skip propagation.
- [x] #10 If an auto-split mode is later supported, the default behavior is to propose or create split tasks and then stop; executing newly generated tasks requires an explicit split-and-run style approval.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add a task-size preflight section to the Forbin template before implementation guidance.
2. Define ready, needs-split, blocked, and unsafe semantics, including pre-edit classification and non-implementation states.
3. Document internal execution slices, split approval, loop skip propagation, and split-and-run boundary.
4. Add focused tests for the new guidance and run template checks.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented task-size preflight guidance in src/features/forbin.ts, including pre-edit classification, ready/needs-split/blocked/unsafe semantics, internal slice rules, opt-in auto-split boundary, split-and-run approval boundary, and loop-mode skip propagation for needs-split. Added focused assertions in test/init.test.ts. Verification: corepack pnpm vitest run test/init.test.ts -t "forbin" passed (22 tests, 91 skipped).

Final validation: corepack pnpm check passed; corepack pnpm typecheck passed; corepack pnpm test passed (114 tests). Scribe-style assessment completed: durable workflow docs/decision updates are likely useful for the task-size preflight, needs-split terminal behavior, and split-and-run boundary, but not blocking finalization unless existing docs assert old behavior; no documentation writes performed because explicit approval was not requested in this implementation pass.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented Forbin task-size preflight policy. The generated Forbin guidance now classifies tasks before implementation edits as ready, needs-split, blocked, or unsafe; keeps internal execution slices within a focused task; requires approval before Backlog subdivision; and defines opt-in auto-split/split-and-run boundaries, including needs-split downstream skip propagation for loop mode. Verified with focused forbin template tests plus corepack pnpm check, corepack pnpm typecheck, and corepack pnpm test.
<!-- SECTION:FINAL_SUMMARY:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Before finalization, ask Scribe to assess whether workflow docs or decisions need updates; write only with explicit approval.
- [x] #2 Record validation notes, changed files, and final summary before moving the task to Done.
<!-- DOD:END -->
