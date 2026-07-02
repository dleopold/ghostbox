---
id: TASK-11
title: Add full-screen model selection TUI
status: Done
assignee:
  - '@forbin'
created_date: '2026-07-02 20:03'
updated_date: '2026-07-02 20:35'
labels: []
dependencies:
  - TASK-10
ordinal: 3000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Add an interactive full-screen terminal UI for editing repository opencode model assignments. The TUI should present a navigable table of default, small_model, primary agents, and subagents with their effective model values, then let the user edit rows through provider/model selection and save the resulting `.opencode/opencode.json` changes.

Preferred direction:
- Use a real table-focused TUI rather than a prompt loop. Ink is the likely implementation choice unless exploration shows a lighter dependency is clearly better.
- Keep non-interactive `gb model` commands as the underlying config API and use the same validation/persistence code.
- Include an explicit save/cancel boundary so users can review changes before writing.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Running `gb model` without subcommands opens the model table TUI.
- [x] #2 The table supports keyboard navigation, visible current selections, editing a row model, saving changes, and quitting without saving.
- [x] #3 Rows include global default, small_model, and all repo-configured or Ghostbox-installed agents/subagents that can be discovered from opencode config and managed agent files.
- [x] #4 Saving writes only the intended model changes through the shared config management layer and preserves unrelated config.
- [x] #5 The TUI gracefully handles narrow terminals, no providers available, and malformed repo config with clear user-facing messages.
- [x] #6 Tests cover row derivation, edit/save state transitions, and command routing; interactive rendering is covered by focused component tests or documented manual verification where automation is impractical.
<!-- AC:END -->



## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Extend the shared model config layer to derive full table rows from `.opencode/opencode.json` plus installed `.opencode/agent(s)/*.md` frontmatter, with config values overriding file defaults.
2. Add a full-screen raw-terminal model table TUI behind `gb model` with keyboard navigation, edit picker, custom provider/model entry, reset, save, and quit-without-save. Use the shared config writer for persistence.
3. Add pure state/render tests for TUI behavior plus row discovery and save behavior tests.
4. Verify with focused tests, typecheck, and Biome check; defer full-suite/build verification to the final integration task unless failures require earlier fan-in.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented the full-screen model TUI slice without adding an external TUI dependency: `src/commands/model-tui.ts` uses raw terminal keypress handling and an alternate-screen table. `gb model` now opens the TUI; subcommands from TASK-10 remain available. Extended `src/commands/model.ts` with table-row discovery from `.opencode/opencode.json` plus `.opencode/agent(s)/*.md` frontmatter, config-over-file precedence, model option derivation, and batched `applyModelChanges`. Added TUI state/render/discovery/save tests in `test/init.test.ts`. Verification so far: `corepack pnpm vitest run test/init.test.ts -t "model TUI"`, `corepack pnpm vitest run test/init.test.ts -t "model config commands"`, `corepack pnpm typecheck`, and `corepack pnpm check` passed.

Documentation assessment: durable docs updates can be deferred to TASK-13. Suggested later updates: add `gb model` to repo map/command surface, note persistent `.opencode/opencode.json` changes require opencode restart, and make the TUI plus active-session override workflow discoverable in initialized repos. No ADR needed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added a full-screen raw-terminal `gb model` TUI with navigable model table, edit picker, custom provider/model entry, reset, save, and quit-without-save behavior. Extended row discovery to include repo config and installed opencode agent files while saving only intended model changes through the shared config layer. Verified with focused TUI/config tests, `corepack pnpm typecheck`, and `corepack pnpm check`.
<!-- SECTION:FINAL_SUMMARY:END -->
