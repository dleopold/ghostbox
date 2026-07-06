---
id: doc-1
title: Ghostbox Core Goal
type: readme
created_date: '2026-07-01 04:18'
updated_date: '2026-07-06 18:59'
tags:
  - ghostbox
  - core-goal
  - cli
  - bootstrap
  - agents
---
# Ghostbox Core Goal

Type: core goal
Tags: ghostbox, core-goal, cli, bootstrap, agents

## Purpose

Ghostbox is a personal TypeScript ESM CLI for bootstrapping a standard agent-assisted coding workflow into repositories. The shipped binary is `gb`. The main initialization command is `gb init`, and `gb model` manages repo-local opencode model defaults.

## Audience

- Primary: the repo owner and agents working in repositories that should use the Ghostbox workflow.
- Secondary: future maintainers updating generated opencode, Backlog, optional CodeGraph indexing, model-management, and workflow templates.

## Success Criteria

- `gb init` installs selected workflow targets idempotently and conservatively.
- The default target order is `codegraph`, `backlog`, `tools`, `icculus`, `forbin`, `scribe`.
- CodeGraph is optional: when the `codegraph` CLI is available, the `codegraph` target initializes or syncs the repository index; when it is unavailable, Ghostbox reports that it can be installed separately and continues without inserting CodeGraph agent guidance.
- Target repositories receive Backlog.md task/docs/decision guidance, opencode MCP tools, the managed `gb-model-router` active-session plugin, planning/execution/documentation agents, commands, and opt-in UI debugging support.
- The `scribe` target installs Scribe plus `/init-gb` and `/map-repo` for repository context refreshes, while preserving opencode vanilla `/init` by removing only retired managed Ghostbox `/init` overrides and leaving unmanaged `/init` command files alone.
- `gb model` can inspect and change persistent `.opencode/opencode.json` model defaults without editing generated managed agent files.
- Generated workflow files carry Ghostbox ownership metadata and are safe to refresh.

## Constraints And Non-Goals

- `gb init` must run from the Git repository root unless `--force` is passed.
- Only selected features whose `InitFeature.command` is non-null are required-command preflighted; currently the required external preflight command is `backlog`. CodeGraph is checked at feature runtime and skipped with an informational message when absent.
- Do not overwrite unmanaged user files; generated Markdown agent, command, and skill files must contain `ghostbox.managed` frontmatter before Ghostbox may replace them. Legacy HTML managed markers remain accepted for upgrades, and the TypeScript model-router plugin still uses a comment marker.
- `AGENTS.md` should remain operational guidance, not a project encyclopedia; durable repository knowledge belongs in Backlog docs and decisions.
- Persistent model defaults changed by `gb model` require opencode restart for running sessions; temporary active-session overrides belong to the `gb-model-router` plugin and disappear when opencode exits.
- Browser/UI debugging is opt-in through `gb-ui-debug`; Ghostbox should not launch it unless explicitly requested or required by a tracked task.

## Suggested Search Terms

- `core goal`, `gb init targets`, `optional CodeGraph`, `Scribe init-gb`, `opencode model defaults`, `managed templates`.

## Open Questions And Freshness Notes

- `README.md` still contains stale lines describing a Scribe-managed `/init` override. Current code and tests show `/init` is retired and preserved for opencode vanilla setup.
- No durable architecture decisions are recorded for these facts; no decision was created during this refresh.

## Evidence

- `package.json` bin, package manager, scripts, and Node engine.
- `README.md` usage, installed workflow, safety, and development sections; note the stale `/init` override text above.
- `AGENTS.md` project guidance commands, codebase shape, and workflow notes.
- `src/program.ts` Commander wiring for `gb init` and `gb model`.
- `src/commands/init.ts` default targets, feature registry, preflight, and final guidance patching.
- `src/features/codegraph.ts`, `src/features/backlog.ts`, `src/features/tools.ts`, and `src/features/model-router.ts`.
- `src/features/icculus.ts`, `src/features/forbin.ts`, and `src/features/scribe.ts` managed frontmatter templates and retired Scribe artifact cleanup.
- `test/init.test.ts` model, tools, init, optional CodeGraph, retired `/init`, and template coverage.
