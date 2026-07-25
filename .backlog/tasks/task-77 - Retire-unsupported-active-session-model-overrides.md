---
id: TASK-77
title: Retire unsupported active-session model overrides
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-25 02:02'
updated_date: '2026-07-25 02:13'
labels: []
dependencies: []
references:
  - 'https://github.com/anomalyco/opencode/issues/24006'
  - 'https://github.com/anomalyco/opencode/issues/18793'
priority: low
type: chore
ordinal: 91000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Remove the Ghostbox active-process model override workflow introduced by TASK-12, TASK-13, and TASK-76 because current OpenCode releases do not expose a supported hook that can change the selected model for built-in subagent requests. Preserve the documented persistent model-management path through gb model and repository .opencode/opencode.json settings, including the restart requirement. Existing initialized repositories must be cleaned up conservatively without deleting unmanaged user files or unrelated OpenCode configuration. Runtime routing can be reconsidered after a released OpenCode version provides a supported model-selection contract.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The tools init target no longer installs or advertises the gb-model-router plugin, its session override tools, or the /gb-models command.
- [x] #2 Re-running initialization removes existing Ghostbox-managed gb-model-router and /gb-models artifacts, while preserving unmanaged files at the same paths and reporting any ownership conflict safely.
- [x] #3 Stale Ghostbox-provided permissions or configuration entries for gb_models_list, gb_model_set_session, and gb_model_clear_session are removed without changing unrelated OpenCode configuration.
- [x] #4 Active-session override source code, generated artifacts, and obsolete tests are removed or replaced with regression coverage for conservative cleanup, idempotence, and unmanaged-file preservation.
- [x] #5 Persistent gb model CLI and TUI behavior remains available, continues to write repository model settings, and clearly requires an OpenCode restart before changes affect running sessions.
- [x] #6 README, managed project guidance, and any affected durable model-workflow documentation no longer claim that temporary live model overrides are supported.
- [x] #7 Focused init and model tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Final summary includes a one-line documentation-drift assessment and follows Backlog finalization expectations.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Remove the active-session router and /gb-models installation/templates from the tools target, replacing installation with managed-only cleanup while preserving persistent gb model commands. 2. Extend structured config migration to remove only known obsolete Ghostbox model-router permission entries and preserve unrelated user configuration. 3. Replace router/template tests with cleanup, idempotence, unmanaged-file, configuration-preservation, and persistent-model regressions; synchronize root generated artifacts. 4. Update user guidance and make one bounded final-phase Scribe handoff for established durable doc drift in doc-1 and doc-3 plus managed AGENTS.md drift. 5. Re-read durable outputs and run focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Removed the nonfunctional router template, generated plugin, and /gb-models command. The tools target now preflights retired artifacts, deletes only managed copies, refuses unmanaged collisions with an actionable error, and removes only enabled legacy model-router tool entries while preserving other configuration. Replaced obsolete router tests with managed-cleanup, idempotence, ownership-conflict, configuration-preservation, and persistent-model coverage; focused tests passed (16).

Final-phase Scribe handoff updated durable doc-1, doc-3, and the managed AGENTS.md project block; each was re-read and now documents persistent repo model settings with OpenCode restart activation only. Full verification passed: pnpm check, pnpm typecheck, pnpm test (392 tests), pnpm build, and git diff --check.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Retired the unsupported active-session model router, its managed plugin and /gb-models command. Tools initialization now removes only managed legacy artifacts, safely blocks unmanaged collisions, and removes enabled obsolete router-tool entries while preserving unrelated configuration; persistent gb model behavior remains restart-based. Verified with focused tools/model tests, pnpm check, pnpm typecheck, pnpm test (392 tests), pnpm build, and git diff --check. Documentation drift: durable doc-1/doc-3 and managed AGENTS guidance were synchronized through a bounded Scribe handoff; source-generated README/artifact updates are complete.
<!-- SECTION:FINAL_SUMMARY:END -->
