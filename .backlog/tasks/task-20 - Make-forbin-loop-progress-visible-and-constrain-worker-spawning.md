---
id: TASK-20
title: Make /forbin-loop progress visible and constrain worker spawning
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-03 20:46'
updated_date: '2026-07-03 20:59'
labels:
  - forbin
  - workflow
dependencies: []
references:
  - TASK-18
modified_files:
  - src/features/forbin.ts
  - test/init.test.ts
priority: high
ordinal: 12000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Improve /forbin-loop so users can see live loop progress and so the controller uses a supported worker invocation contract. The current command hides the controller behind subtask execution, and an observed loop attempted `opencode run --agent gb-task-runner`, which failed because `gb-task-runner` is configured as an opencode subagent rather than a directly runnable CLI agent. The outcome should preserve fresh one-task worker isolation while making queue progress visible and preventing unsupported CLI worker spawning or silent fallback behavior.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 /forbin-loop runs a user-visible loop controller, or an equivalent visible wrapper, so queue-level progress is visible from the parent session while the controller remains orchestration-only and does not implement code.
- [x] #2 The controller emits progress milestones for queue loading, dependency graph evaluation, starting each task, worker return status, skip propagation decisions, validation/finalization summaries, and the final loop report.
- [x] #3 Generated guidance forbids spawning `gb-task-runner` with `opencode run --agent gb-task-runner` unless a future verified CLI contract explicitly supports it.
- [x] #4 Worker spawning guidance directs the controller to use opencode task/subagent mechanisms for `gb-task-runner`, or an explicitly reported equivalent fresh one-task child context when that mechanism is unavailable.
- [x] #5 If the intended `gb-task-runner` invocation is unavailable, the controller pauses or reports a degraded fallback decision before continuing; it must not silently fall back to a primary `forbin` worker.
- [x] #6 Per-task worker guidance includes visible checkpoints for task load, preflight classification, implementation start, verification, finalization, and the required structured summary.
- [x] #7 Durable Backlog notes are used only for meaningful loop/task transitions such as loop start, task start/completion/block/skip, and final loop summary, not noisy internal scratch progress.
- [x] #8 Tests cover the /forbin-loop visibility contract, no unsupported CLI worker spawning, explicit fallback behavior, progress milestone guidance, and preservation of dependency skip propagation and single-task Forbin semantics.
- [x] #9 Verification includes the focused Forbin template tests and the normal project checks required for workflow template changes.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Update the /forbin-loop command/controller templates so the controller is user-visible while worker execution remains isolated.
2. Tighten controller guidance around supported worker invocation, explicitly forbidding unsupported `opencode run --agent gb-task-runner` spawning and requiring explicit degraded fallback reporting.
3. Add queue-level, worker-level, and durable Backlog progress guidance without streaming worker scratch context into the parent.
4. Update template tests for the visibility, spawning, fallback, and progress contracts.
5. Run focused Forbin tests and the relevant project verification commands.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. The task is bounded to generated Forbin workflow templates and template tests, with no broad subsystem redesign, dependency changes, or destructive operations. Planned scope remains src/features/forbin.ts and test/init.test.ts.

Implemented focused template updates in src/features/forbin.ts and test/init.test.ts. /forbin-loop now targets a primary/user-visible gb-forbin-loop controller with subtask: false, controller task permissions allow gb-task-runner and gb-reviewer while denying other task routes, progress milestones are documented, unsupported `opencode run --agent gb-task-runner` spawning is explicitly forbidden, fallback reporting is required, and worker checkpoints are documented. Focused verification passed: corepack pnpm vitest run test/init.test.ts -t "forbin".

Verification: initial corepack pnpm check failed on Biome formatting in test/init.test.ts; formatting was corrected. Final verification passed: corepack pnpm vitest run test/init.test.ts -t "forbin"; corepack pnpm check; corepack pnpm typecheck; corepack pnpm test. Note: pnpm was not available directly in PATH, so verification used corepack pnpm.

Final review: gb-reviewer returned pass with no must-fix or should-fix findings. Only nit was possible future test hardening for deny-all task permission and absence of hidden:true on gb-forbin-loop; not blocking. Documentation maintenance assessment completed using a Scribe-style read-only assessment because a dedicated Scribe subagent was not available in this tool list. Assessment: durable docs update is recommended for doc-3/doc-4 to capture new /forbin-loop visibility, progress, worker-spawning, fallback, and Backlog-note contracts; no decision record needed by default; no docs were written because explicit documentation-write approval was not requested in this pass.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented /forbin-loop visibility and worker-spawning guardrails. The generated loop controller is now a primary/user-visible orchestration agent, /forbin-loop sets subtask: false, and controller task permissions allow gb-task-runner/gb-reviewer while denying other task routes. Added progress milestone guidance, explicit prohibition on shelling out to `opencode run --agent gb-task-runner`, required explicit degraded fresh one-task fallback reporting, worker checkpoint guidance, and durable Backlog note boundaries. Expanded template tests for the visibility, spawning, fallback, progress, and worker checkpoint contracts while preserving dependency skip and single-task semantics. Verified with corepack pnpm vitest run test/init.test.ts -t "forbin", corepack pnpm check, corepack pnpm typecheck, and corepack pnpm test. gb-reviewer passed the diff. Documentation assessment recommends later doc-3/doc-4 updates if approved, but no docs were written in this pass.
<!-- SECTION:FINAL_SUMMARY:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Before finalization, ask Scribe to assess whether workflow docs or decisions need updates; write docs or decisions only with explicit approval.
<!-- DOD:END -->
