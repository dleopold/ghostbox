---
id: doc-4
title: Ghostbox Glossary and Risks
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-06 19:01'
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
Tags: ghostbox, glossary, risks, safety, init, agents, delegation

## Glossary

- **`gb`**: shipped binary built from `src/main.ts` into `dist/main.js`.
- **`gb init`**: main command that initializes selected targets in the current repository.
- **`--no-backlog-auto-commit`**: `gb init` flag that leaves Backlog.md `autoCommit` unchanged; without it, the `backlog` target enables `autoCommit` after initialization.
- **`gb model`**: model-management command. Without subcommands it opens a full-screen TUI; `list`, `set`, `set-default`, and `set-small` are scriptable forms for persistent `.opencode/opencode.json` defaults.
- **Model picker options**: choices shown by the `gb model` TUI when editing a row. Options are loaded from `opencode models` when available and merged with local repo model values. Editing is provider-first, then model-scoped; both pickers are filterable and scroll-windowed. Custom entry remains available with Tab.
- **Init target**: one selectable bootstrap unit: `codegraph`, `backlog`, `tools`, `icculus`, `forbin`, or `scribe`.
- **`InitFeature`**: interface implemented by each target; includes `target`, optional external `command`, `description`, and `run` behavior. Feature `run` methods receive `InitOptions` and `InitFeatureContext` for option-dependent behavior, UI, and optional command checks.
- **Required-command preflight**: `src/commands/init.ts` check over selected features whose `InitFeature.command` is non-null. The current required external command is `backlog`; CodeGraph is optional and is checked by `src/features/codegraph.ts` at runtime.
- **Managed ownership metadata**: proof that Ghostbox owns a generated file path and may update or remove it. Markdown workflow artifacts use frontmatter such as `ghostbox: { managed: forbin }` written as a YAML block. Legacy HTML comments such as `<!-- ghostbox:managed forbin -->` remain accepted for upgrades and stale cleanup. The generated TypeScript model-router plugin still uses a comment marker.
- **Managed block**: `AGENTS.md` block delimited by `<!-- ghostbox:start NAME -->` and `<!-- ghostbox:end NAME -->`.
- **Managed stale-file removal**: deletion of an obsolete generated file only after confirming it contains expected Ghostbox ownership metadata. This is used for retired command shims and Scribe artifacts; missing or unmanaged user files are preserved.
- **CodeGraph**: optional repository indexing/exploration tool. When the `codegraph` CLI is available, the `codegraph` target initializes a missing `.codegraph/` index or syncs an existing one. Ghostbox does not insert CodeGraph agent guidance; CodeGraph can install its own opencode guidance separately.
- **Backlog.md / Backlog**: CLI-backed task, docs, and decision system initialized by the `backlog` target.
- **Backlog auto-commit**: Backlog.md `autoCommit` config. Ghostbox enables it by default for the `backlog` init target by running `backlog config set autoCommit true` after `backlog init`; `--no-backlog-auto-commit` opts out.
- **opencode MCP tools**: configured tool integrations in `.opencode/opencode.json`; Ghostbox installs Playwright and Context7 entries.
- **`gb-model-router`**: generated opencode plugin installed by the `tools` target at `.opencode/plugin/gb-model-router.ts`; it lists provider/model state and applies temporary active-session model overrides when opencode hook shapes allow it.
- **Persistent model defaults**: repo-local opencode defaults in `.opencode/opencode.json` (`model`, `small_model`, and `agent.<name>.model`). Running opencode sessions need restart to pick them up.
- **Session model overrides**: in-memory `gb-model-router` overrides for the active opencode process. They do not edit `.opencode/opencode.json` and disappear on restart.
- **Scribe**: repo-documentation agent installed by the `scribe` target. Scribe curates durable repository knowledge in Backlog docs/decisions and updates `AGENTS.md` only during `/init-gb`.
- **`/map-repo`**: Scribe command that maps repository facts into Backlog docs. It does not update `AGENTS.md` and dry-run output is advisory only.
- **`/init-gb`**: Scribe command that runs the `/map-repo` documentation workflow and then refreshes the managed project block in `AGENTS.md` from the same evidence.
- **`/init`**: not a Ghostbox-managed command. Current Scribe templates intentionally keep `/init` available for opencode vanilla `AGENTS.md` setup by removing only retired managed `.opencode/command/init.md` files and preserving unmanaged ones.
- **icculus**: directly selectable planning-only agent that turns substantial work into Backlog tasks. The `icculus` target installs the primary agent and `/interrogate`, not a primary `/icculus` command shim.
- **`/interrogate`**: command that targets icculus for a deeper planning interview one decision at a time. It has no `subtask` override.
- **Icculus soft delegation checkpoint**: planning checkpoint where Icculus considers focused read-only workers when evidence would improve task quality. Use `gb-scout` for unclear files, symbols, task boundaries, blast radius, or code behavior; use `gb-librarian` for external docs, framework/API behavior, version contracts, provider semantics, or CLI semantics; use `gb-oracle` for high-risk critique. Direct planning remains acceptable when the request is simple or already evidenced.
- **forbin**: directly selectable Backlog task execution orchestrator. Normal/main Forbin execution is single-task: it works one assigned Backlog task, reports a terminal state, and stops unless the user explicitly asks for another task or invokes `/forbin-loop`. The `forbin` target installs the primary agent and special workflows, not a primary `/forbin` command shim.
- **Forbin pre-implementation delegation checkpoint**: execution checkpoint before non-trivial edits or worker delegation. Forbin records the executable how in the Backlog Implementation Plan, then decides whether direct execution is sufficient or whether `gb-scout`, `gb-builder`, or `gb-tester` would improve reliability.
- **Selective delegation**: policy that encourages focused worker agents when they improve planning or implementation reliability without making delegation mandatory. It includes direct-execution escape hatches for simple or already-evidenced work.
- **Subagent scope discipline**: worker-agent contract that subagents work only within explicit prompt scope and their stated purpose, treat adjacent discoveries as report-back material, and stop when work reveals scope expansion or plan changes requiring primary-agent direction.
- **Planning split**: Icculus-created tasks define durable what, why, constraints, acceptance criteria, dependencies, assumptions, and verification expectations. Forbin validates or revises the executable implementation plan against current code.
- **Parent accountability / fan-in verification**: when Forbin delegates, it remains responsible for verifying worker changes, diagnostics, acceptance criteria, scope boundaries, and any integration or fan-in work before recording progress or finalizing.
- **Direct-execution escape hatch**: explicit permission for Icculus or Forbin to proceed without spawning workers when the work is simple, already evidenced, obvious in blast radius, or delegation would add overhead without changing the plan or implementation.
- **`/forbin-loop`**: explicit multi-task Forbin loop command. It targets `agent: gb-forbin-loop` with `subtask: false` and runs a dependency-aware serial queue with a user-visible hidden `gb-forbin-loop` controller and fresh `gb-task-runner` worker context per task.
- **`/commit` / `/commit-push`**: explicit command-mediated git publication workflows. They target hidden subagents and keep `subtask: true`.
- **Forbin terminal state**: the final result Forbin reports for a task: `done`, `blocked`, `failed`, `needs-split`, or `unsafe`.
- **`needs-split`**: Forbin terminal state for oversized, ambiguous, or multi-subsystem tasks that should not be implemented in the current pass and need approved Backlog subdivision.
- **Task-size preflight**: Forbin check performed before implementation file edits. It classifies work as `ready`, `needs-split`, `blocked`, or `unsafe`.
- **Worker agents**: `gb-scout`, `gb-librarian`, `gb-oracle`, `gb-reviewer`, `gb-builder`, `gb-tester`, and loop-specific `gb-task-runner`.
- **`gb-forbin-loop`**: hidden loop controller subagent installed by the `forbin` target. It owns queue ordering, dependency graph evaluation, skip/pause decisions, worktree safety checks, and loop reporting; users should enter it through `/forbin-loop`, not direct agent selection.
- **`gb-task-runner`**: hidden per-task worker agent installed by the `forbin` target. It owns exactly one Backlog task inside `/forbin-loop` and returns a structured summary to the controller.
- **`gb-ui-debug`**: opt-in Playwright-oriented UI debugging skill.

