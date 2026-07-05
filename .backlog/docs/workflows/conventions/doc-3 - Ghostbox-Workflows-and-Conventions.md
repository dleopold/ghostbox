---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-05 14:23'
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
- Run CLI from source: `pnpm dev -- init --help` or `pnpm dev -- init [targets...] [--force] [--no-backlog-auto-commit]`.
- Backlog init defaults to enabling Backlog.md auto-commit after `backlog init`; pass `--no-backlog-auto-commit` to leave that setting unchanged.
- Open repo model TUI: `pnpm dev -- model`.
- Script model config: `pnpm dev -- model list`, `pnpm dev -- model set <agent> <provider/model>`, `pnpm dev -- model set-default <provider/model>`, and `pnpm dev -- model set-small <provider/model>`.
- Diagnostics: `pnpm check`.
- Typecheck: `pnpm typecheck`.
- Tests: `pnpm test`.
- Build: `pnpm build`.
- Focused init target parsing test: `pnpm vitest run test/init.test.ts -t "parseInitTargets"`.
- Focused Backlog/init behavior tests: `pnpm vitest run test/init.test.ts -t "backlog|initCommand|feature commands|CLI"`.
- Focused Forbin workflow template tests: `pnpm vitest run test/init.test.ts -t "forbin"`.
- Focused Icculus and Forbin template tests: `pnpm vitest run test/init.test.ts -t "icculus templates|forbin templates"`.

Run `pnpm build` when changing CLI entrypoints, build config, or emitted package shape. If plain `pnpm` is unavailable in the shell, `corepack pnpm ...` is the observed working fallback.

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

## Model management workflow

- `gb model` edits persistent repo defaults in `.opencode/opencode.json`; restart opencode before expecting a running session to pick up those defaults.
- Agent-specific defaults are stored under `agent.<name>.model`; global defaults are `model` and `small_model`.
- The TUI may discover installed agent defaults from `.opencode/agent(s)/*.md`, but saves overrides to `.opencode/opencode.json` rather than editing generated managed agent files.
- The TUI picker uses `opencode models` when available so authenticated/configured provider models are selectable; it merges those options with local model values.
- Model editing is provider-first: choose a provider, then choose a model scoped to that provider. Both pickers are scroll-windowed, show position/count and visible range for long lists, and support type-to-filter.
- Keyboard behavior: `Enter` selects, typed characters filter, Backspace edits the filter, Escape returns to the previous step or cancels, and Tab opens custom provider/model entry.
- If opencode model discovery fails, the TUI should continue with local model options and a clear status message instead of blocking edits.
- The `gb-model-router` plugin handles active-session overrides only. Its overrides are in-memory, exposed through opencode tools, and disappear when opencode exits.
- If persistent config and active-session overrides disagree, treat the plugin override as temporary runtime state and `.opencode/opencode.json` as the durable default.

## Managed-file safety conventions

- Generated agent, command, skill, and plugin files use `writeManagedTemplate` and must include the expected `<!-- ghostbox:managed ... -->` marker.
- Ghostbox refuses to overwrite unmanaged files at managed paths, including `.opencode/plugin/gb-model-router.ts`.
- Obsolete generated files may be removed only through managed-marker-aware cleanup. Current stale cleanup removes `.opencode/command/forbin.md` and `.opencode/command/icculus.md` only when the matching Ghostbox managed marker is present; missing files and unmanaged user files are left alone.
- `AGENTS.md` uses named managed blocks via `upsertManagedBlock`, preserving surrounding user content.
- `.opencode/opencode.json` is patched as structured JSON; unrelated config is preserved, and conflicting Ghostbox MCP, task-routing, or model config shapes are refused.

## Source-of-truth convention for installed workflow files

Files under `.opencode/**` in this repository are installed workflow artifacts. To change generated content, edit the template functions under `src/features/*.ts` and update assertions in `test/init.test.ts`; do not treat installed `.opencode/**` files as the durable source of truth.

## Backlog and CodeGraph conventions for agents

- Use Backlog docs/decisions for durable repository knowledge. Prefer the `backlog` CLI; if it is unavailable but `.backlog/` exists, read `.backlog/docs/` and `.backlog/decisions/` directly and never edit `.backlog/**/*.md` by hand.
- Try `codegraph explore "..."` before grep/read for code exploration; do not rely on discovering `.codegraph/` because hidden or ignored directories may be missed.
- Normal plan/build workflows should not create Backlog tasks by default. Use the primary icculus agent for substantial planning/decomposition and the primary forbin agent for executing existing Backlog tasks.

