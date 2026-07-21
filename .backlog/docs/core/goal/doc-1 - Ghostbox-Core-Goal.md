---
id: doc-1
title: Ghostbox Core Goal
type: readme
created_date: '2026-07-01 04:18'
updated_date: '2026-07-21 15:21'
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
- The default target order is `codegraph`, `backlog`, `tools`, `frontend`, `icculus`, `forbin`, `scribe`.
- CodeGraph is optional: when available, the `codegraph` target initializes or syncs the repository index; when unavailable, Ghostbox reports how to install it separately and continues without CodeGraph guidance.
- Target repositories receive Backlog task/docs/decision guidance, opencode MCP tools, the managed model-router plugin, planning/execution/documentation agents, commands, and explicit opt-in UI checking support.
- The `forbin` target installs tactical workers, `/forbin-loop`, explicit `/curate-tests`, commit commands, and lazy UI-check and parallel-wave skills.
- Direct checks run only when the current user request or assigned Backlog task explicitly requires browser/UI validation. Only then do they discover stable approved lifecycle defaults lazily from one exact-title `Direct UI Check Configuration` Backlog document. Normal Forbin owns any visible setup interview; the loop keeps that interview in its visible controller and resumes with a fresh worker.
- The `scribe` target installs Scribe and `/map-repo` as the single repository context refresh while preserving opencode vanilla `/init` and removing only managed legacy `/init-gb` and retired Ghostbox overrides.
- `gb model` can inspect and change persistent `.opencode/opencode.json` model defaults without editing generated managed agent files.
- Generated workflow files carry Ghostbox ownership metadata and are safe to refresh.

## Constraints And Non-Goals

- `gb init` must run from the Git repository root unless `--force` is passed.
- Only selected features whose `InitFeature.command` is non-null are required-command preflighted; currently the required external command is `backlog`. CodeGraph is checked at feature runtime.
- Do not overwrite unmanaged user files. Generated Markdown agent, command, and skill files require `ghostbox.managed` ownership; legacy HTML markers remain accepted for upgrades.
- `AGENTS.md` remains compact operational guidance. Durable non-derivable knowledge belongs in Backlog docs and decisions; repo maps and architecture docs are produced only on explicit request.
- Browser/UI checks are always explicit opt-in through `gb-ui-check`: run them only when the current user request or assigned Backlog task explicitly requires browser/UI validation. Direct UI Check Configuration supplies lifecycle defaults only and never authorizes a check. Configuration discovery performs no browser, app, package, or agent-browser setup, and persisted defaults never authorize production, credentials, real accounts, destructive effects, payments, external messages, or shared data.
- `/curate-tests` changes only approved tests and directly necessary fixtures by default. It does not silently change production code, dependencies, frameworks, CI, coverage configuration, snapshots, Backlog tasks, or git state.
- Persistent model changes require opencode restart; active-session router overrides are temporary.

## Suggested Search Terms

`core goal`, `gb init targets`, `optional CodeGraph`, `map-repo`, `Direct UI Check Configuration`, `curate-tests`, `opencode model defaults`, `managed templates`.

## Open Questions And Freshness Notes

- `/map-repo` superseded the former `/init-gb` split in TASK-50 and now reconciles durable docs plus the managed `AGENTS.md` project block when evidence warrants a change.
- TASK-49 added interview-backed direct-check defaults; TASK-51 added explicit whole-suite curation through the existing `gb-tester`.
- No durable architecture decision is required for these workflow contracts; their source of truth is the generated template code and task acceptance evidence.

## Evidence

- `src/commands/init.ts` and `src/program.ts` for target and CLI behavior.
- `src/features/forbin.ts`, `src/features/scribe.ts`, and `src/features/agents.ts` for workflow templates and compact guidance.
- `README.md`, `test/init.test.ts`, and `test/agent-browser-workflow.test.ts` for user guidance and regression coverage.
