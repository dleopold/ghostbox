---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-08 22:28'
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
Tags: ghostbox, workflows, conventions, verification, safety, generated-files, init, frontend, forbin, icculus, delegation

## Development Commands

Use pnpm. The lockfile and package metadata declare `pnpm@9.15.9` and Node `>=20`.

Common commands:

- Install dependencies: `pnpm install`.
- Run CLI from source: `pnpm dev -- init --help` or `pnpm dev -- init [targets...] [--force] [--backlog-auto-commit]`.
- Backlog init preserves Backlog.md `autoCommit` by default after `backlog init`; pass `--backlog-auto-commit` to opt in to automatic Backlog commits.
- Open repo model TUI: `pnpm dev -- model`.
- Script model config: `pnpm dev -- model list`, `pnpm dev -- model set <agent> <provider/model>`, `pnpm dev -- model set-default <provider/model>`, and `pnpm dev -- model set-small <provider/model>`.
- Diagnostics: `pnpm check`.
- Typecheck: `pnpm typecheck`.
- Tests: `pnpm test`.
- Build: `pnpm build`.
- Focused init target parsing test: `pnpm vitest run test/init.test.ts -t "parseInitTargets"`.
- Focused init and template tests: `pnpm vitest run test/init.test.ts -t "parseInitTargets|frontend templates|initCommand|CLI"`.

Run `pnpm build` when changing CLI entrypoints, build config, emitted package shape, or default CLI/init surface.

## Formatting And Linting

Biome owns lint and format. `biome.json` enables recommended lint rules, import organization, and tab indentation. `pnpm check` is diagnostic and `pnpm format` writes formatting changes. Biome ignores `dist`, `node_modules`, `.codegraph`, `.backlog`, and `.opencode`.

## Adding Or Changing Init Targets

When adding a target or changing user-facing init behavior, update all of these together:

- `InitTarget` union in `src/commands/init.ts` when target names change.
- `DEFAULT_TARGETS` if default target selection changes.
- `FEATURES` registry in `src/commands/init.ts`.
- `InitOptions`, `InitFeatureContext`, and feature option/context forwarding in `src/commands/init.ts` when feature behavior depends on CLI options, UI, or optional command availability.
- Commander help/options in `src/program.ts`.
- Assertions and install behavior in `test/init.test.ts`.
- README target list and workflow description when user-facing behavior changes.
- Backlog durable docs and compact `AGENTS.md` project guidance when operational defaults change.

External preflight commands should be required only for selected features whose `InitFeature.command` is non-null. Current required external preflight target: `backlog`. CodeGraph is optional and checks command availability inside `src/features/codegraph.ts` at runtime.

## Init Targets

`gb init` defaults to targets in this order: `codegraph`, `backlog`, `tools`, `frontend`, `icculus`, `forbin`, `scribe`.

- `codegraph`: optional CodeGraph index init or sync when the `codegraph` CLI exists.
- `backlog`: Backlog.md init with Ghostbox defaults and explicit opt-in for Backlog auto-commit.
- `tools`: opencode MCP, task policy, and model-router plugin setup.
- `frontend`: installs the primary `designer` agent and reusable `gb-frontend-design` skill for design-intensive web UI work. Browser inspection remains opt-in through `gb-ui-debug`; designer templates must not hardcode provider-specific models. Users can set a stronger designer model with `gb model set designer <provider/model>`.
- `icculus`: planning-only Backlog task creation and `/interrogate`.
- `forbin`: Backlog task execution, worker agents, commit workflows, `gb-ui-debug`, and parallel wave skill.
- `scribe`: Backlog docs/decisions curator plus `/init-gb` and `/map-repo`.

## Repo Structure Is Re-Derivable

Repository structure is re-derivable from source and CodeGraph when installed. Read `src/main.ts` to `src/program.ts` to `src/commands/init.ts` and the `src/features/*.ts` registry directly, or ask Scribe to generate a repo-map doc on explicit request. Durable docs record only non-derivable knowledge: core goal, workflows/conventions, and glossary/risks/invariants.

## Source-Of-Truth Convention For Installed Workflow Files

Files under `.opencode/**` in this repository are installed workflow artifacts. To change generated content, edit the template functions under `src/features/*.ts` and update assertions in `test/init.test.ts`; do not treat installed `.opencode/**` files as the durable source of truth.

Generated Markdown workflow files, including `.opencode/agent/*.md`, `.opencode/command/*.md`, and `.opencode/skills/**/SKILL.md`, use `writeManagedTemplate` and carry `ghostbox.managed` frontmatter. Legacy HTML managed markers remain accepted for upgrades and stale-file cleanup. Ghostbox refuses to overwrite unmanaged files at managed paths.

## Model Management Workflow

`gb model` edits persistent repo defaults in `.opencode/opencode.json`; restart opencode before expecting a running session to pick up those defaults. Agent-specific defaults are stored under `agent.<name>.model`, so designer model selection is configured with `gb model set designer <provider/model>`. The `gb-model-router` plugin handles active-session overrides only; those overrides are in-memory and disappear when opencode exits.

## Backlog And Optional CodeGraph Conventions For Agents

Use Backlog docs and decisions for durable repository knowledge. Prefer the `backlog` CLI; if it is unavailable but `.backlog/` exists, read `.backlog/docs/` and `.backlog/decisions/` directly and never edit `.backlog/**/*.md` by hand.

Ghostbox leaves Backlog.md `autoCommit` unchanged by default. Agents and users should expect `.backlog` task/doc/decision edits to remain visible in the working diff until the normal commit step unless `--backlog-auto-commit` was explicitly used.

Ghostbox does not insert CodeGraph exploration instructions. If CodeGraph is installed into opencode separately, its own global guidance controls when agents use it. Ghostbox workers should choose the cheapest useful local exploration path and must not require optional CodeGraph support.

## Workflow Agent Summary

- `designer` implements and refines frontend/UI work. It loads `gb-frontend-design` for design-intensive UI changes, asks before dev servers, account login, credentials, package installs, or stateful browser actions, and uses `gb-ui-debug` only for browser verification/debugging.
- `icculus` plans substantial work and creates Backlog tasks only when the user asks or approves.
- `forbin` executes one assigned Backlog task by default, records implementation plans for non-light work, verifies acceptance criteria, and finalizes task state.
- Scribe curates durable non-derivable Backlog docs and decisions and updates `AGENTS.md` only through `/init-gb`.
- Tactical workers should receive scoped prompts and should not mutate Backlog.

## Suggested Search Terms

- `workflows`, `verification commands`, `init target checklist`, `frontend target`, `designer agent`, `managed-file safety`, `model management`, `template source of truth`, `Backlog auto-commit opt-in`, `light task tier`.

## Open Questions And Freshness Notes

- Backlog auto-commit is opt-in as of TASK-26; visible `.backlog` diffs are normal unless a user explicitly runs `gb init --backlog-auto-commit`.
- Frontend design workflow is a default init target as of TASK-36. Browser inspection remains opt-in through `gb-ui-debug`.
- The repo-map doc was retired in TASK-33; repo structure is re-derivable from code.

## Evidence

- `src/commands/init.ts` and `src/program.ts` for target registry, defaults, preflight, and CLI surface.
- `src/features/frontend.ts`, `src/features/forbin.ts`, `src/features/scribe.ts`, and `src/features/icculus.ts` for workflow templates.
- `test/init.test.ts` for template, target parsing, default behavior, and safety-gate assertions.
