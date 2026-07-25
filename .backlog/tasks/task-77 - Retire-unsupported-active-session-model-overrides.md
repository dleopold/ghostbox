---
id: TASK-77
title: Retire unsupported active-session model overrides
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-25 02:02'
updated_date: '2026-07-25 02:03'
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
- [ ] #1 The tools init target no longer installs or advertises the gb-model-router plugin, its session override tools, or the /gb-models command.
- [ ] #2 Re-running initialization removes existing Ghostbox-managed gb-model-router and /gb-models artifacts, while preserving unmanaged files at the same paths and reporting any ownership conflict safely.
- [ ] #3 Stale Ghostbox-provided permissions or configuration entries for gb_models_list, gb_model_set_session, and gb_model_clear_session are removed without changing unrelated OpenCode configuration.
- [ ] #4 Active-session override source code, generated artifacts, and obsolete tests are removed or replaced with regression coverage for conservative cleanup, idempotence, and unmanaged-file preservation.
- [ ] #5 Persistent gb model CLI and TUI behavior remains available, continues to write repository model settings, and clearly requires an OpenCode restart before changes affect running sessions.
- [ ] #6 README, managed project guidance, and any affected durable model-workflow documentation no longer claim that temporary live model overrides are supported.
- [ ] #7 Focused init and model tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Final summary includes a one-line documentation-drift assessment and follows Backlog finalization expectations.
<!-- DOD:END -->
