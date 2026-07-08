---
id: doc-4
title: Ghostbox Glossary and Risks
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-08 22:29'
tags:
  - ghostbox
  - glossary
  - risks
  - safety
  - verification
  - forbin
  - icculus
  - delegation
---
# Ghostbox Glossary And Risks

Type: glossary, risks
Tags: ghostbox, glossary, risks, safety, init, frontend, agents, delegation

## Glossary

- **`gb`**: shipped binary built from `src/main.ts` into `dist/main.js`.
- **`gb init`**: main command that initializes selected targets in the current repository.
- **Init target**: one selectable bootstrap unit. Default targets are `codegraph`, `backlog`, `tools`, `frontend`, `icculus`, `forbin`, and `scribe`.
- **`frontend` target**: local template target that installs `.opencode/agent/designer.md` and `.opencode/skills/gb-frontend-design/SKILL.md` with Ghostbox managed frontmatter.
- **designer**: primary frontend/UI implementation and refinement agent installed by the `frontend` target. Designer handles design-intensive web UI work, loads `gb-frontend-design` when useful, and uses browser tooling only through explicit `gb-ui-debug` verification or debugging.
- **`gb-frontend-design`**: reusable frontend design craft skill for distinctive, production-grade web interfaces, responsive layouts, components, pages, dashboards, and visual polish.
- **`gb-ui-debug`**: opt-in Playwright-oriented UI debugging skill installed by the `forbin` target. It is for browser verification, screenshots, interaction reproduction, console logs, and network inspection, not ordinary design work.
- **Designer model default**: no provider-specific model is hardcoded in generated designer templates. Users can configure a stronger persistent model with `gb model set designer <provider/model>`.
- **`--backlog-auto-commit`**: `gb init` flag that explicitly opts in to Backlog.md `autoCommit` by running `backlog config set autoCommit true` after `backlog init`.
- **`gb model`**: model-management command. Without subcommands it opens a full-screen TUI; `list`, `set`, `set-default`, and `set-small` are scriptable forms for persistent `.opencode/opencode.json` defaults.
- **`InitFeature`**: interface implemented by each target; includes `target`, optional external `command`, `description`, and `run` behavior.
- **Required-command preflight**: `src/commands/init.ts` check over selected features whose `InitFeature.command` is non-null. The current required external command is `backlog`; CodeGraph is optional and checks availability at runtime.
- **Managed ownership metadata**: proof that Ghostbox owns a generated file path and may update or remove it. Markdown workflow artifacts use frontmatter such as `ghostbox: { managed: forbin }` written as a YAML block. Legacy HTML comments remain accepted for upgrades and stale cleanup.
- **Managed block**: `AGENTS.md` block delimited by `<!-- ghostbox:start NAME -->` and `<!-- ghostbox:end NAME -->`.
- **Managed stale-file removal**: deletion of obsolete generated files only after confirming expected Ghostbox ownership metadata. Missing or unmanaged user files are preserved.
- **CodeGraph**: optional repository indexing/exploration tool. When available, the `codegraph` target initializes or syncs the local index.
- **Backlog.md / Backlog**: CLI-backed task, docs, and decision system initialized by the `backlog` target.
- **Visible `.backlog` diffs**: expected normal state for Ghostbox agent workflows when Backlog auto-commit has not been explicitly enabled.
- **opencode MCP tools**: configured tool integrations in `.opencode/opencode.json`; Ghostbox installs Playwright and Context7 entries.
- **`gb-model-router`**: generated opencode plugin installed by the `tools` target. It lists provider/model state and applies temporary active-session model overrides.
- **Scribe**: repo-documentation agent installed by the `scribe` target. Scribe curates durable non-derivable repository knowledge in Backlog docs/decisions.
- **icculus**: directly selectable planning-only agent that turns substantial work into Backlog tasks when asked or approved.
- **forbin**: directly selectable Backlog task execution orchestrator. Normal/main Forbin execution is single-task unless the user explicitly asks for another task or invokes `/forbin-loop`.
- **Worker agents**: `gb-scout`, `gb-librarian`, `gb-oracle`, `gb-reviewer`, `gb-builder`, `gb-tester`, and loop-specific `gb-task-runner`.

## Risk Register

### Writes Into User Repositories

