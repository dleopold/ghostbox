---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-01 04:24'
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

## Managed-file safety conventions

- Generated agent, command, and skill files use `writeManagedTemplate` and must include the expected `<!-- ghostbox:managed ... -->` marker.
- Ghostbox refuses to overwrite unmanaged files at managed paths.
- `AGENTS.md` uses named managed blocks via `upsertManagedBlock`, preserving surrounding user content.
- `.opencode/opencode.json` is patched as structured JSON; unrelated config is preserved, and conflicting Ghostbox MCP or task-routing entries are refused.

## Source-of-truth convention for installed workflow files

Files under `.opencode/**` in this repository are installed workflow artifacts. To change generated content, edit the template functions under `src/features/*.ts` and update assertions in `test/init.test.ts`; do not treat installed `.opencode/**` files as the durable source of truth.

## Backlog and CodeGraph conventions for agents

- Use Backlog docs/decisions for durable repository knowledge; do not edit `.backlog/**/*.md` directly.
- Use CodeGraph before grep/read for code exploration when `.codegraph/` exists.
- Normal plan/build workflows should not create Backlog tasks by default. Use icculus for substantial planning/decomposition and forbin for executing existing Backlog tasks.

## Evidence

- `package.json` lines 6-22.
- `README.md` lines 86-116.
- `AGENTS.md` lines 6-35.
- `biome.json` lines 1-19.
- `tsup.config.ts` lines 1-14.
- `src/commands/init.ts` lines 11-17, 59-74, 122-132, 138-154.
- `src/lib/managed-template.ts` lines 4-30.
- `src/lib/managed-block.ts` lines 1-32.
- `src/features/tools.ts` lines 20-34, 37-64, 82-194.
- `test/init.test.ts` lines 56-170 and template/config coverage throughout.
