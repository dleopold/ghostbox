---
id: TASK-30
title: Relocate rare-path prompt content to on-demand locations
status: Done
assignee:
  - '@claude'
created_date: '2026-07-07 04:10'
updated_date: '2026-07-07 05:15'
labels:
  - workflow
  - agents
dependencies:
  - TASK-28
references:
  - 'https://claude.ai/code/artifact/6d37f841-cdd5-4e60-8a7d-864c0282ac77'
priority: high
ordinal: 22000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Phase P2a of the 2026-07-06 workflow review plan. Move rare-path sections out of always-loaded agent bodies into locations that load only when relevant, per opencode lazy loading. Suggested branch: workflow/p2a-relocation.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The interrogation-workflow section moves from icculusAgentTemplate() into interrogateCommandTemplate()'s body; icculus keeps a one-line pointer.
- [x] #2 Parallel-execution-wave rules move from forbinAgentTemplate() into a new managed lazy skill gb-parallel-waves (pattern per gb-ui-debug); forbin keeps a one-line pointer that waves require loading the skill.
- [x] #3 The review trigger model lives only in gbForbinLoopTemplate(); single-task forbin guidance reduces to asking the user before invoking gb-reviewer unless the task or user explicitly requires review.
- [x] #4 The new skill is installed by the forbin target, carries ghostbox.managed frontmatter, and is covered by structural install tests.
- [x] #5 Generated command/skill/agent diffs show relocation only, no meaning changes; focused template tests and full suite pass.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented on branch workflow/p2a-relocation (stacked on workflow/p1-task-permissions).

- Interrogation workflow moved from icculusAgentTemplate() into interrogateCommandTemplate() body; icculus keeps a one-line pointer in Intent routing. The "use only when invoked" bullet was folded into the pointer since the command body is inherently invocation-scoped.
- Parallel execution wave rules (plus the wave-specific delegation-prompt bullet) moved into new managed lazy skill gb-parallel-waves (pattern per gb-ui-debug), installed by the forbin target; forbin Execution loop keeps a one-line pointer requiring the skill.
- REVIEW_TRIGGER_GUIDANCE now renders only in gbForbinLoopTemplate(); forbin "Review before finalization" reduced to ask-the-user-first guidance (two bullets: ask/require + reviewer prompt contents).
- Structural tests updated: install coverage + managed frontmatter for the new skill, skill content/budget test, section lists adjusted, relocation asserted (interrogation section absent from agent, present in command).

Verification: pnpm check, pnpm typecheck, pnpm test (111 passed); regenerated .opencode via pnpm dev -- init icculus forbin and reviewed git diff — relocation-only changes plus the AC#3 review reduction.

Final summary: relocated interrogation workflow to /interrogate command body, parallel wave rules to gb-parallel-waves lazy skill, review triggers to loop controller only. Files: src/features/icculus.ts, src/features/forbin.ts, test/init.test.ts, README.md, regenerated .opencode artifacts. All 5 ACs verified; full suite green (111 tests). Commit 0cf33a9 (amended) on workflow/p2a-relocation.
<!-- SECTION:NOTES:END -->
