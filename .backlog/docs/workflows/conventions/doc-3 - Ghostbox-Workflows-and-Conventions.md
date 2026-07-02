---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-02 21:16'
tags:
  - ghostbox
  - workflows
  - conventions
  - verification
  - safety
  - generated-files
---
# Ghostbox Workflows and Conventions

Type: workflows, conventions
Tags: ghostbox, workflows, conventions, verification, safety, generated-files

## Development commands

Use pnpm. The lockfile/package metadata declares `pnpm@9.15.9` and Node `>=20`.

Common commands:

- Install dependencies: `pnpm install`.
- Run CLI from source: `pnpm dev -- init --help` or `pnpm dev -- init [targets...] [--force]`.
- Open repo model TUI: `pnpm dev -- model`.
- Script model config: `pnpm dev -- model list`, `pnpm dev -- model set <agent> <provider/model>`, `pnpm dev -- model set-default <provider/model>`, and `pnpm dev -- model set-small <provider/model>`.
- Diagnostics: `pnpm check`.
- Typecheck: `pnpm typecheck`.
- Tests: `pnpm test`.
- Build: `pnpm build`.
- Focused init target parsing test: `pnpm vitest run test/init.test.ts -t "parseInitTargets"`.

Run `pnpm build` when changing CLI entrypoints, build config, or emitted package shape.

## Formatting and linting

Biome owns lint/format. `biome.json` enables recommended lint rules, import organization, and tab indentation. `pnpm check` is diagnostics-oriented; `pnpm format` writes formatting changes. Biome ignores `dist`, `node_modules`, `.codegraph`, and `.backlog`.

## Adding or changing init targets

When adding a target, update all of these together:

- `InitTarget` union in `src/commands/init.ts`.
- `DEFAULT_TARGETS` if it should run by default.
- `FEATURES` registry in `src/commands/init.ts`.
- Commander help text in `src/program.ts`.
- Assertions and install behavior in `test/init.test.ts`.
- README target list and workflow description when user-facing behavior changes.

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

- Use Backlog docs/decisions for durable repository knowledge; do not edit `.backlog/**/*.md` directly.
- Use CodeGraph before grep/read for code exploration when `.codegraph/` exists.
- Normal plan/build workflows should not create Backlog tasks by default. Use icculus for substantial planning/decomposition and forbin for executing existing Backlog tasks.

## Evidence

- `package.json` scripts and bin metadata.
- `README.md` requirements, usage, installed workflow, safety, and development sections.
- `AGENTS.md` project guidance.
- `biome.json` and `tsup.config.ts`.
- `src/program.ts`, `src/commands/init.ts`, `src/commands/model.ts`, `src/commands/model-discovery.ts`, `src/commands/model-tui.ts`.
- `src/lib/managed-template.ts`, `src/lib/managed-block.ts`, `src/features/tools.ts`, and `src/features/model-router.ts`.
- `test/init.test.ts` template, config, model, model discovery, provider-first picker, and install coverage.