## Risk Register

### Writes Into User Repositories

`gb init` writes to target repositories, including `AGENTS.md`, `.opencode/**`, `.backlog/`, Backlog.md project configuration, and optional CodeGraph state. Safety depends on the Git-root guard, managed ownership metadata, structured JSON conflict checks, opt-out flags for opinionated defaults, idempotent behavior, and managed-only stale file removal.

Verification evidence: tests for `assertGitRoot`, managed templates, frontmatter-managed Markdown artifacts, legacy marker compatibility, managed stale-file removal, managed blocks, opencode conflict refusal, model-router plugin conflict refusal, optional CodeGraph init/sync/skip behavior, Backlog auto-commit default/opt-out behavior, retired Scribe `/init` cleanup, unmanaged `/init` preservation, and feature installs in `test/init.test.ts`.

### Vanilla `/init` Boundary Drift

Ghostbox previously had a managed `/init` override. Current Scribe behavior reserves `/init` for opencode vanilla `AGENTS.md` setup and uses `/init-gb` for Ghostbox repo context refresh. Stale docs or generated artifacts can confuse agents or users about which command owns context refreshes.

Mitigation: `installScribe()` removes only managed retired `.opencode/command/init.md` files, preserves unmanaged `/init`, and tests assert `/init-gb` carries the context-refresh prompt. Keep README, Backlog docs, AGENTS guidance, and Scribe templates aligned.

### Model Option Discovery Dependency

`gb model` uses `opencode models` to offer authenticated/configured provider model choices. If the `opencode` CLI is missing, unauthenticated, or changes output format, discovery may return no options.

