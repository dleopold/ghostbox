---
id: TASK-18
title: Add dependency-aware Forbin loop mode
status: Done
assignee:
  - '@forbin'
created_date: '2026-07-02 23:05'
updated_date: '2026-07-03 02:31'
labels:
  - forbin
  - workflow
dependencies:
  - TASK-16
  - TASK-17
modified_files:
  - src/features/forbin.ts
  - src/features/agents.ts
  - test/init.test.ts
priority: high
ordinal: 10000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Add an explicit loop mode for executing multiple Backlog tasks with context hygiene. Loop mode should be separate from normal Forbin execution, use fresh per-task worker contexts, and propagate skips through downstream dependencies so dependent tasks are not attempted after an upstream skip or failure.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A managed /forbin-loop command is installed separately from /forbin and is the explicit entry point for multi-task execution.
- [x] #2 Loop orchestration uses a fresh focused task-runner subagent or equivalent fresh child context for each Backlog task, with only concise structured summaries returned to the controller.
- [x] #3 The loop controller reads task dependencies for the requested queue and skips downstream tasks when an upstream dependency is skipped, blocked, failed, or left unfinalized.
- [x] #4 Skip reports include the skipped task ID, the upstream cause, and whether the task can be retried after dependency completion or task subdivision.
- [x] #5 Loop mode stops or pauses on dirty worktree uncertainty, failed verification, ambiguous scope, dependency conflicts, or oversized tasks requiring split approval.
- [x] #6 Tests verify installation of the loop command/agent templates, subtask/fresh-context guidance, dependency skip propagation language, and single-task default preservation.
- [x] #7 Loop controller owns queue ordering, dependency graph evaluation, skip/pause decisions, worktree safety checks, and final loop reporting.
- [x] #8 Per-task worker owns exactly one Backlog task and returns a structured summary with task ID, terminal status, files changed, validation results, finalization status, dependency or split implications, risks, and follow-up.
- [x] #9 Controller checks worktree cleanliness or reports dirty-state uncertainty before each task and after each worker returns.
- [x] #10 Dependencies outside the requested queue are handled explicitly: proceed only when already Done; otherwise skip or pause with an explanation.
- [x] #11 Initial loop mode executes tasks serially; parallel waves are out of scope unless a future explicit opt-in task or mode is added.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add managed gb-forbin-loop controller, gb-task-runner worker, and /forbin-loop command templates to the Forbin installer.
2. Define controller responsibilities for queue ordering, dependency evaluation, skip propagation, worktree checks, serial execution, stop/pause gates, and final reports.
3. Define per-task worker responsibilities for exactly one Backlog task, preflight, finalization, and structured summaries.
4. Update AGENTS.md Forbin guidance to route explicit multi-task execution to /forbin-loop.
5. Add template installation and content tests, then run focused and integrated checks.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented explicit /forbin-loop support in src/features/forbin.ts with managed gb-forbin-loop controller, gb-task-runner worker, and forbin-loop command templates. The controller owns queue ordering, dependency graph evaluation, worktree checks, serial execution, stop/pause decisions, dependency skip propagation, outside-queue dependency handling, and final reporting. The worker owns exactly one task and returns the required structured summary. Updated src/features/agents.ts routing guidance and expanded test/init.test.ts installation/template assertions. Verification: corepack pnpm vitest run test/init.test.ts -t "forbin" passed (23 tests, 91 skipped).

Final validation: corepack pnpm check passed; corepack pnpm typecheck passed; corepack pnpm test passed (114 tests). Scribe-style assessment completed: durable workflow docs/decision updates are likely useful for explicit /forbin-loop semantics, controller/worker responsibilities, dependency skip propagation, and fresh per-task worker behavior, but not blocking finalization unless existing docs assert old behavior; no documentation writes performed because explicit approval was not requested in this implementation pass.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented explicit dependency-aware /forbin-loop mode. The Forbin installer now writes managed gb-forbin-loop controller, gb-task-runner worker, and forbin-loop command templates. The loop controller is serial by default, dependency-aware, worktree-conscious, and skip-propagating; the task runner executes exactly one task in a fresh focused context and returns a structured summary. AGENTS.md managed Forbin guidance source now routes explicit multi-task queues to /forbin-loop. Verified with focused forbin template tests plus corepack pnpm check, corepack pnpm typecheck, and corepack pnpm test.
<!-- SECTION:FINAL_SUMMARY:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Before finalization, ask Scribe to assess whether workflow docs or decisions need updates; write only with explicit approval.
- [x] #2 Record validation notes, changed files, and final summary before moving the task to Done.
<!-- DOD:END -->
