---
id: doc-2
title: Ghostbox Repo Map
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-01 04:23'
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

## Package shape

Ghostbox is a pnpm-managed TypeScript ESM CLI targeting Node 20+. `package.json` exposes the `gb` binary at `./dist/main.js`; `tsup.config.ts` builds from `src/main.ts` to ESM with a Node shebang, declarations, sourcemaps, and no splitting.

## CLI entry flow

- `src/main.ts` calls `runCli(process.argv)`.
- `src/program.ts` builds a Commander program named `gb` and registers `gb init [targets...] [--force]`.
- `src/program.ts` injects runtime dependencies into `initCommand`: command existence checks, subprocess runner, Git-root lookup, current working directory, and Clack UI helpers.
- `src/commands/init.ts` owns target parsing, preflight, Git-root guard, feature execution, and final `AGENTS.md` guidance patching.

## Init target registry

`InitTarget` currently allows: `codegraph`, `backlog`, `tools`, `icculus`, `forbin`, and `scribe`. The default order is the same list. Each target maps to an `InitFeature` in `FEATURES`.

Feature behavior:

- `codegraph`: requires `codegraph`; runs `codegraph init .`.
- `backlog`: requires `backlog`; runs `backlog init` with Ghostbox defaults and omits fixed directory/config flags when `.backlog/` already exists.
- `tools`: patches `.opencode/opencode.json` with Context7 and Playwright MCP entries plus standard build/plan agent task-routing permissions.
- `icculus`: installs planning agent and `/icculus`, `/interrogate` commands.
- `forbin`: installs execution orchestrator, `/forbin`, worker agents (`gb-scout`, `gb-librarian`, `gb-oracle`, `gb-builder`, `gb-tester`), and `gb-ui-debug` skill.
- `scribe`: installs repo-documentation agent, safe `/init` override, and `/map-repo`; also removes old/retired managed Scribe/Steward artifacts.

## Supporting modules

- `src/lib/exec.ts`: command lookup and subprocess execution.
- `src/lib/git.ts`: `git rev-parse --show-toplevel` lookup and Git-root assertion.
- `src/lib/managed-template.ts`: file-level managed-marker safety guard.
- `src/lib/managed-block.ts`: text-block upsert/remove helpers for `AGENTS.md` managed blocks.
- `src/features/agents.ts`: writes project operational guidance blocks for selected targets and removes Backlog.md's default generated guidance block.

## Tests

The single test file is `test/init.test.ts`. It covers target parsing, Git-root assertions, command preflight, Backlog init arguments, managed blocks, template installation/refusal behavior, opencode config patching, and template content expectations.

## Evidence

- `src/main.ts` lines 1-3.
- `src/program.ts` lines 7-52.
- `src/commands/init.ts` lines 11-17, 59-74, 78-154.
- `src/features/backlog.ts` lines 6-60.
- `src/features/codegraph.ts` lines 3-9.
- `src/features/tools.ts` lines 7-34, 37-80, 82-194.
- `src/features/icculus.ts` lines 15-44.
- `src/features/forbin.ts` lines 15-42.
- `src/features/scribe.ts` lines 9-34, 174-211.
- `src/features/agents.ts` lines 25-112.
- `src/lib/*.ts`; `test/init.test.ts` lines 1-1160.
