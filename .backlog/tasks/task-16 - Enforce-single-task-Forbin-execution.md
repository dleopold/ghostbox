---
id: TASK-16
title: Enforce single-task Forbin execution
status: Done
assignee:
  - '@forbin'
created_date: '2026-07-02 23:04'
updated_date: '2026-07-03 02:31'
labels:
  - forbin
  - workflow
dependencies: []
modified_files:
  - src/features/forbin.ts
  - src/features/agents.ts
  - test/init.test.ts
priority: high
ordinal: 8000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Update the managed Forbin workflow so normal Forbin use executes exactly one Backlog task at a time. This must apply both when the user invokes /forbin and when they are already talking to the main Forbin agent directly. Scribe documentation approval during finalization must not be treated as permission to continue into another task.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Generated Forbin agent guidance says default/main Forbin execution handles one Backlog task, finalizes it, reports status, and stops.
- [x] #2 Guidance explicitly states that Scribe assessment or documentation-write approval does not authorize starting another task.
- [x] #3 The /forbin command remains single-task oriented and does not imply loop mode.
- [x] #4 Tests cover the generated template language for the single-task default and stop-after-finalization rule.
- [x] #5 Verification includes pnpm vitest run test/init.test.ts and any narrower checks needed for changed templates.
- [x] #6 Generated guidance defines terminal task result states for normal Forbin execution: done, blocked, failed, needs-split, and unsafe.
- [x] #7 After reporting a terminal state, normal Forbin stops; starting another task requires an explicit new user request or the explicit /forbin-loop workflow.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add explicit single-task default and terminal-state guidance to the Forbin agent template.
2. Update the /forbin command prompt and AGENTS.md Forbin guidance to preserve single-task semantics.
3. Add template tests covering stop-after-finalization, Scribe approval boundary, and terminal states.
4. Run focused init template tests and record results.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented single-task Forbin guidance in src/features/forbin.ts and src/features/agents.ts, updated /forbin command prompt, and added focused template assertions in test/init.test.ts. Verification: initial pnpm command was unavailable in PATH; corepack pnpm vitest run test/init.test.ts -t "forbin" passed (21 tests, 91 skipped).

Final validation: corepack pnpm check passed; corepack pnpm typecheck passed; corepack pnpm test passed (114 tests). Scribe-style assessment completed: durable workflow docs/decision updates are likely useful for Forbin semantics and /forbin-loop, but not blocking finalization unless existing docs assert old behavior; no documentation writes performed because explicit approval was not requested in this implementation pass.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented single-task Forbin semantics for normal/main execution. The generated Forbin agent now works one assigned task, reports a terminal state, and stops; /forbin command text is single-task; Scribe documentation approval is explicitly scoped to current-task documentation maintenance. AGENTS.md managed Forbin guidance source now reflects the single-task default. Verified with focused forbin template tests plus corepack pnpm check, corepack pnpm typecheck, and corepack pnpm test.
<!-- SECTION:FINAL_SUMMARY:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Before finalization, ask Scribe to assess whether workflow docs or decisions need updates; write only with explicit approval.
- [x] #2 Record validation notes, changed files, and final summary before moving the task to Done.
<!-- DOD:END -->
