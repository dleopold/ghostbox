---
id: TASK-79
title: Install a managed global Ghostbox profile
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-25 14:49'
updated_date: '2026-08-09 20:54'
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
- [x] #1 A supported Ghostbox command installs complete managed Ghostbox agents, commands, skills, permission boundaries, and universal defaults into OpenCode global configuration locations without making Ghostbox the default agent
- [x] #2 Installation preserves unmanaged global files and unrelated configuration exactly, refuses ambiguous ownership or name conflicts, and reports actionable diagnostics
- [x] #3 The global profile has explicit managed ownership and version metadata supporting idempotent installation, conservative upgrades, and safe removal of only Ghostbox-owned artifacts
- [x] #4 Global installation never creates model-only or promptless Ghostbox agents, and representative Ghostbox agents retain their prompts, modes, visibility, permissions, and safety contracts
- [x] #5 Repository configuration overrides global settings according to verified current OpenCode precedence, and conflicting or incompatible states are surfaced accurately
- [x] #6 Repository-specific Backlog data, CodeGraph state, portable AGENTS.md project guidance, UI-check decisions, and project overrides are excluded from the global profile
- [x] #7 Ghostbox workflows remain inactive in ordinary repositories unless explicitly invoked, and non-Ghostbox project behavior is validated
- [x] #8 Users are told to restart OpenCode after global configuration-time changes
- [x] #9 Automated tests cover clean installation, existing user configuration, unmanaged collisions, idempotence, upgrade, removal, precedence, and non-Ghostbox isolation
- [x] #10 README and durable workflow context document the global-profile ownership, precedence, migration, and restart contracts
- [x] #11 Finalization includes a one-line documentation-drift note and recommends milestone-level /map-repo when appropriate
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Reconcile all eleven parent acceptance criteria against the five Done child tasks and current global-profile implementation, focused tests, README, and durable docs. 2. Run the focused global-profile suite plus check, typecheck, full tests with the established Node deprecation suppression, build, and diff/worktree validation; make no source changes unless integrated verification exposes a parent-scope defect. 3. Record parent-level validation and documentation-impact evidence, check only objectively proven criteria, then finalize TASK-79 with the milestone /map-repo recommendation.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Parent reconciliation preflight: ready; all five deterministic child tasks are Done, TASK-78 is Done, and the worktree was clean before validation. No additional source edit was required. Child evidence maps criteria #1/#3/#4/#6/#8 to TASK-79.1, #2/#5 to TASK-79.2, #7 to TASK-79.3, #9 to TASK-79.4, and #10/#11 to TASK-79.5. Current integrated verification passed: global-profile tests 27/27, pnpm check, pnpm typecheck, env NODE_OPTIONS=--no-deprecation pnpm test 798/798, pnpm build, and git diff --check. Documentation drift: no remaining durable drift after README, doc-3, and doc-4 synchronization; recommend milestone-level /map-repo after TASK-79 completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Finalized the managed user-level Ghostbox profile across all five child tasks. The shipped global-profile install/diagnose/remove lifecycle provides complete prompted workflows without a Ghostbox default, versioned hash-bound ownership, conservative collision/upgrade/removal safety, verified project-over-global diagnostics, bounded Plan/Build isolation, repository-specific exclusions, restart guidance, comprehensive regressions, and synchronized README/doc-3/doc-4 guidance. All eleven parent criteria reconcile to Done child evidence. Verified focused tests 27/27, full tests 798/798 with the established Node deprecation suppression, pnpm check, pnpm typecheck, pnpm build, and git diff --check. Documentation drift: none remaining; recommend milestone-level /map-repo.
<!-- SECTION:FINAL_SUMMARY:END -->
