---
id: TASK-80
title: Migrate project setup and model policy to the global profile
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-25 14:50'
updated_date: '2026-08-10 00:25'
labels: []
dependencies:
  - TASK-78
  - TASK-79
ordinal: 94000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Reduce gb init to repository-specific enrollment and feature state after the managed global Ghostbox profile exists. Stop copying globally owned workflow artifacts and default model policy into each project while preserving conservative migration for existing installations. Global Ghostbox model defaults become the inherited baseline; gb model continues to support explicit repository-visible overrides in .opencode/opencode.json and session-only selections. Existing unrelated worktree changes must be preserved.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 gb init installs or updates only repository-specific Ghostbox state and does not copy agents, commands, skills, permissions, or universal defaults owned by the global profile
- [x] #2 Existing project-local managed workflow artifacts are migrated or retired conservatively while unmanaged and foreign-managed files are preserved exactly
- [x] #3 Global Ghostbox model and variant policy supplies inherited defaults for complete globally installed agents
- [x] #4 gb model set continues to create only repository-visible model or variant overrides in .opencode/opencode.json while preserving unrelated project configuration
- [x] #5 gb model unset removes only the repository override and exposes the inherited global Ghostbox default
- [x] #6 Session-only model selection remains non-persistent and takes precedence for the active session without changing global or repository configuration
- [x] #7 gb model list and the TUI accurately distinguish effective model, global source, repository override, session override where observable, and restart requirements
- [x] #8 Initialization and migration remain Git-root guarded, idempotent, conservative, and compatible with selected optional targets such as Backlog and CodeGraph
- [x] #9 Automated tests cover fresh repositories, legacy project installations, partial target selections, model precedence, set and unset behavior, config preservation, and repeated initialization
- [x] #10 README, affected generated artifacts, and durable workflow context are reconciled with the global-profile and repository-enrollment contract
- [x] #11 Finalization includes a one-line documentation-drift note and recommends milestone-level /map-repo when appropriate
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Complete TASK-80.1 to reduce gb init to repository-specific enrollment and conservatively retire project-local copies of globally owned workflows. 2. Complete TASK-80.2 to move approved Ghostbox model and variant defaults into managed global-profile ownership while preserving repository set/unset overrides and configuration. 3. Complete TASK-80.3 to reconcile list/TUI source display with native non-persistent session selection only where supported explicit runtime evidence exists, without restoring retired Ghostbox session overrides. 4. Reconcile parent acceptance criteria against child evidence, run integrated check/typecheck/test/build and diff validation, classify documentation impact, and finalize TASK-80.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preparation preflight: dependencies TASK-78 and TASK-79 are Done; worktree is clean; TASK-80 is classified needs-split before implementation. Current behavior still duplicates globally owned workflows through gb init, applies repository-local model policy, lacks a unified conservative migration inventory, and has incomplete global-config/source resolution. The task spans init/migration, global-profile ownership, model CLI/TUI, tests, README, and durable docs across more than a dozen primary files. Material ambiguity: criterion #6 requires session-only precedence while TASK-77 retired Ghostbox session overrides as unsupported; current official OpenCode APIs expose active message model only with an explicit server/session and do not expose reliable global/project/session provenance or variant provenance. Proposed bounded decomposition pending owner approval: (1) repository enrollment and conservative local-artifact retirement; (2) global model-policy ownership plus repository set/unset/config preservation; (3) supported session observability and list/TUI source presentation after resolving criterion #6; then parent integration, documentation, and full verification. No implementation files changed and no tests were run during preparation.

Parent reconciliation preflight: ready. TASK-78, TASK-79, and child tasks TASK-80.1 through TASK-80.3 are Done with checked criteria and final summaries. The existing worktree changes are the expected uncommitted combined TASK-80 implementation; no additional source edit or scope expansion is planned. Parent evidence mapping: criteria #1/#2/#8 to TASK-80.1; #3/#4/#5 to TASK-80.2; #6/#7 to TASK-80.3; #9 to integrated child regression coverage; #10/#11 to the synchronized README, removed generated local artifacts, AGENTS.md, doc-1/doc-3/doc-4, and child documentation notes. Reconciliation coverage choice: none—existing focused and integrated suites cover the completed implementation, so fresh parent-level check/typecheck/full-test/build/diff validation is sufficient.

Parent integrated validation passed with all dependencies and three child tasks Done: pnpm check; pnpm typecheck; env NODE_OPTIONS=--no-deprecation pnpm test (814/814); pnpm build; git diff --check. No parent-level implementation change was needed. All eleven acceptance criteria reconcile to checked child evidence and the fresh integrated suite. Documentation drift: no remaining durable drift after child synchronization of README, generated-artifact retirement, AGENTS.md, doc-1, doc-3, and doc-4; recommend milestone-level /map-repo now that TASK-80 is complete.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Completed the migration from project-local reusable workflows and model defaults to conservative repository enrollment plus an ownership-safe managed global profile. gb init now retires only verified managed local artifacts while preserving unmanaged state; complete globally installed agents inherit approved model/variant defaults; repository overrides remain isolated in .opencode/opencode.json; and paired explicit server/session inputs can report read-only native session evidence without restoring Ghostbox overrides or ambient discovery. All three child tasks and parent dependencies are Done. Verified with pnpm check, pnpm typecheck, full tests 814/814, pnpm build, and git diff --check. Documentation drift: none remains after README, generated-artifact, AGENTS.md, doc-1, doc-3, and doc-4 reconciliation; milestone-level /map-repo is recommended.
<!-- SECTION:FINAL_SUMMARY:END -->
