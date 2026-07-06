---
id: doc-2
title: Ghostbox Repo Map
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-06 21:12'
tags:
  - ghostbox
  - repo-map
  - architecture
  - init
  - opencode
  - backlog
  - codegraph
---
# Ghostbox Repo Map

Type: repo map
Tags: ghostbox, repo-map, architecture, init, opencode, backlog, codegraph

## Package Shape

Ghostbox is a pnpm-managed TypeScript ESM CLI targeting Node 20+. `package.json` exposes the `gb` binary at `./dist/main.js`; `tsup.config.ts` builds from `src/main.ts` to ESM with a Node shebang, declarations, sourcemaps, and no splitting.

## CLI Entry Flow

- `src/main.ts` calls `runCli(process.argv)`.
- `src/program.ts` builds a Commander program named `gb` and registers `gb init [targets...] [--force] [--backlog-auto-commit]` plus `gb model` model-management commands.
- `src/program.ts` injects runtime dependencies into `initCommand`: command existence checks, subprocess runner, Git-root lookup, current working directory, and Clack UI helpers.
- `src/commands/init.ts` owns target parsing, required-command preflight, Git-root guard, feature execution, option/context forwarding to feature runners, and final `AGENTS.md` guidance patching.
- `src/commands/model.ts`, `src/commands/model-discovery.ts`, and `src/commands/model-tui.ts` own persistent model config, `opencode models` discovery, and the full-screen provider-first model picker.

## Init Target Registry

`InitTarget` currently allows: `codegraph`, `backlog`, `tools`, `icculus`, `forbin`, and `scribe`. The default order is the same list. Each target maps to an `InitFeature` in `FEATURES`.

Feature behavior:

- `codegraph`: optional. Its `InitFeature.command` is `null`, so preflight does not require the `codegraph` CLI. At runtime it checks `commandExists("codegraph")`, runs `codegraph init .` when `.codegraph/` is absent, runs `codegraph sync .` when it exists, and otherwise reports that CodeGraph can be installed separately. The target removes old Ghostbox-managed CodeGraph guidance blocks instead of inserting CodeGraph agent guidance.
- `backlog`: requires `backlog`; runs `backlog init` with Ghostbox defaults and omits fixed directory/config flags when `.backlog/` already exists. By default it preserves the existing Backlog.md `autoCommit` setting and does not run `backlog config set autoCommit true`. Passing `--backlog-auto-commit` explicitly opts in to that config command.
- `tools`: patches `.opencode/opencode.json` with Context7 and Playwright MCP entries plus standard build/plan agent task-routing permissions, and installs `.opencode/plugin/gb-model-router.ts` as a managed opencode plugin.
- `icculus`: installs the directly selectable planning agent plus `/interrogate`; stale managed `.opencode/command/icculus.md` shims are removed, while unmanaged files at that path are preserved.
- `forbin`: installs the directly selectable task-execution orchestrator, worker agents (`gb-scout`, `gb-librarian`, `gb-oracle`, `gb-reviewer`, `gb-builder`, `gb-tester`), special command-mediated workflows (`/forbin-loop`, `/commit`, `/commit-push`), and the `gb-ui-debug` skill; stale managed `.opencode/command/forbin.md` shims are removed, while unmanaged files at that path are preserved.
- `scribe`: installs the repo-documentation agent plus `/init-gb` and `/map-repo`. It removes old managed Steward artifacts (`.opencode/agent/gb-steward.md`, `.opencode/command/grill-docs.md`) and retired managed Scribe artifacts (`.opencode/agent/gb-init.md`, `.opencode/command/init.md`, `.opencode/command/project-charter.md`) only when matching Ghostbox ownership metadata is present; unmanaged files at those paths are preserved. This keeps `/init` available for opencode vanilla `AGENTS.md` setup rather than claiming it as a Ghostbox command.

## Model Management Flow

