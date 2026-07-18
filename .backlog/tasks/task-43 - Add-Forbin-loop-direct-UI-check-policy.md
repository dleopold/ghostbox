---
id: TASK-43
title: Define Forbin direct UI-check decisions and reporting
status: In Progress
assignee: []
created_date: '2026-07-18 20:46'
updated_date: '2026-07-18 22:04'
labels:
  - workflow
  - forbin-loop
  - testing
  - frontend
dependencies:
  - TASK-46
references:
  - src/features/forbin.ts
  - src/features/agents.ts
  - test/init.test.ts
priority: high
ordinal: 35000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Define when normal single-task Forbin and the explicit forbin-loop should request the managed direct UI-check workflow delivered by TASK-42 through TASK-46. Normal execution remains explicitly opt-in; loop execution uses objective user-visible web-change triggers, exclusions, and explicit disablement. This slice owns the decision model and structured reporting meanings. Worker execution, finalization gating, and dependency-skip enforcement are deferred to TASK-47.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Normal single-task Forbin requests a direct UI check only when the user request or assigned task explicitly requires browser or UI validation
- [x] #2 Forbin-loop evaluates every runnable task against objective triggers for material changes to user-visible web interactions, routes, forms, responsive behavior, or visible state
- [x] #3 Queue-level or task-level instructions can explicitly disable automatic loop UI checks, and the decision summary records that the check was intentionally skipped
- [x] #4 Backend-only, CLI-only, documentation-only, test-only, and internal refactor tasks are classified as not warranting a browser check unless their instructions explicitly require one
- [x] #5 The policy defines structured decision and reporting states that distinguish warranted, not warranted, and explicitly skipped checks and specify the paths and evidence fields required after execution
- [x] #6 Template tests cover single-task opt-in, loop trigger and exclusion cases, explicit disablement, decision consistency, structured reporting, and preservation of serial queue semantics
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add explicit normal single-task opt-in and loop-only objective UI-check decision/reporting policy to managed Forbin templates, preserving serial controller semantics and excluding TASK-44/47 enforcement. 2. Align the managed AGENTS Forbin summary with the policy. 3. Add focused template assertions for opt-in, triggers/exclusions, disablement, structured reporting, and serial preservation; run focused tests and checks.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight reassessment: split approved. This task now owns only trigger decisions and report semantics; TASK-47 owns worker/controller enforcement.

Preflight: ready (bounded generated-template policy and focused assertions; existing approved split preserves TASK-47 enforcement). Implemented normal explicit opt-in plus loop decision/reporting states, triggers, exclusions, disablement, and serial preservation. Test disposition: update — expanded template assertions for all policy branches.

Validation passed: pnpm vitest run test/init.test.ts (145 tests), pnpm check, pnpm typecheck, and pnpm test (147 tests).
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Defined normal explicit UI-check opt-in and loop warranted/not-warranted/explicitly-skipped decisions with trigger, exclusion, disablement, serial, and evidence reporting rules. Synced managed templates and AGENTS guidance; verified focused and full tests, Biome, and TypeScript.
<!-- SECTION:FINAL_SUMMARY:END -->
