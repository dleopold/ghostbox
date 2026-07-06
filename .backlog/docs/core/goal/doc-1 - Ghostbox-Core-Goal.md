---
id: doc-1
title: Ghostbox Core Goal
type: readme
created_date: '2026-07-01 04:18'
updated_date: '2026-07-06 18:40'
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
- Secondary: future maintainers updating the generated opencode, Backlog, CodeGraph, model-management, and workflow templates.

## Success criteria

- `gb init` installs the selected workflow targets idempotently and conservatively.
- The default target order is `codegraph`, `backlog`, `tools`, `icculus`, `forbin`, `scribe`.
- Target repositories receive CodeGraph guidance, Backlog.md task/docs/decision guidance, opencode MCP tools, the managed `gb-model-router` active-session plugin, planning/execution/documentation agents, commands, and opt-in UI debugging support.
- `gb model` can inspect and change persistent `.opencode/opencode.json` model defaults without editing generated managed agent files.
- Generated workflow files carry Ghostbox ownership metadata and are safe to refresh.

## Constraints and non-goals

- `gb init` must run from the Git repository root unless `--force` is passed.
- Do not overwrite unmanaged user files; generated Markdown agent, command, and skill files must contain `ghostbox.managed` frontmatter before Ghostbox may replace them. Legacy HTML managed markers remain accepted for upgrades, and the TypeScript model-router plugin still uses a comment marker.
- `AGENTS.md` should remain operational guidance, not a project encyclopedia; durable repository knowledge belongs in Backlog docs and decisions.
- Persistent model defaults changed by `gb model` require opencode restart for running sessions; temporary active-session overrides belong to the `gb-model-router` plugin and disappear when opencode exits.
- Browser/UI debugging is opt-in through `gb-ui-debug`; Ghostbox should not launch it unless explicitly requested or required by a tracked task.

## Evidence

- `README.md` usage, installed workflow, safety, and development sections.
- `AGENTS.md` project guidance commands, codebase shape, and workflow notes.
- `package.json` bin and scripts.
- `src/program.ts` Commander wiring for `gb init` and `gb model`.
- `src/commands/init.ts`, `src/commands/model.ts`, and `src/commands/model-tui.ts`.
- `src/features/tools.ts`, `src/features/model-router.ts`, and `src/lib/managed-template.ts`.
- `src/features/icculus.ts`, `src/features/forbin.ts`, and `src/features/scribe.ts` managed frontmatter templates.
- `test/init.test.ts` model, tools, and template coverage.