`gb init` writes to target repositories, including `AGENTS.md`, `.opencode/**`, `.backlog/`, Backlog.md project configuration, and optional CodeGraph state. Safety depends on the Git-root guard, managed ownership metadata, structured JSON conflict checks, explicit opt-in flags for opinionated defaults, idempotent behavior, and managed-only stale file removal.

Verification evidence: tests for `assertGitRoot`, managed templates, frontmatter-managed Markdown artifacts, legacy marker compatibility, managed stale-file removal, managed blocks, opencode conflict refusal, optional CodeGraph init/sync/skip behavior, Backlog auto-commit default preserve and explicit opt-in behavior, frontend workflow install and unmanaged overwrite refusal, and feature installs in `test/init.test.ts`.

### Frontend Browser Boundary Drift

The frontend design workflow can be confused with browser debugging. Design work should start from code, product context, existing UI systems, and design craft. Browser tooling should be used only when verification, screenshots, interaction debugging, console/network inspection, or explicit user/task requirements make it useful.

Mitigation: designer and `gb-frontend-design` templates distinguish design work from `gb-ui-debug`, and they require asking before launching dev servers, logging into accounts, using credentials, changing persisted data, submitting side-effectful forms, installing packages, or taking stateful browser actions.

### Provider Model Drift

High-quality UI design may benefit from a stronger model, but generated templates must not choose a provider-specific model for users.

Mitigation: designer templates omit `model:` frontmatter and docs point to `gb model set designer <provider/model>` for opt-in configuration.

### Template Source-Of-Truth Drift

Installed `.opencode/**` files in this repo are artifacts, while source templates live in `src/features/*.ts`. Editing installed files directly can create drift and weak tests.

Mitigation: update template functions and matching tests together. Generated Markdown workflow artifacts should carry `ghostbox.managed` frontmatter; the model-router plugin keeps its comment marker.

### Target Registry Drift

Adding or removing an init target requires coordinated changes in the type union, default list, feature registry, Commander help, README, Backlog docs, compact `AGENTS.md` guidance, and tests. Missing any one can produce user-facing inconsistency.

Mitigation: follow the target-change checklist in `Ghostbox Workflows and Conventions`.

### External Command Availability

Only selected features with non-null `command` are preflighted. Currently this covers `backlog`. CodeGraph is optional and is checked by the `codegraph` target at runtime.

### Backlog Diff Visibility Expectations

Backlog.md task, doc, and decision edits may appear as `.backlog` working-tree changes after normal agent workflows. This is expected when Backlog auto-commit is not enabled and supports review, finalization, and normal commit workflow clarity.

### Documentation Freshness

README, AGENTS.md, Backlog docs, template strings, and tests all describe workflow behavior. Code should be treated as current if docs conflict, and durable docs should be refreshed after behavior changes such as generated command additions, removals, routing changes, or workflow default reversals.

### Worker Scope Laundering

Worker prompts can accidentally redefine the Backlog task, broaden acceptance criteria, or let adjacent discoveries become unapproved work.

Mitigation: Icculus owns durable planning content, Forbin owns executable implementation planning, and worker prompts carry only tactical slice instructions. Subagents must stay within explicit prompt scope and report scope expansion.

## Suggested Search Terms

- `glossary`, `risk register`, `frontend target`, `designer agent`, `gb-frontend-design`, `gb-ui-debug`, `managed ownership metadata`, `target registry drift`, `template source of truth`, `documentation freshness`.

## Open Questions And Freshness Notes

- Frontend design workflow is a default init target as of TASK-36.
- Browser inspection remains opt-in through `gb-ui-debug` and is not part of ordinary design work.
- Backlog auto-commit is opt-in; visible `.backlog` diffs are normal unless a user explicitly runs `gb init --backlog-auto-commit`.
- The repo-map doc was retired in TASK-33; repo structure is re-derivable from code.

## Evidence

- `src/commands/init.ts` and `src/program.ts` for feature registry, defaults, preflight, and target help.
- `src/features/frontend.ts`, `src/features/forbin.ts`, `src/features/tools.ts`, `src/features/scribe.ts`, and `src/features/icculus.ts` for workflow templates.
- `test/init.test.ts` for template, delegation, target parsing, and safety-gate assertions.
