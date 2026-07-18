---
id: TASK-43
title: Add Forbin-loop direct UI-check policy
status: To Do
assignee: []
created_date: '2026-07-18 20:46'
labels:
  - workflow
  - forbin-loop
  - testing
  - frontend
dependencies:
  - TASK-42
references:
  - src/features/forbin.ts
  - src/features/agents.ts
  - test/init.test.ts
priority: high
ordinal: 35000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Integrate the agent-browser direct-check workflow from TASK-42 into Forbin execution semantics. Normal single-task Forbin execution must remain browser-opt-in: it runs a direct UI check only when the user or assigned task explicitly requests browser/UI validation. In `/forbin-loop`, each task should receive a warranted UI-check decision and run a focused direct check before finalization when the task materially changes user-visible web interactions, routes, forms, responsive behavior, or visible state, unless queue or task instructions explicitly disable it. The policy must avoid browser work for unrelated backend, CLI, documentation, or internal refactor tasks and must make failed, blocked, or uncertain UI evidence visible to the loop controller instead of silently finalizing.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Normal single-task Forbin execution launches agent-browser checks only when the user request or assigned task explicitly requires browser or UI validation
- [ ] #2 `/forbin-loop` evaluates every runnable task against objective UI-check triggers and runs a focused check before finalization when the task materially affects user-visible web interactions, routes, forms, responsive behavior, or visible state
- [ ] #3 Queue-level or task-level instructions can explicitly disable automatic loop UI checks, and the resulting structured summary records that the check was intentionally skipped
- [ ] #4 Backend-only, CLI-only, documentation-only, test-only, and internal refactor tasks do not trigger browser checks unless their task instructions explicitly require one
- [ ] #5 The fresh `gb-task-runner` worker can load and execute the managed `gb-ui-debug` skill while preserving its one-task scope, safety gates, and cleanup responsibilities
- [ ] #6 A failed expected outcome or material browser error prevents successful finalization; unavailable tooling or unsafe/ambiguous setup produces the appropriate blocked or unsafe terminal result rather than a false pass
- [ ] #7 The loop controller stops or propagates dependency skips according to existing terminal-state rules when a required UI check fails, blocks, or remains materially uncertain
- [ ] #8 Worker and final summaries report whether a UI check was warranted, run, passed, failed, blocked, or explicitly skipped, plus paths exercised and concise evidence or artifact locations
- [ ] #9 Template tests cover single-task opt-in behavior, loop trigger and exclusion cases, explicit disablement, worker skill access, failure propagation, evidence reporting, and preservation of serial loop semantics
- [ ] #10 Source templates, regenerated managed artifacts, README/AGENTS guidance, and relevant Backlog workflow/glossary docs consistently describe the single-task and loop browser-check policies
<!-- AC:END -->
