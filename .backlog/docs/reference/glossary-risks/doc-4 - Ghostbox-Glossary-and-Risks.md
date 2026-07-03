---
id: doc-4
title: Ghostbox Glossary and Risks
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-03 19:28'
tags:
  - ghostbox
  - glossary
  - risks
  - safety
  - verification
  - forbin
---
# Ghostbox Glossary and Risks

Type: glossary, risk register
Tags: ghostbox, glossary, risks, safety, verification, forbin

## Glossary

- **Ghostbox**: this CLI and workflow package; installs agent-assisted coding workflow artifacts into target repositories.
- **`gb`**: shipped binary built from `src/main.ts` into `dist/main.js`.
- **`gb init`**: main command that initializes selected targets in the current repository.
- **`--no-backlog-auto-commit`**: `gb init` flag that leaves Backlog.md `autoCommit` unchanged; without it, the `backlog` target enables `autoCommit` after initialization.
- **`gb model`**: model-management command. Without subcommands it opens a full-screen TUI; `list`, `set`, `set-default`, and `set-small` are scriptable forms for persistent `.opencode/opencode.json` defaults.
- **Model picker options**: choices shown by the `gb model` TUI when editing a row. Options are loaded from `opencode models` when available and merged with local repo model values. Editing is provider-first, then model-scoped; both pickers are filterable and scroll-windowed. Custom entry remains available with Tab.
- **Init target**: one selectable bootstrap unit: `codegraph`, `backlog`, `tools`, `icculus`, `forbin`, or `scribe`.
- **`InitFeature`**: interface implemented by each target; includes `target`, optional external `command`, `description`, and `run` behavior. Feature `run` methods receive `InitOptions` for option-dependent behavior such as Backlog auto-commit opt-out.
- **Managed marker**: HTML comment such as `<!-- ghostbox:managed forbin -->` or `<!-- ghostbox:managed model-router -->` that proves Ghostbox owns a generated file path.
- **Managed block**: `AGENTS.md` block delimited by `<!-- ghostbox:start NAME -->` and `<!-- ghostbox:end NAME -->`.
- **CodeGraph**: repository indexing/exploration tool initialized by the `codegraph` target and preferred before grep/read when available.
- **Backlog.md / Backlog**: CLI-backed task, docs, and decision system initialized by the `backlog` target.
- **Backlog auto-commit**: Backlog.md `autoCommit` config. Ghostbox enables it by default for the `backlog` init target by running `backlog config set autoCommit true` after `backlog init`; `--no-backlog-auto-commit` opts out.
- **opencode MCP tools**: configured tool integrations in `.opencode/opencode.json`; Ghostbox installs Playwright and Context7 entries.
- **`gb-model-router`**: generated opencode plugin installed by the `tools` target at `.opencode/plugin/gb-model-router.ts`; it lists provider/model state and applies temporary active-session model overrides when opencode hook shapes allow it.
- **Persistent model defaults**: repo-local opencode defaults in `.opencode/opencode.json` (`model`, `small_model`, and `agent.<name>.model`). Running opencode sessions need restart to pick them up.
- **Session model overrides**: in-memory `gb-model-router` overrides for the active opencode process. They do not edit `.opencode/opencode.json` and disappear on restart.
- **icculus**: planning-only agent that turns substantial work into Backlog tasks and supports `/icculus` and `/interrogate`.
- **forbin**: Backlog task execution orchestrator. Normal/main Forbin execution is single-task: it works one assigned Backlog task, reports a terminal state, and stops unless the user explicitly asks for another task or invokes `/forbin-loop`.
- **`/forbin-loop`**: explicit multi-task Forbin loop command. It runs a dependency-aware serial queue with a `gb-forbin-loop` controller and fresh `gb-task-runner` worker context per task.
- **Forbin terminal state**: the final result Forbin reports for a task: `done`, `blocked`, `failed`, `needs-split`, or `unsafe`.
- **`needs-split`**: Forbin terminal state for oversized, ambiguous, or multi-subsystem tasks that should not be implemented in the current pass and need approved Backlog subdivision.
- **Task-size preflight**: Forbin check performed before implementation file edits. It classifies work as `ready`, `needs-split`, `blocked`, or `unsafe`.
- **Worker agents**: `gb-scout`, `gb-librarian`, `gb-oracle`, `gb-builder`, `gb-tester`, and loop-specific `gb-task-runner`.
- **`gb-forbin-loop`**: hidden loop controller agent installed by the `forbin` target. It owns queue ordering, dependency graph evaluation, skip/pause decisions, worktree safety checks, and loop reporting.
- **`gb-task-runner`**: hidden per-task worker agent installed by the `forbin` target. It owns exactly one Backlog task inside `/forbin-loop` and returns a structured summary to the controller.
- **`gb-ui-debug`**: opt-in Playwright-oriented UI debugging skill.

## Risk register

### Writes into user repositories

