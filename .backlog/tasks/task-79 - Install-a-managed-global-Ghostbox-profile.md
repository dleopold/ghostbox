---
id: TASK-79
title: Install a managed global Ghostbox profile
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-25 14:49'
updated_date: '2026-08-09 20:52'
labels: []
dependencies:
  - TASK-78
ordinal: 93000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Provide a user-level Ghostbox profile under the supported global OpenCode configuration locations so complete Ghostbox agents, commands, skills, permission boundaries, and universal defaults no longer need to be copied into every repository. The profile is personal tooling: it must remain dormant unless a Ghostbox workflow is explicitly invoked, preserve existing user configuration, and distinguish globally owned artifacts from repository-specific state. This intentionally revisits the repository-local policy selected in TASK-38 now that complete global agents, rather than model-only promptless entries, are proposed. Existing unrelated worktree changes must be preserved.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A supported Ghostbox command installs complete managed Ghostbox agents, commands, skills, permission boundaries, and universal defaults into OpenCode global configuration locations without making Ghostbox the default agent
- [ ] #2 Installation preserves unmanaged global files and unrelated configuration exactly, refuses ambiguous ownership or name conflicts, and reports actionable diagnostics
- [ ] #3 The global profile has explicit managed ownership and version metadata supporting idempotent installation, conservative upgrades, and safe removal of only Ghostbox-owned artifacts
- [ ] #4 Global installation never creates model-only or promptless Ghostbox agents, and representative Ghostbox agents retain their prompts, modes, visibility, permissions, and safety contracts
- [ ] #5 Repository configuration overrides global settings according to verified current OpenCode precedence, and conflicting or incompatible states are surfaced accurately
- [ ] #6 Repository-specific Backlog data, CodeGraph state, portable AGENTS.md project guidance, UI-check decisions, and project overrides are excluded from the global profile
- [ ] #7 Ghostbox workflows remain inactive in ordinary repositories unless explicitly invoked, and non-Ghostbox project behavior is validated
- [ ] #8 Users are told to restart OpenCode after global configuration-time changes
- [ ] #9 Automated tests cover clean installation, existing user configuration, unmanaged collisions, idempotence, upgrade, removal, precedence, and non-Ghostbox isolation
- [ ] #10 README and durable workflow context document the global-profile ownership, precedence, migration, and restart contracts
- [ ] #11 Finalization includes a one-line documentation-drift note and recommends milestone-level /map-repo when appropriate
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Reconcile all eleven parent acceptance criteria against the five Done child tasks and current global-profile implementation, focused tests, README, and durable docs. 2. Run the focused global-profile suite plus check, typecheck, full tests with the established Node deprecation suppression, build, and diff/worktree validation; make no source changes unless integrated verification exposes a parent-scope defect. 3. Record parent-level validation and documentation-impact evidence, check only objectively proven criteria, then finalize TASK-79 with the milestone /map-repo recommendation.
<!-- SECTION:PLAN:END -->