## Icculus planning workflow

Icculus is the directly selectable planning-only Backlog workflow installed by the `icculus` target. Its source of truth is `src/features/icculus.ts`, with template assertions in `test/init.test.ts`. The `icculus` target installs the primary agent and `/interrogate`; it does not install a primary `/icculus` command shim.

- Icculus helps shape substantial work and converts plans into Backlog tasks only when the user explicitly asks or approves task creation.
- `/interrogate` is the deeper planning interview command and keeps targeting the icculus agent with no subtask override.
- Icculus does not implement code and does not use `gb-builder` or `gb-tester` for planning or implementation.
- Icculus should use a soft delegation checkpoint before committing to task boundaries. Delegation is encouraged when evidence would improve planning quality, but direct planning remains acceptable for simple, already-evidenced, low-overhead cases.
- Use `gb-scout` for read-only code evidence when relevant files, symbols, task boundaries, blast radius, or observed code behavior are unclear.
- Use `gb-librarian` when external documentation, framework/API behavior, version-specific contracts, provider semantics, or CLI semantics affect task scope.
- Use `gb-oracle` for high-risk critique, major ambiguity, architecture tradeoffs, destructive or irreversible choices, unclear terminology, and hidden scope expansion.
- Planning worker prompts must stay inside the explicit planning question, worker purpose, and requested evidence. Adjacent discoveries, possible extra files/docs/tasks, and broader implementation ideas are report-back material for Icculus and the user, not approval for workers to broaden their assignment.
- If a planning worker reports scope expansion, ambiguous ownership, forbidden/shared areas, extra files/docs/tasks, or needed plan changes, Icculus owns the next planning question or task-boundary update after user approval.
- Icculus-created tasks should define durable what, why, constraints, acceptance criteria, assumptions, dependencies, and verification expectations. They may include a suggested implementation approach when it improves handoff or user review, but that approach is advisory: Forbin must validate or revise it against current code and owns the executable Backlog Implementation Plan before non-trivial edits or worker delegation.

## Forbin execution workflows

Forbin is the directly selectable Backlog task execution workflow installed by the `forbin` target. Its source of truth is `src/features/forbin.ts`, with template assertions in `test/init.test.ts`. The `forbin` target installs the primary agent, worker agents, `/forbin-loop`, `/commit`, `/commit-push`, and `gb-ui-debug`; it does not install a primary `/forbin` command shim.

