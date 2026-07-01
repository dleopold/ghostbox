---
id: doc-1
title: Ghostbox Core Goal
type: readme
created_date: '2026-07-01 04:18'
updated_date: '2026-07-01 04:22'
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

Ghostbox is a personal TypeScript ESM CLI for bootstrapping a standard agent-assisted coding workflow into repositories. The shipped binary is `gb`, and the main user-facing command is `gb init`.

## Audience

- Primary: the repo owner and agents working in repositories that should use the Ghostbox workflow.
- Secondary: future maintainers updating the generated opencode/Backlog/CodeGraph workflow templates.

## Success criteria

- `gb init` installs the selected workflow targets idempotently and conservatively.
- The default target order is `codegraph`, `backlog`, `tools`, `icculus`, `forbin`, `scribe`.
- Target repositories receive CodeGraph guidance, Backlog.md task/docs/decision guidance, opencode MCP tools, planning/execution/documentation agents, commands, and opt-in UI debugging support.
- Generated workflow files are visibly Ghostbox-managed and safe to refresh.

## Constraints and non-goals

- `gb init` must run from the Git repository root unless `--force` is passed.
- Do not overwrite unmanaged user files; managed agent/command/skill files must contain their `<!-- ghostbox:managed ... -->` marker before Ghostbox may replace them.
- `AGENTS.md` should remain operational guidance, not a project encyclopedia; durable repository knowledge belongs in Backlog docs and decisions.
- Browser/UI debugging is opt-in through `gb-ui-debug`; Ghostbox should not launch it unless explicitly requested or required by a tracked task.

## Evidence

- `README.md` lines 3-5, 24-45, 78-84, 103-116.
- `package.json` lines 2-12, 14-22.
- `src/commands/init.ts` lines 59-74, 101-135.
- `src/lib/managed-template.ts` lines 4-30.
- `src/lib/git.ts` lines 21-47.
