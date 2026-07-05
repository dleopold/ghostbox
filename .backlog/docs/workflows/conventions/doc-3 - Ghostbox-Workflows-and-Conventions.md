---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-05 04:47'
tags:
  - ghostbox
  - workflows
  - conventions
  - verification
  - safety
  - generated-files
  - forbin
  - loop
  - icculus
  - delegation
---
# Ghostbox Workflows and Conventions

Type: workflows, conventions
Tags: ghostbox, workflows, conventions, verification, safety, generated-files, forbin, loop, icculus, delegation

## Development commands

Use pnpm. The lockfile/package metadata declares `pnpm@9.15.9` and Node `>=20`.

Common commands:

- Install dependencies: `pnpm install`.
- Run CLI from source: `pnpm dev -- init --help` or `pnpm dev -- init [targets...] [--force] [--backlog-auto-commit]`.
- Backlog init preserves Backlog.md `autoCommit` by default so `.backlog` task, doc, and decision diffs remain visible for normal review and commit workflows. Pass `--backlog-auto-commit` to explicitly enable automatic Backlog commits after `backlog init`.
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

## Managed-file safety conventions

- Generated agent, command, skill, and plugin files use `writeManagedTemplate` and must include the expected `<!-- ghostbox:managed ... -->` marker.
- Ghostbox refuses to overwrite unmanaged files at managed paths, including `.opencode/plugin/gb-model-router.ts`.
- `AGENTS.md` uses named managed blocks via `upsertManagedBlock`, preserving surrounding user content.
- `.opencode/opencode.json` is patched as structured JSON; unrelated config is preserved, and conflicting Ghostbox MCP, task-routing, or model config shapes are refused.

## Source-of-truth convention for installed workflow files

Files under `.opencode/**` in this repository are installed workflow artifacts. To change generated content, edit the template functions under `src/features/*.ts` and update assertions in `test/init.test.ts`; do not treat installed `.opencode/**` files as the durable source of truth.

## Backlog and CodeGraph conventions for agents

- Use Backlog docs/decisions for durable repository knowledge. Prefer the `backlog` CLI; if it is unavailable but `.backlog/` exists, read `.backlog/docs/` and `.backlog/decisions/` directly and never edit `.backlog/**/*.md` by hand.
- Keep Backlog task/doc/decision edits visible in the working tree by default. Do not assume Backlog updates are auto-committed unless the repository explicitly opted into Backlog.md `autoCommit`.
- Try `codegraph explore "..."` before grep/read for code exploration; do not rely on discovering `.codegraph/` because hidden or ignored directories may be missed.
- Normal plan/build workflows should not create Backlog tasks by default. Use icculus for substantial planning/decomposition and forbin for executing existing Backlog tasks.

## Icculus planning workflow

Icculus is the planning-only Backlog workflow installed by the `icculus` target. Its source of truth is `src/features/icculus.ts`, with template assertions in `test/init.test.ts`. Icculus helps shape substantial work and converts plans into Backlog tasks only when the user explicitly asks or approves task creation.

## Forbin execution workflows

Forbin is the Backlog task execution workflow installed by the `forbin` target. Its source of truth is `src/features/forbin.ts`, with template assertions in `test/init.test.ts`.

- Normal/main Forbin execution is single-task by default. Whether invoked through `/forbin` or by talking directly to the Forbin agent, it should work exactly one assigned Backlog task, finalize it or report a terminal state, then stop.
- Before implementation file edits begin, Forbin classifies task size and safety as `ready`, `needs-split`, `blocked`, or `unsafe`.
- Before non-trivial edits or worker delegation, Forbin records the current executable how in the Backlog Implementation Plan.
- Forbin may use `gb-scout`, `gb-builder`, `gb-tester`, `gb-librarian`, `gb-oracle`, and `gb-reviewer` under the scoped delegation and review rules encoded in the Forbin templates.
- Scribe assessment or documentation-write approval during finalization authorizes only the documentation maintenance being discussed for the current task. It is not approval to start another implementation task.
- `/forbin-loop` is the explicit multi-task mode and owns dependency-aware queue execution.

## Evidence

- `package.json` scripts and bin metadata.
- `README.md` requirements, usage, installed workflow, safety, development, and Backlog Initialization sections.
- `AGENTS.md` project guidance.
- `biome.json` and `tsup.config.ts`.
- `src/program.ts`, `src/commands/init.ts`, `src/commands/model.ts`, `src/commands/model-discovery.ts`, `src/commands/model-tui.ts`.
- `src/features/backlog.ts`, `src/lib/managed-template.ts`, `src/lib/managed-block.ts`, `src/features/tools.ts`, and `src/features/model-router.ts`.
- `src/features/icculus.ts`, `src/features/forbin.ts`, and `src/features/scribe.ts`.
- `test/init.test.ts` template, config, model, model discovery, provider-first picker, Backlog auto-commit, Icculus workflow, Forbin workflow, and install coverage.
