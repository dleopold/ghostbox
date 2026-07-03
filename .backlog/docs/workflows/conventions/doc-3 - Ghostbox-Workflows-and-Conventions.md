---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-03 19:26'
tags:
  - ghostbox
  - workflows
  - conventions
  - verification
  - safety
  - generated-files
  - forbin
  - loop
---
# Ghostbox Workflows and Conventions

Type: workflows, conventions
Tags: ghostbox, workflows, conventions, verification, safety, generated-files, forbin, loop

## Development commands

Use pnpm. The lockfile/package metadata declares `pnpm@9.15.9` and Node `>=20`.

Common commands:

- Install dependencies: `pnpm install`.
- Run CLI from source: `pnpm dev -- init --help` or `pnpm dev -- init [targets...] [--force] [--no-backlog-auto-commit]`.
- Backlog init defaults to enabling Backlog.md auto-commit after `backlog init`; pass `--no-backlog-auto-commit` to leave that setting unchanged.
- Open repo model TUI: `pnpm dev -- model`.
- Script model config: `pnpm dev -- model list`, `pnpm dev -- model set <agent> <provider/model>`, `pnpm dev -- model set-default <provider/model>`, and `pnpm dev -- model set-small <provider/model>`.
- Diagnostics: `pnpm check`.
- Typecheck: `pnpm typecheck`.
- Tests: `pnpm test`.
- Build: `pnpm build`.
- Focused init target parsing test: `pnpm vitest run test/init.test.ts -t "parseInitTargets"`.
- Focused Backlog/init behavior tests: `pnpm vitest run test/init.test.ts -t "backlog|initCommand|feature commands|CLI"`.
- Focused Forbin workflow template tests: `pnpm vitest run test/init.test.ts -t "forbin"`.

Run `pnpm build` when changing CLI entrypoints, build config, or emitted package shape.

## Formatting and linting

Biome owns lint/format. `biome.json` enables recommended lint rules, import organization, and tab indentation. `pnpm check` is diagnostics-oriented; `pnpm format` writes formatting changes. Biome ignores `dist`, `node_modules`, `.codegraph`, and `.backlog`.

## Adding or changing init targets

When adding a target or changing user-facing init behavior, update all of these together:

- `InitTarget` union in `src/commands/init.ts` when target names change.
- `DEFAULT_TARGETS` if default target selection changes.
- `FEATURES` registry in `src/commands/init.ts`.
- `InitOptions` and feature option forwarding in `src/commands/init.ts` when feature behavior depends on CLI options.
- Commander help/options in `src/program.ts`.
- Assertions and install behavior in `test/init.test.ts`.
- README target list and workflow description when user-facing behavior changes.
- Backlog durable docs and compact `AGENTS.md` project guidance when operational defaults change.

External preflight commands should be required only for selected features whose `InitFeature.command` is non-null. Current external command targets are `codegraph` and `backlog`; local template/config targets use `command: null`.

## Model management workflow

- `gb model` edits persistent repo defaults in `.opencode/opencode.json`; restart opencode before expecting a running session to pick up those defaults.
- Agent-specific defaults are stored under `agent.<name>.model`; global defaults are `model` and `small_model`.
- The TUI may discover installed agent defaults from `.opencode/agent(s)/*.md`, but saves overrides to `.opencode/opencode.json` rather than editing generated managed agent files.
- The TUI picker uses `opencode models` when available so authenticated/configured provider models are selectable; it merges those options with local model values.
- Model editing is provider-first: choose a provider, then choose a model scoped to that provider. Both pickers are scroll-windowed, show position/count and visible range for long lists, and support type-to-filter.
- Keyboard behavior: `Enter` selects, typed characters filter, Backspace edits the filter, Escape returns to the previous step or cancels, and Tab opens custom provider/model entry.
- If opencode model discovery fails, the TUI should continue with local model options and a clear status message instead of blocking edits.
- The `gb-model-router` plugin handles active-session overrides only. Its overrides are in-memory, exposed through opencode tools, and disappear when opencode exits.
- If persistent config and active-session overrides disagree, treat the plugin override as temporary runtime state and `.opencode/opencode.json` as the durable default.

## Managed-file safety conventions

