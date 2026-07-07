---
id: TASK-31
title: 'Prompt diet: strip dead weight and enforce line budgets'
status: Done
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

Implemented on branch workflow/p2b-prompt-diet (stacked on workflow/p2a-relocation).

- Git-workflow block removed from gb-forbin-loop and all seven tactical workers (loop controller keeps a one-line no-commit/no-push rule); kept in icculus, forbin, scribe, gb-committer, gb-commit-pusher. Dropped the Backlog-docs commit-prefix bullet from icculus/forbin git blocks (scribe keeps it).
- backlog-guidance.ts: backlogCommandGuidance() replaced by single-line BACKLOG_COMMAND_HYGIENE_GUIDANCE; backlogContextGuidance() condensed to when-line + backlog-instructions pointer + CLI-unavailable fallback + never-hand-edit invariant + hygiene line. Duplicated command catalogs removed from forbin/icculus/scribe bodies (AGENTS.md managed block in agents.ts intentionally unchanged). Unused BACKLOG_SEARCH_GUIDANCE and BACKLOG_DOC_READ_GUIDANCE consts deleted.
- Model pins removed from forbin, icculus, scribe, gb-forbin-loop, gb-task-runner, gb-reviewer, gb-oracle, gb-builder, gb-tester; cheap-tier pins kept for gb-scout, gb-librarian, gb-committer, gb-commit-pusher. reasoningEffort/textVerbosity/steps retained.
- gb-scout steps 8 -> 12; ~30-line worker-prompt ceiling added to the delegation prompt contracts in both forbin and icculus.
- Body line budgets (lines after frontmatter) now test-enforced: forbin 79/80, icculus 79/80, gb-task-runner 25/40, scout 36/40, librarian 36/40, oracle 36/40, builder 35/40, tester 35/40. Deviation: gb-reviewer condensed to 51 with a 55 ceiling because reaching 40 would gut its tested severity/verdict/output contract; gb-forbin-loop (controller, not a tactical worker) at 78 with an 80 ceiling; scribe keeps its 230 whole-template ceiling pending TASK-33.
- Carry-over (a): taskPermissions({allow, ask}) builder added to permissions.ts; FORBIN_TASK_PERMISSIONS, TASK_RUNNER_TASK_PERMISSIONS, FORBIN_LOOP_TASK_PERMISSIONS, ICCULUS_TASK_PERMISSIONS, SCRIBE_TASK_PERMISSIONS all composed from it; NO_TASK_PERMISSIONS derives from taskPermissions().
- Carry-over (b): FORBIN_SUBAGENT_TEMPLATES shared array in test/init.test.ts now drives the default-deny, scope-discipline, and worker-structure safety tests, so new subagents fail closed.

Final summary: standing prompt weight cut by ~370 net lines across the 11 generated agents (525 deletions / 156 insertions in .opencode). Verification: pnpm check, pnpm typecheck, pnpm test (111 passed), pnpm build, scratch-repo gb init with per-file diff against the p2a baseline confirming only intended removals, and regenerated repo artifacts. Commit on workflow/p2b-prompt-diet.
<!-- SECTION:NOTES:END -->
