---
id: TASK-81
title: Add Ghostbox readiness checking and interactive project setup
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-25 14:50'
updated_date: '2026-08-10 00:39'
labels: []
dependencies:
  - TASK-80
ordinal: 95000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Give globally installed primary Ghostbox agents a sharp, read-only repository readiness probe and provide an approval-gated /gb-setup workflow for project enrollment. The diagnostic command owns state detection, /gb-setup owns interaction, and the existing gb init command remains the sole setup mutator. The new workflow must remain distinct from OpenCode /init, retired /init-gb or gb-init artifacts, and the documentation-only /map-repo workflow. Existing unrelated worktree changes must be preserved.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 gb start is strictly read-only and reports global profile compatibility, Git-root state, repository enrollment, and actionable Backlog or CodeGraph readiness without changing files, configuration, indexes, or Backlog state
- [ ] #2 Default gb start output is one concise line when ready and no more than three short lines when action is required, reporting only facts that affect the next action
- [ ] #3 gb start --json exposes a stable structured result for automation, while --verbose provides bounded diagnostics without turning the default output into an instruction dump
- [ ] #4 Optional unavailable features are omitted from normal output unless they violate an initialized repository expectation
- [ ] #5 Only global primary Ghostbox agents run the readiness check automatically; subagents, commands, and skills do not redundantly run it unless their explicit workflow requires fresh state
- [ ] #6 /gb-setup reuses gb start state, presents the proposed repository setup and target selection, and obtains explicit user approval before invoking gb init
- [ ] #7 /gb-setup suggests /map-repo after successful setup but never invokes it automatically
- [ ] #8 gb init remains the underlying mutating CLI, and no redundant gb setup CLI alias is introduced
- [ ] #9 The new /gb-setup meaning is environment setup and cannot be confused with or silently revive retired /init-gb, gb-init, or documentation-mapping semantics
- [ ] #10 Missing or incompatible gb, Backlog, CodeGraph, global profile, non-Git-root, partial initialization, and stale-version states produce concise actionable results and safe exit behavior
- [ ] #11 Automated tests cover ready, uninitialized, partial, unavailable, stale, malformed, and repeated setup states plus output budgets and approval boundaries
- [ ] #12 README, generated global artifacts, and durable workflow context document gb start, /gb-setup, and the separation from /map-repo
- [ ] #13 Finalization includes a one-line documentation-drift note and recommends milestone-level /map-repo when appropriate
<!-- AC:END -->
