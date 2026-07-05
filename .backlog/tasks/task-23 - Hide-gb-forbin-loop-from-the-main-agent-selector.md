---
id: TASK-23
title: Hide gb-forbin-loop from the main agent selector
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-04 18:33'
updated_date: '2026-07-05 00:41'
labels:
  - forbin
  - workflow
  - opencode
dependencies: []
references:
  - TASK-20
documentation:
  - doc-3
  - doc-4
modified_files:
  - src/features/forbin.ts
  - test/init.test.ts
priority: high
ordinal: 15000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Make the generated `gb-forbin-loop` controller stop appearing as a selectable primary opencode agent while preserving visible `/forbin-loop` queue progress. Current behavior came from TASK-20, which changed the controller to `mode: primary` so loop progress was visible. opencode documentation indicates `hidden: true` is supported for subagents, while slash commands can target an agent and use `subtask: false` to avoid default subagent invocation. The likely fix is to generate `gb-forbin-loop` as a hidden subagent and keep `/forbin-loop` targeting it with `subtask: false`, but this must be empirically verified because the docs do not explicitly prove visible parent-session behavior for that combination.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `gb-forbin-loop` is generated as `mode: subagent` with `hidden: true`, so it is intended to stay out of the main agent selector and subagent autocomplete.
- [ ] #2 `/forbin-loop` continues to target `agent: gb-forbin-loop` with `subtask: false` so the command remains the explicit user entry point.
- [ ] #3 Generated guidance documents the hidden-controller contract: `gb-forbin-loop` is not for direct selection, and `/forbin-loop` must preserve visible queue-level progress.
- [ ] #4 Existing `/forbin-loop` progress milestone, worker-spawning, review-policy, dependency-skip, and single-task Forbin semantics are preserved.
- [ ] #5 Template tests cover the hidden subagent frontmatter, preservation of `subtask: false`, and the command-visible controller intent.
- [ ] #6 Runtime smoke testing after an opencode restart confirms `gb-forbin-loop` no longer appears in the main agent selector.
- [ ] #7 Runtime smoke testing confirms `/forbin-loop` still shows queue-level progress visibly in the parent/current session.
- [ ] #8 If the runtime smoke test shows opencode cannot support hidden command-targeted visible execution, the implementation stops and reports the limitation instead of shipping a degraded or silently hidden workflow.
- [ ] #9 Verification includes focused Forbin template tests and normal project checks for generated workflow changes.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Spike the opencode config behavior by changing `gb-forbin-loop` to a hidden subagent while keeping `/forbin-loop` at `subtask: false`; restart opencode and verify selector plus visible progress behavior.
2. If the spike passes, update `src/features/forbin.ts` templates to generate the hidden subagent controller and clarify command-visible guidance.
3. Update `test/init.test.ts` Forbin template assertions for hidden controller frontmatter and visible command intent.
4. Run focused Forbin tests and normal project checks.
5. Before finalization, ask Scribe to assess whether doc-3/doc-4 should be updated for the changed controller terminology.
<!-- SECTION:PLAN:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Scribe assesses whether durable workflow/glossary docs need updates before finalization; write docs or decisions only with explicit approval.
<!-- DOD:END -->
