---
id: TASK-47
title: Enforce direct UI checks in Forbin workers and loop control
status: In Progress
assignee: []
created_date: '2026-07-18 20:56'
updated_date: '2026-07-18 22:17'
labels:
  - workflow
  - forbin-loop
  - testing
  - frontend
  - agent-browser
dependencies:
  - TASK-43
references:
  - src/features/forbin.ts
  - src/features/agents.ts
  - test/init.test.ts
priority: high
ordinal: 35500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Wire the direct UI-check decision and reporting contract from TASK-43 into fresh gb-task-runner execution and the visible gb-forbin-loop controller. Required checks must run through the managed gb-ui-debug skill, preserve one-task scope and safety gates, block false finalization on failed or uncertain evidence, and drive existing serial stop and dependency-skip semantics. This task owns enforcement and propagation rather than the trigger decision model itself.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A fresh gb-task-runner worker can load and execute the managed gb-ui-debug skill while preserving one-task scope, approval gates, resource ownership, and cleanup responsibilities
- [x] #2 A failed expected outcome or material browser error prevents successful task finalization, while unavailable tooling or unsafe or ambiguous setup produces the appropriate blocked or unsafe terminal result
- [x] #3 The loop controller stops or propagates dependency skips according to existing terminal-state rules when a required UI check fails, blocks, or remains materially uncertain
- [x] #4 Worker and final summaries emit the TASK-43 decision and reporting contract, including status, paths exercised, concise evidence, and artifact locations without streaming browser scratch context
- [x] #5 Template tests cover worker skill access, required-check execution, failed and blocked propagation, explicit bypass handling, summary emission, and preservation of serial loop semantics
- [x] #6 Source templates, regenerated managed artifacts, README, AGENTS guidance, and relevant Backlog workflow documents consistently describe enforced direct-check behavior
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Reopen the reviewed direct-check enforcement contract and inspect cleanup/uncertainty wording. 2. Require successful owned-resource cleanup or a valid unowned/no-owned result before done, with a coherent failed mapping for cleanup failure and material uncertainty. 3. Regenerate managed worker/controller artifacts and add negative template assertions. 4. Run focused and normal verification, update finalization evidence, and return TASK-47 to Done.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Created as the second executable TASK-43 split slice. It consumes TASK-43 decision/report semantics and owns worker/controller enforcement and propagation.

Implemented required direct-check enforcement in worker and loop templates. Test disposition: update template regression coverage for skill loading, failed/blocked/uncertain finalization gates, serial propagation, bypasses, and summary fields; retained TASK-46 lifecycle fixture coverage. Verified pnpm vitest run test/init.test.ts (146 passed), pnpm vitest run test/agent-browser-workflow.test.ts (2 passed), pnpm check, pnpm typecheck, and pnpm test (148 passed). Direct UI decision for this task: not-warranted; workflow/template/docs change only, no user-visible route or interaction; no paths or artifacts; browser not launched.

Post-review correction: done now requires verified successful cleanup of every owned browser session/app resource, or an explicit valid no-owned-resource/unowned-reuse result. Cleanup failure, missing cleanup verification, and materially uncertain or missing direct-check evidence consistently return failed; unavailable prerequisites remain blocked and unsafe approval/setup remains unsafe. Test disposition: updated focused template assertions to prove cleanup failure and uncertainty cannot finalize done; retained lifecycle fixture coverage. Verified pnpm vitest run test/init.test.ts -t direct UI-check, pnpm test (148 passed), pnpm check, pnpm typecheck, and git diff --check.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Post-review correction complete: worker and loop contracts now require verified cleanup success for every owned browser/app resource or an explicit valid no-owned-resource/unowned-reuse result before done. Cleanup failure, missing cleanup proof, and materially uncertain/missing direct-check evidence consistently return failed; blocked and unsafe retain their states and serial stop/skip behavior. Updated generated artifacts and regressions; verified 148 tests, Biome, TypeScript, and diff hygiene.
<!-- SECTION:FINAL_SUMMARY:END -->
