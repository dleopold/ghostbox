---
id: TASK-12
title: Add active-session opencode model router plugin
status: Done
assignee:
  - '@forbin'
created_date: '2026-07-02 20:03'
updated_date: '2026-07-02 20:26'
labels: []
dependencies:
  - TASK-10
ordinal: 4000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Add an opencode plugin that lets users inspect and temporarily override which model each agent/subagent uses during the active opencode process. The plugin should maintain in-memory overrides, expose safe tools for listing and changing overrides, and apply those overrides to future chat requests without claiming to hot-reload opencode config.

Assumptions:
- Session overrides are temporary and disappear when opencode exits.
- Persistent defaults remain the responsibility of `gb model` config commands/TUI.
- The plugin should be conservative: if the opencode hook surface cannot safely override a request, it should report the limitation rather than silently failing.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Plugin exposes a tool to list available providers/models plus configured and observed agent model assignments.
- [x] #2 Plugin exposes a tool to set or clear an in-memory model override for a named agent/subagent in the active process.
- [x] #3 Future chat requests for an overridden agent use the selected provider/model when the opencode plugin API allows mutation of chat parameters.
- [x] #4 The plugin clearly reports temporary-vs-persistent behavior and does not edit `.opencode/opencode.json`.
- [x] #5 The implementation validates provider/model identifiers against available provider data when possible and returns clear errors for unknown agents or models.
- [x] #6 Tests or documented harness coverage exercise override state, provider/model validation, and hook behavior.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add a generated opencode plugin template for `gb-model-router` that registers listing, set, and clear tools, stores in-memory session overrides, observes `chat.message`, and attempts to mutate `chat.params` for future agent calls when the hook output shape supports it.
2. Include conservative provider/model validation helpers and clear temporary-vs-persistent messaging in the plugin template; do not write `.opencode/opencode.json` from the plugin.
3. Add exported harness/helper functions and tests that cover model ref parsing, provider validation, override behavior, and template/hook/tool content.
4. Verify with focused tests, typecheck, and Biome check before finalizing.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented `src/features/model-router.ts` with a managed opencode plugin template for `gb-model-router`. The plugin template registers `gb_models_list`, `gb_model_set_session`, and `gb_model_clear_session`, tracks configured/observed/override model state in memory, validates provider/model refs using `client.app.providers()` when possible, observes `chat.message`, and conservatively applies future overrides through `chat.params` only when the hook output shape is supported. Added helper/harness coverage for parse/validation/override state and template hook/tool content in `test/init.test.ts`. Verification so far: `corepack pnpm vitest run test/init.test.ts -t "model router plugin"`, `corepack pnpm typecheck`, and `corepack pnpm check` passed.

Documentation assessment: defer durable docs to TASK-13. Suggested later guidance should distinguish `gb model`/TUI persistent defaults from plugin active-session overrides, note overrides disappear on restart, and describe plugin/config conflict behavior. No immediate docs or ADR required for TASK-12.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added the managed opencode model-router plugin template with tools for listing providers/models and configured/observed/override assignments, setting temporary active-session overrides, and clearing them. The plugin keeps overrides in memory, validates provider/model identifiers when provider data is available, observes `chat.message`, and conservatively applies future overrides through `chat.params` without editing persistent config. Verified with focused plugin tests plus typecheck and Biome check.
<!-- SECTION:FINAL_SUMMARY:END -->