- Generated agent, command, skill, and plugin files use `writeManagedTemplate` and must include the expected `<!-- ghostbox:managed ... -->` marker.
- Ghostbox refuses to overwrite unmanaged files at managed paths, including `.opencode/plugin/gb-model-router.ts`.
- `AGENTS.md` uses named managed blocks via `upsertManagedBlock`, preserving surrounding user content.
- `.opencode/opencode.json` is patched as structured JSON; unrelated config is preserved, and conflicting Ghostbox MCP, task-routing, or model config shapes are refused.

## Source-of-truth convention for installed workflow files

Files under `.opencode/**` in this repository are installed workflow artifacts. To change generated content, edit the template functions under `src/features/*.ts` and update assertions in `test/init.test.ts`; do not treat installed `.opencode/**` files as the durable source of truth.

## Backlog and CodeGraph conventions for agents

- Use Backlog docs/decisions for durable repository knowledge. Prefer the `backlog` CLI; if it is unavailable but `.backlog/` exists, read `.backlog/docs/` and `.backlog/decisions/` directly and never edit `.backlog/**/*.md` by hand.
- Try `codegraph explore "..."` before grep/read for code exploration; do not rely on discovering `.codegraph/` because hidden or ignored directories may be missed.
- Normal plan/build workflows should not create Backlog tasks by default. Use icculus for substantial planning/decomposition and forbin for executing existing Backlog tasks.

## Forbin execution workflows

Forbin is the Backlog task execution workflow installed by the `forbin` target. Its source of truth is `src/features/forbin.ts`, with template assertions in `test/init.test.ts`.

- Normal/main Forbin execution is single-task by default. Whether invoked through `/forbin` or by talking directly to the Forbin agent, it should work exactly one assigned Backlog task, finalize it or report a terminal state, then stop.
- Scribe assessment or documentation-write approval during finalization authorizes only the documentation maintenance being discussed for the current task. It is not approval to start another implementation task.
- Forbin terminal states are `done`, `blocked`, `failed`, `needs-split`, and `unsafe`.
- Before implementation file edits begin, Forbin classifies task size and safety as `ready`, `needs-split`, `blocked`, or `unsafe`.
- `ready` may proceed to implementation. `needs-split`, `blocked`, and `unsafe` do not proceed to implementation in that pass.
- Forbin may create internal execution slices inside one assigned task, but those slices are not Backlog tasks and must stay inside the recorded task plan and one focused context.
- Oversized, ambiguous, or multi-subsystem tasks should be reported as `needs-split`. Forbin asks before creating or changing Backlog tasks. Auto-split behavior is opt-in, and split-and-run requires explicit approval.
- `/forbin-loop` is the explicit multi-task mode. It installs a `gb-forbin-loop` controller and `gb-task-runner` worker templates.
- `/forbin-loop` is serial by default. The controller owns queue ordering, dependency graph evaluation, skip/pause decisions, worktree safety checks, and the final loop report.
- Each loop task runs in a fresh focused `gb-task-runner` context. The worker owns exactly one Backlog task and returns a structured summary: task ID, terminal status, files changed, validation, finalization status, dependency or split implications, risks, and follow-up.
- If an upstream task is skipped, blocked, failed, left unfinalized, `needs-split`, or `unsafe`, downstream tasks that depend on it are skipped. Dependencies outside the requested queue may proceed only when already `Done`; otherwise the loop skips or pauses with explanation.

## Evidence

- `package.json` scripts and bin metadata.
- `README.md` requirements, usage, installed workflow, safety, development, and Backlog Initialization sections.
- `AGENTS.md` project guidance.
- `biome.json` and `tsup.config.ts`.
- `src/program.ts`, `src/commands/init.ts`, `src/commands/model.ts`, `src/commands/model-discovery.ts`, `src/commands/model-tui.ts`.
- `src/features/backlog.ts`, `src/lib/managed-template.ts`, `src/lib/managed-block.ts`, `src/features/tools.ts`, and `src/features/model-router.ts`.
- `src/features/forbin.ts` Forbin, `/forbin`, `/forbin-loop`, `gb-forbin-loop`, and `gb-task-runner` templates.
- `test/init.test.ts` template, config, model, model discovery, provider-first picker, Backlog auto-commit, Forbin workflow, and install coverage.
- TASK-16, TASK-17, and TASK-18 record the single-task Forbin, task-size preflight, and dependency-aware loop work.