`gb init` writes to target repositories, including `AGENTS.md`, `.opencode/**`, `.backlog/`, Backlog.md project configuration, and CodeGraph state. Safety depends on the Git-root guard, managed markers, structured JSON conflict checks, opt-out flags for opinionated defaults, and idempotent behavior.

Verification evidence: tests for `assertGitRoot`, managed templates, managed blocks, opencode conflict refusal, model-router plugin conflict refusal, Backlog auto-commit default/opt-out behavior, and feature installs in `test/init.test.ts`.

### Model option discovery dependency

`gb model` uses `opencode models` to offer authenticated/configured provider model choices. If the `opencode` CLI is missing, unauthenticated, or changes output format, discovery may return no options.

Mitigation: discovery is isolated behind parser/helper tests, the TUI falls back to local model values, and custom provider/model entry remains available.

### Long model catalogs

Authenticated provider catalogs can contain many model options. A flat list is difficult to navigate and can overflow the terminal.

Mitigation: `gb model` uses provider-first selection plus scroll-windowed, filterable provider/model pickers with position/count and visible-range indicators.

### Model config boundary confusion

There are two model-control layers: persistent `gb model` writes to `.opencode/opencode.json`, while `gb-model-router` stores active-session overrides in memory. Confusing them can make a model appear changed only until opencode restarts, or make a persistent change appear inactive until a running session is restarted.

Mitigation: user-facing messages and docs must keep the persistent-vs-session boundary explicit.

### Template source-of-truth drift

Installed `.opencode/**` files in this repo are artifacts, while source templates live in `src/features/*.ts`. Editing installed files directly can create drift and weak tests.

Mitigation: update template functions and matching tests together.

### Target registry drift

Adding/removing an init target requires coordinated changes in the type union, default list, feature registry, Commander help, README, docs, and tests. Missing any one can produce user-facing inconsistency.

Mitigation: follow the target-change checklist in `Ghostbox Workflows and Conventions`.

### External command availability

Only selected features with non-null `command` are preflighted. Currently this covers `codegraph` and `backlog`; changes to external behavior must keep `InitFeature.command` accurate.

### Backlog reinitialization behavior

When `.backlog/` exists, `backlogFeature` omits fixed `--backlog-dir` and `--config-location` flags. This protects existing projects from directory/config-location churn, but the feature still applies Ghostbox default Backlog.md `autoCommit` by running `backlog config set autoCommit true` unless `--no-backlog-auto-commit` is passed.

Mitigation: use `--no-backlog-auto-commit` when bootstrapping an existing Backlog project that should preserve a disabled or team-managed `autoCommit` setting. Keep tests covering both default and opt-out behavior.

### Documentation freshness

README, AGENTS.md, Backlog docs, template strings, and tests all describe workflow behavior. Code should be treated as current if docs conflict, and Scribe should refresh durable docs after behavior changes.

### Forbin approval laundering

Scribe documentation approval during Forbin finalization can be misread as approval to continue implementation. This risks starting unrelated or downstream work after the user only approved doc maintenance.

Mitigation: normal/main Forbin execution is single-task and must stop after reporting a terminal state. Documentation approval authorizes only current-task documentation maintenance. Multi-task execution requires explicit `/forbin-loop`.

### Oversized task context bloat

Large or ambiguous Backlog tasks can overload a single agent context and encourage hidden scope expansion.

Mitigation: Forbin performs task-size preflight before implementation edits. `needs-split`, `blocked`, and `unsafe` do not proceed to implementation in that pass. Internal slices are allowed only within the assigned task and recorded plan.

### Loop dependency drift

A multi-task loop can produce invalid work if it attempts downstream tasks after an upstream task is skipped, blocked, failed, left unfinalized, `needs-split`, or `unsafe`.

Mitigation: `/forbin-loop` owns dependency graph evaluation and downstream skip propagation. Dependencies outside the requested queue proceed only when already `Done`; otherwise the loop skips or pauses with explanation.

## Unknowns

- No release/publish workflow beyond local `pnpm build` is documented.
- No CI configuration was found during this mapping.
- Compatibility outside Linux/macOS shells is only partially visible; `commandExists` has a Windows branch, but the main workflow appears optimized for local CLI use.

## Evidence

- `README.md` usage, installed workflow, safety, development, and Backlog Initialization sections.
- `AGENTS.md` project guidance.
- `src/program.ts`, `src/commands/init.ts`, `src/commands/model.ts`, `src/commands/model-discovery.ts`, and `src/commands/model-tui.ts`.
- `src/features/backlog.ts`, `src/features/tools.ts`, `src/features/model-router.ts`, `src/features/icculus.ts`, `src/features/forbin.ts`, `src/features/scribe.ts`, and `src/features/agents.ts`.
- `src/lib/managed-template.ts`, `src/lib/git.ts`, and `test/init.test.ts`.
- TASK-16, TASK-17, and TASK-18 for the current Forbin workflow semantics.
