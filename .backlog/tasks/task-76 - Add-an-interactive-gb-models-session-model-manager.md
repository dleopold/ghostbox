---
id: TASK-76
title: Add an interactive /gb-models session model manager
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-24 23:25'
updated_date: '2026-07-25 01:03'
labels: []
dependencies: []
references:
  - 'https://opencode.ai/docs/commands/'
  - 'https://opencode.ai/docs/plugins/'
modified_files:
  - src/features/tools.ts
  - .opencode/command/gb-models.md
  - test/init.test.ts
  - README.md
type: feature
ordinal: 90000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Install a managed OpenCode slash command that presents configured, observed, and temporary agent model assignments as a conversational table and lets users repeatedly set or clear process-scoped overrides without restarting OpenCode. Overrides remain temporary and process-wide for the current repo window; persistent config, model variants, true custom TUI panels, and per-conversation isolation are out of scope.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Running /gb-models displays a readable table of known agents and subagents with their configured model, observed model, and current temporary override.
- [x] #2 The command clearly states that overrides apply to future matching requests in the current OpenCode process, are shared across conversations in that process, and disappear when the process exits.
- [x] #3 Users can select an agent and provider/model, clear an existing override, cancel safely, and perform additional edits without rerunning the command.
- [x] #4 The workflow uses native question prompts when available and provides a clear conversational fallback when interactive questions are unavailable.
- [x] #5 Set and clear actions use the active model-router state, refresh the displayed table after each action, and do not modify .opencode/opencode.json or managed agent files.
- [x] #6 Unavailable provider metadata, unknown models, missing model-router tools, and failed override application produce actionable errors without claiming that a change succeeded.
- [x] #7 The tools init target installs and updates the managed /gb-models command idempotently while refusing to overwrite an unmanaged command with the same path.
- [x] #8 The source template and repository-installed managed command remain synchronized, and tests cover command content, init installation, idempotence, unmanaged-file safety, set and clear guidance, repeated edits, scope messaging, and failure fallbacks.
- [x] #9 README usage guidance documents /gb-models and distinguishes temporary live overrides from persistent gb model settings.
- [x] #10 pnpm check, pnpm typecheck, pnpm test, and pnpm build pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Final summary includes a one-line documentation-drift assessment and follows Backlog finalization expectations.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add a managed gb-models command template to the tools feature and install it beside the existing model-router plugin using managed-template safety.
2. Encode the conversational list/set/clear/cancel/repeat workflow, native-question fallback, temporary process scope, refresh behavior, and actionable failure handling in the command prompt.
3. Synchronize the repository-installed command and update README guidance to distinguish live temporary overrides from persistent gb model settings.
4. Add regression tests for template content, tools-target installation and refresh, idempotence, unmanaged-command refusal, and source/installed synchronization. Coverage choice: add, because the new managed artifact and safety behavior need direct regression defense.
5. Run focused tests, then pnpm check, pnpm typecheck, pnpm test, and pnpm build.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Classified ready: bounded tools-feature template/install change with synchronized generated command, README, and direct tests. Added the managed /gb-models conversational workflow, tools-target installation, source/generated synchronization, and regression coverage for content, refresh/idempotence, and unmanaged-file refusal. Focused verification passed: pnpm vitest run test/init.test.ts -t "tools feature" (19 passed). Documentation impact: source-generated-sync only (template, repository-installed command, README, tests); no durable Backlog doc, decision, or managed AGENTS drift.

Final validation: pnpm check passed; pnpm typecheck passed; pnpm build passed; pnpm test passed with 399 tests after one unrelated agent-browser SIGTERM cleanup timing failure passed both in focused isolation and on the full-suite rerun. The /gb-models tools-feature tests cover table/scope/action/fallback/failure prompt content, exact installed-template synchronization, installation, managed refresh and repeated idempotent installation, and unmanaged-command refusal.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added a managed /gb-models OpenCode command through the tools init target. The conversational workflow lists configured, observed, and temporary agent model assignments; supports repeated set, clear, and safe cancellation; prefers native question prompts with a text fallback; refreshes active router state after successful changes; and handles unavailable metadata, tools, and invalid inputs without false success. Synchronized the source template and repository-installed command, documented temporary versus persistent model settings in README, and added installation, idempotence, ownership-safety, synchronization, content, and failure-path tests. Verified with pnpm check, pnpm typecheck, pnpm test (399 passed on final run), and pnpm build.\n\nDocumentation drift: source-generated-sync completed for the command template, installed artifact, README, and tests; no durable Backlog documentation, decision, or managed AGENTS drift remains.
<!-- SECTION:FINAL_SUMMARY:END -->