Mitigation: discovery is isolated behind parser/helper tests, the TUI falls back to local model values, and custom provider/model entry remains available.

### Long Model Catalogs

Authenticated provider catalogs can contain many model options. A flat list is difficult to navigate and can overflow the terminal.

Mitigation: `gb model` uses provider-first selection plus scroll-windowed, filterable provider/model pickers with position/count and visible-range indicators.

### Model Config Boundary Confusion

There are two model-control layers: persistent `gb model` writes to `.opencode/opencode.json`, while `gb-model-router` stores active-session overrides in memory. Confusing them can make a model appear changed only until opencode restarts, or make a persistent change appear inactive until a running session is restarted.

Mitigation: user-facing messages and docs must keep the persistent-vs-session boundary explicit.

### Template Source-Of-Truth Drift

Installed `.opencode/**` files in this repo are artifacts, while source templates live in `src/features/*.ts`. Editing installed files directly can create drift and weak tests.

Mitigation: update template functions and matching tests together. Generated Markdown workflow artifacts should carry `ghostbox.managed` frontmatter; the model-router plugin keeps its comment marker.

### Target Registry Drift

Adding/removing an init target requires coordinated changes in the type union, default list, feature registry, Commander help, README, docs, and tests. Missing any one can produce user-facing inconsistency.

Mitigation: follow the target-change checklist in `Ghostbox Workflows and Conventions`.

### External Command Availability

Only selected features with non-null `command` are preflighted. Currently this covers `backlog`. CodeGraph is optional: the `codegraph` target checks availability at runtime, initializes or syncs when present, and reports an optional-install message when absent.

### Backlog Reinitialization Behavior

When `.backlog/` exists, `backlogFeature` omits fixed `--backlog-dir` and `--config-location` flags. This protects existing projects from directory/config-location churn, but the feature still applies Ghostbox default Backlog.md `autoCommit` by running `backlog config set autoCommit true` unless `--no-backlog-auto-commit` is passed.

Mitigation: use `--no-backlog-auto-commit` when bootstrapping an existing Backlog project that should preserve a disabled or team-managed `autoCommit` setting. Keep tests covering both default and opt-out behavior.

### Documentation Freshness

README, AGENTS.md, Backlog docs, template strings, and tests all describe workflow behavior. Code should be treated as current if docs conflict, and durable docs should be refreshed after behavior changes such as generated command additions, removals, or routing changes. Current known stale area: README still describes a managed `/init` override, while current source and tests preserve vanilla `/init` and use `/init-gb` for repository context refresh.

### Selective Delegation Drift

Selective delegation can drift in either direction: agents might spawn workers for trivial work and add overhead, or avoid workers when code evidence, external docs, or isolated implementation/test slices would improve reliability.

Mitigation: Icculus and Forbin guidance should keep delegation soft rather than mandatory, preserve direct-execution escape hatches, name the evidence gaps that justify `gb-scout`, `gb-librarian`, `gb-builder`, or `gb-tester`, and require workers to report adjacent discoveries without broadening their own assignment.

### Worker Scope Laundering

Worker prompts can accidentally redefine the Backlog task, broaden acceptance criteria, transfer parent accountability to a subagent, or let adjacent discoveries become unapproved work.

Mitigation: Icculus owns durable planning content, Forbin owns executable implementation planning, and worker prompts carry only tactical slice instructions. Subagents must stay within explicit prompt scope and agent purpose, report back on scope expansion, ambiguous ownership, extra files/docs/tasks, forbidden/shared areas, or plan changes, and avoid redefining scope, acceptance criteria, implementation plans, follow-up task decisions, or delegation prompts. Forbin verifies worker output, diagnostics, scope boundaries, acceptance criteria, and fan-in work before finalization.

## Suggested Search Terms

- `glossary`, `risk register`, `vanilla /init`, `retired Scribe artifacts`, `managed ownership metadata`, `external command availability`, `template source of truth`, `documentation freshness`.

## Open Questions And Freshness Notes

- README `/init` wording should be reconciled with source and tests.
- No durable decision record exists for retiring the managed `/init` override; current behavior is evidenced by source and tests rather than a decision.

## Evidence

- `src/features/scribe.ts` Scribe templates and retired managed artifact cleanup.
- `src/features/codegraph.ts` optional CodeGraph runtime check.
- `src/commands/init.ts` feature registry and preflight.
- `src/features/backlog.ts`, `src/features/tools.ts`, `src/features/model-router.ts`, `src/features/icculus.ts`, `src/features/forbin.ts`, and `src/features/agents.ts`.
- `test/init.test.ts` retired `/init`, unmanaged preservation, optional CodeGraph, Backlog init, managed templates, model, and workflow template assertions.
- `.opencode/command/init-gb.md`, `.opencode/command/map-repo.md`, and `.opencode/agent/scribe.md` installed Scribe artifacts.
- `README.md` stale `/init` lines are evidence of documentation freshness risk, not current behavior.