- Normal/main Forbin execution is single-task by default. Direct conversations with the primary Forbin agent should work exactly one assigned Backlog task, finalize it or report a terminal state, then stop.
- Scribe assessment or documentation-write approval during finalization authorizes only the documentation maintenance being discussed for the current task. It is not approval to start another implementation task.
- Forbin terminal states are `done`, `blocked`, `failed`, `needs-split`, and `unsafe`.
- Before implementation file edits begin, Forbin classifies task size and safety as `ready`, `needs-split`, `blocked`, or `unsafe`.
- `ready` may proceed to implementation. `needs-split`, `blocked`, and `unsafe` do not proceed to implementation in that pass.
- Forbin may create internal execution slices inside one assigned task, but those slices are not Backlog tasks and must stay inside the recorded task plan and one focused context.
- Before non-trivial edits or worker delegation, Forbin records the current executable how in the Backlog Implementation Plan. Icculus-created tasks define durable what, why, and constraints and may suggest an implementation approach for handoff, but Forbin validates or revises that approach against current code and owns the executable plan for the active task.
- Forbin uses a soft pre-implementation delegation checkpoint. Delegation is encouraged when it improves reliability, but direct execution is fine for small obvious one-file edits, already-known changes, or cases where delegation overhead would exceed the benefit.
- Use `gb-scout` for read-only exploration before editing when relevant files, blast radius, multi-module behavior, generated workflow or config changes, or prior failed attempts make direct editing less reliable.
- Use `gb-builder` for clear non-trivial implementation slices with owned files/modules, forbidden or shared areas, scope constraints, expected verification, and instructions to stop on conflicts instead of widening scope.
- Use `gb-tester` for focused test additions or repair with owned test files/modules, implementation assumptions, forbidden or shared areas, and expected diagnostics.
- Subagents work only within explicit prompt scope and their stated purpose. Adjacent discoveries are report-back material unless the caller explicitly assigned that work.
- Subagents stop and report back when work reveals scope expansion, ambiguous ownership, needed extra files/docs/tasks, forbidden/shared areas, or plan changes requiring primary-agent direction.
- `gb-builder` and `gb-tester` edit only delegated owned files/modules or tests; when a slice needs out-of-scope files, shared areas, production-code changes from a test slice, documentation/task changes, or plan changes, they report the conflict to Forbin instead of expanding the slice.
- Read-only workers such as `gb-scout`, `gb-librarian`, `gb-oracle`, and `gb-reviewer` keep findings scoped to the requested evidence, research, critique, or reviewed scope and return recommendations without redefining implementation scope, task ownership, or acceptance criteria.
- `gb-reviewer` inspects documentation only when docs are in the reviewed scope, acceptance criteria or Definition of Done references docs, docs are cited as evidence, or stale docs could materially invalidate the reviewed change. Otherwise possible doc drift is a non-blocking follow-up, not a broad audit.
- Forbin remains the parent owner when delegating: it verifies worker changes, diagnostics, acceptance criteria, scope boundaries, and any integration or fan-in work before recording progress or finalizing.
- Parent/orchestrator accountability stays with Forbin: Forbin owns plan updates, Backlog scope changes, follow-up task decisions, integration/fan-in verification, and acceptance-criteria completion.
- Worker prompts carry tactical slice instructions only. They must not redefine task acceptance criteria, durable what/why/constraints, implementation plans, follow-up task decisions, delegation prompts, or Backlog task scope.
- Oversized, ambiguous, or multi-subsystem tasks should be reported as `needs-split`. Forbin asks before creating or changing Backlog tasks. Auto-split behavior is opt-in, and split-and-run requires explicit approval.
- `/forbin-loop` is the explicit multi-task mode. It installs a user-visible hidden `gb-forbin-loop` controller and `gb-task-runner` worker templates.
- `/forbin-loop` is serial by default. The command targets `agent: gb-forbin-loop` with `subtask: false`; the controller owns queue ordering, dependency graph evaluation, skip/pause decisions, worktree safety checks, and the final loop report.
- `/commit` and `/commit-push` remain special command-mediated subagent workflows and keep `subtask: true`.
- Each loop task runs in a fresh focused `gb-task-runner` context. The worker owns exactly one Backlog task and returns a structured summary: task ID, terminal status, files changed, validation, finalization status, dependency or split implications, risks, and follow-up.
- If an upstream task is skipped, blocked, failed, left unfinalized, `needs-split`, or `unsafe`, downstream tasks that depend on it are skipped. Dependencies outside the requested queue may proceed only when already `Done`; otherwise the loop skips or pauses with explanation.
- Parallel implementation remains limited to explicit parallel-safe waves with non-overlapping ownership, clear forbidden/shared areas, independent branch verification, and final parent fan-in verification.

## Evidence

- `package.json` scripts and bin metadata.
- `README.md` requirements, usage, installed workflow, safety, development, and Backlog Initialization sections.
- `AGENTS.md` project guidance.
- `biome.json` and `tsup.config.ts`.
- `src/program.ts`, `src/commands/init.ts`, `src/commands/model.ts`, `src/commands/model-discovery.ts`, `src/commands/model-tui.ts`.
- `src/features/backlog.ts`, `src/lib/managed-template.ts`, `src/lib/managed-block.ts`, `src/features/tools.ts`, and `src/features/model-router.ts`.
- `src/features/icculus.ts` Icculus and `/interrogate` templates.
- `src/features/forbin.ts` Forbin, `/forbin-loop`, `/commit`, `/commit-push`, `gb-forbin-loop`, `gb-task-runner`, `gb-scout`, `gb-librarian`, `gb-oracle`, `gb-reviewer`, `gb-builder`, `gb-tester`, and `gb-ui-debug` templates.
- `test/init.test.ts` template, config, model, model discovery, provider-first picker, Backlog auto-commit, Icculus workflow, Forbin workflow, stale shim removal, and install coverage.
- TASK-16, TASK-17, TASK-18, TASK-20, TASK-21, TASK-22, TASK-23, and TASK-27 record the current Forbin, Icculus, loop, selective delegation, hidden controller, and command-shim removal semantics.
