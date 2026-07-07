---
id: TASK-30
title: Relocate rare-path prompt content to on-demand locations
status: In Progress
assignee:
  - '@claude'
created_date: '2026-07-07 04:10'
updated_date: '2026-07-07 05:04'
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
- [ ] #1 The interrogation-workflow section moves from icculusAgentTemplate() into interrogateCommandTemplate()'s body; icculus keeps a one-line pointer.
- [ ] #2 Parallel-execution-wave rules move from forbinAgentTemplate() into a new managed lazy skill gb-parallel-waves (pattern per gb-ui-debug); forbin keeps a one-line pointer that waves require loading the skill.
- [ ] #3 The review trigger model lives only in gbForbinLoopTemplate(); single-task forbin guidance reduces to asking the user before invoking gb-reviewer unless the task or user explicitly requires review.
- [ ] #4 The new skill is installed by the forbin target, carries ghostbox.managed frontmatter, and is covered by structural install tests.
- [ ] #5 Generated command/skill/agent diffs show relocation only, no meaning changes; focused template tests and full suite pass.
<!-- AC:END -->
