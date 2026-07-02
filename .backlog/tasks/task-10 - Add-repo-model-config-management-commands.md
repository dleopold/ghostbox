---
id: TASK-10
title: Add repo model config management commands
status: Done
assignee:
  - '@forbin'
created_date: '2026-07-02 20:03'
updated_date: '2026-07-02 20:13'
labels: []
dependencies: []
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Add a `gb model` command family for inspecting and changing the current repository opencode model defaults. The command should read and write `.opencode/opencode.json`, preserve unrelated config, refuse malformed JSON or unexpected shapes, and avoid editing generated managed agent markdown files. This is the persistence layer used by the later TUI and active-session plugin work.

Assumptions:
- Persistent changes affect future opencode starts; the CLI should remind users that active sessions must be restarted unless they also use the session plugin.
- Agent-specific defaults are stored under `agent.<name>.model`; global defaults are stored in `model` and `small_model`.
- Non-interactive commands remain available for scripts even though the preferred UX will be a TUI.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 `gb model list` prints default, small_model, and configured agent model rows for the current repo.
- [x] #2 `gb model set <agent> <provider/model>` updates only the selected agent entry in .opencode/opencode.json and preserves unrelated fields.
- [x] #3 Commands exist for setting default and small model values without touching agent-specific entries.
- [x] #4 Invalid model strings, malformed config JSON, or non-object config sections fail with clear messages and do not write partial changes.
- [x] #5 Tests cover config preservation, update behavior, error handling, and CLI command wiring.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add a model config module that reads/writes `.opencode/opencode.json`, validates provider/model strings, derives rows for default, small_model, and agent entries, and preserves unrelated config.
2. Add `gb model list`, `gb model set <agent> <provider/model>`, `gb model set-default <provider/model>`, and `gb model set-small <provider/model>` command wiring with clear success/restart messages.
3. Add focused Vitest coverage for row derivation, writes, invalid inputs/config shapes, and command routing output.
4. Run focused tests plus typecheck/check for this slice before marking acceptance criteria.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented the repo model config slice in `src/commands/model.ts` with JSON parsing, validation, row derivation, formatted listing, and write helpers for agent/default/small model values. Wired `gb model list`, `gb model set`, `gb model set-default`, and `gb model set-small` in `src/program.ts`. Added focused Vitest coverage in `test/init.test.ts`. Verification so far: `corepack pnpm vitest run test/init.test.ts -t "model config commands"`, `corepack pnpm typecheck`, and `corepack pnpm check` passed. Direct `pnpm ...` failed because pnpm is not on PATH in this environment; corepack pnpm works.

Scribe-style documentation assessment: durable docs should be updated later because `gb model` is new user-facing command surface and persistent repo config behavior. Suggested updates: Repo Map command surface and workflow note that `.opencode/opencode.json` model changes require opencode restart. No ADR needed. This aligns with dependent TASK-13 init/docs wiring rather than expanding TASK-10.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added the shared repo model config layer and non-interactive `gb model` commands for listing, setting per-agent models, and setting default/small models in `.opencode/opencode.json`. The implementation preserves unrelated config, validates provider/model strings and config shapes, and includes focused tests. Verified with `corepack pnpm vitest run test/init.test.ts -t "model config commands"`, `corepack pnpm typecheck`, and `corepack pnpm check`.
<!-- SECTION:FINAL_SUMMARY:END -->
