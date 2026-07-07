---
id: TASK-31
title: 'Prompt diet: strip dead weight and enforce line budgets'
status: In Progress
assignee:
  - '@claude'
created_date: '2026-07-07 04:11'
updated_date: '2026-07-07 05:35'
labels:
  - workflow
  - agents
dependencies:
  - TASK-29
  - TASK-30
references:
  - 'https://claude.ai/code/artifact/6d37f841-cdd5-4e60-8a7d-864c0282ac77'
priority: high
ordinal: 23000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Phase P2b of the 2026-07-06 workflow review plan. Subtract standing instructions that permissions or on-demand loading now cover, unpin primary models per decision D5, and tighten the test line ceilings to the D7 budgets. Suggested branch: workflow/p2b-prompt-diet.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The git-workflow block is removed from the seven tactical worker templates and kept only in icculus, forbin, scribe, gb-committer, and gb-commit-pusher.
- [x] #2 Backlog command permission hygiene collapses to a single line in backlog-guidance.ts: run backlog as one direct top-level command so the allow rule matches.
- [x] #3 Duplicated Backlog command catalogs are removed from agent bodies; the backlog instructions overview pointer and safety invariants (CLI-only writes, never hand-edit .backlog) remain.
- [x] #4 Primary and high-capability templates omit model: and inherit repo defaults; gb-scout, gb-librarian, gb-committer, and gb-commit-pusher keep explicit cheap-tier model pins.
- [x] #5 gb-scout steps raises from 8 to 12; the delegation prompt contract adds a ~30-line ceiling on worker prompts.
- [x] #6 Test line ceilings tighten to <=80 lines for primary agent bodies and <=40 for worker bodies, and pass.
- [x] #7 Verification: full suite plus scratch-repo gb init diffing each generated file to confirm only intended removals.
<!-- AC:END -->



## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Carry-over from the p0+p1 code review (2026-07-07): while in this task, also (a) add a taskPermissions({allow, ask}) builder to src/features/permissions.ts and compose all five hand-written task blocks from it (FORBIN_TASK_PERMISSIONS, TASK_RUNNER_TASK_PERMISSIONS, the inline gb-forbin-loop literal, icculus.ts, scribe.ts) to prevent allowlist drift and YAML-indent errors; (b) make the three safety test template lists (default-deny, scope-discipline, worker-structure) derive from one shared array so future subagents fail closed instead of shipping unchecked.
<!-- SECTION:NOTES:END -->