- `gb model` opens a full-screen table with global default, `small_model`, and discovered agent/subagent rows.
- Editing a row opens a provider picker first, then a model picker scoped to that provider. Both pickers are filterable and scroll-windowed with position/count and visible-range indicators.
- `gb model list`, `gb model set <agent> <provider/model>`, `gb model set-default <provider/model>`, and `gb model set-small <provider/model>` are scriptable forms.
- Persistent defaults live in `.opencode/opencode.json` as `model`, `small_model`, and `agent.<name>.model`; unrelated config is preserved.
- Installed `.opencode/agent(s)/*.md` files are read for default model discovery, but `gb model` does not edit generated managed agent markdown.
- The TUI model picker loads available provider/model options from `opencode models` when available, then merges those options with repo-local model values. If opencode discovery fails or returns nothing parseable, local values and custom entry remain available.
- `gb-model-router` provides active-session opencode tools for temporary model overrides. It stores overrides in memory, observes model usage, and does not edit `.opencode/opencode.json`.

## Supporting Modules

- `src/lib/exec.ts`: command lookup and subprocess execution.
- `src/lib/git.ts`: `git rev-parse --show-toplevel` lookup and Git-root assertion.
- `src/lib/managed-template.ts`: file-level managed ownership safety guard for generated template creation/update plus managed-only stale file removal.
- `src/lib/managed-block.ts`: text-block upsert/remove helpers for `AGENTS.md` managed blocks.
- `src/features/agents.ts`: writes project operational guidance blocks for selected targets, removes Backlog.md generated guidance, removes old Ghostbox-managed CodeGraph guidance, and adds Scribe/Forbin/Backlog concise routing blocks when absent or managed. Backlog guidance notes that Ghostbox preserves Backlog.md `autoCommit` by default and visible `.backlog` diffs are expected.
- `src/features/backlog-guidance.ts`: shared Backlog command and fallback guidance used by generated agents and `AGENTS.md` blocks.
- `src/features/codegraph.ts`: optional CodeGraph init/sync feature.
- `src/features/backlog.ts`: constructs Backlog init arguments and the optional post-init `autoCommit` config command.
- `src/features/model-router.ts`: generated opencode plugin template and helper coverage for active-session model routing.

## Tests

The single test file is `test/init.test.ts`. It covers target parsing, Git-root assertions, required-command preflight, optional CodeGraph init/sync/skip behavior, Backlog init arguments, Backlog auto-commit default preserve and explicit opt-in behavior, managed blocks, managed template installation/refusal/removal behavior, retired Scribe `/init` cleanup and unmanaged preservation, opencode config patching, model config/TUI behavior, opencode model discovery parsing/fallback, provider-first scrolling model selection, model-router plugin behavior, and template content expectations.

## Suggested Search Terms

- `repo map`, `InitFeature`, `DEFAULT_TARGETS`, `required command preflight`, `optional CodeGraph`, `Backlog auto-commit opt-in`, `scribe retired init`, `model router`, `opencode MCP`.

## Open Questions And Freshness Notes

- Backlog auto-commit is opt-in as of TASK-26; visible `.backlog` diffs are normal unless a user explicitly runs `gb init --backlog-auto-commit`.
- README now matches current Scribe `/init` behavior: `/init-gb` refreshes repo context, `/map-repo` maps docs only, and `/init` remains available for opencode vanilla setup.
- No separate release workflow was found beyond build/test scripts and local install/link scripts in `package.json`.

## Evidence

- `package.json`, `tsup.config.ts`, and `biome.json`.
- `src/main.ts`.
- `src/program.ts`.
- `src/commands/init.ts`, `src/commands/model.ts`, `src/commands/model-discovery.ts`, and `src/commands/model-tui.ts`.
- `src/features/backlog.ts`, `src/features/codegraph.ts`, `src/features/tools.ts`, `src/features/model-router.ts`, `src/features/icculus.ts`, `src/features/forbin.ts`, `src/features/scribe.ts`, `src/features/agents.ts`, and `src/features/backlog-guidance.ts`.
- `src/lib/managed-template.ts`, `src/lib/managed-block.ts`, `src/lib/git.ts`; `test/init.test.ts`.
- Installed `.opencode/agent/scribe.md`, `.opencode/command/init-gb.md`, and `.opencode/command/map-repo.md` matching current Scribe templates.
- TASK-26 for Backlog auto-commit opt-in behavior and TASK-27 for primary `/forbin` and `/icculus` command shim removal.
