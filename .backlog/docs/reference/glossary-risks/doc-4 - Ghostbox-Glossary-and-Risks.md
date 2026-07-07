---
id: doc-4
title: Ghostbox Glossary and Risks
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-07 05:51'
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
- **`--backlog-auto-commit`**: `gb init` flag that explicitly opts in to Backlog.md `autoCommit` by running `backlog config set autoCommit true` after `backlog init`. Without it, the `backlog` target preserves the existing `autoCommit` setting.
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
- **Backlog auto-commit**: Backlog.md `autoCommit` config. Ghostbox preserves it by default for the `backlog` init target. Users who want Backlog to commit task/doc/decision edits immediately can pass `--backlog-auto-commit`, which runs `backlog config set autoCommit true` after `backlog init`.
- **Visible `.backlog` diffs**: expected normal state for Ghostbox agent workflows when Backlog auto-commit has not been explicitly enabled. Task, doc, and decision changes should remain visible for review, finalization, and the normal commit step.
- **opencode MCP tools**: configured tool integrations in `.opencode/opencode.json`; Ghostbox installs Playwright and Context7 entries.
- **`gb-model-router`**: generated opencode plugin installed by the `tools` target at `.opencode/plugin/gb-model-router.ts`; it lists provider/model state and applies temporary active-session model overrides when opencode hook shapes allow it.
- **Persistent model defaults**: repo-local opencode defaults in `.opencode/opencode.json` (`model`, `small_model`, and `agent.<name>.model`). Running opencode sessions need restart to pick them up.
- **Session model overrides**: in-memory `gb-model-router` overrides for the active opencode process. They do not edit `.opencode/opencode.json` and disappear on restart.
- **Scribe**: repo-documentation agent installed by the `scribe` target. Scribe curates durable non-derivable repository knowledge in Backlog docs/decisions and updates `AGENTS.md` only during `/init-gb`.
- **`/map-repo`**: Scribe command that curates the durable non-derivable Backlog doc set (core goal, decisions/rationale, glossary, risk register, invariants/non-goals). It produces a repo-map doc only on explicit request, does not update `AGENTS.md`, and dry-run output is advisory only.
- **`/init-gb`**: Scribe command that runs the `/map-repo` documentation workflow and then refreshes the managed project block in `AGENTS.md` from the same evidence.
- **`/init`**: not a Ghostbox-managed command. Current Scribe templates intentionally keep `/init` available for opencode vanilla `AGENTS.md` setup by removing only retired managed `.opencode/command/init.md` files and preserving unmanaged ones.
- **icculus**: directly selectable planning-only agent that turns substantial work into Backlog tasks. The `icculus` target installs the primary agent and `/interrogate`, not a primary `/icculus` command shim.
- **`/interrogate`**: command that targets icculus for a deeper planning interview one decision at a time. It has no `subtask` override.
- **forbin**: directly selectable Backlog task execution orchestrator. Normal/main Forbin execution is single-task: it works one assigned Backlog task, reports a terminal state, and stops unless the user explicitly asks for another task or invokes `/forbin-loop`.
- **`/forbin-loop`**: explicit multi-task Forbin loop command. It targets `agent: gb-forbin-loop` with `subtask: false` and runs a dependency-aware serial queue with a user-visible hidden `gb-forbin-loop` controller and fresh `gb-task-runner` worker context per task.
- **`/commit` / `/commit-push`**: explicit command-mediated git publication workflows. They target hidden subagents and keep `subtask: true`.
- **Forbin terminal state**: the final result Forbin reports for a task: `done`, `blocked`, `failed`, `needs-split`, or `unsafe`.
- **Task-size preflight**: Forbin check performed before implementation file edits. It classifies work as `light`, `ready`, `needs-split`, `blocked`, or `unsafe`. `light` is single-file or trivially bounded work with no contract, permission, safety, or generated-template surface; it skips the Implementation Plan of record and mid-work note appends but keeps verification, a final summary, and the status move.
- **Worker agents**: `gb-scout`, `gb-librarian`, `gb-oracle`, `gb-reviewer`, `gb-builder`, `gb-tester`, and loop-specific `gb-task-runner`. Icculus may spawn only the read-only planning workers (`gb-scout`, `gb-librarian`, `gb-oracle`); `gb-builder` and `gb-tester` are Forbin-only implementation workers.
- **`gb-ui-debug`**: opt-in Playwright-oriented UI debugging skill.

## Risk Register

### Writes Into User Repositories

`gb init` writes to target repositories, including `AGENTS.md`, `.opencode/**`, `.backlog/`, Backlog.md project configuration, and optional CodeGraph state. Safety depends on the Git-root guard, managed ownership metadata, structured JSON conflict checks, explicit opt-in flags for opinionated defaults, idempotent behavior, and managed-only stale file removal.

Verification evidence: tests for `assertGitRoot`, managed templates, frontmatter-managed Markdown artifacts, legacy marker compatibility, managed stale-file removal, managed blocks, opencode conflict refusal, model-router plugin conflict refusal, optional CodeGraph init/sync/skip behavior, Backlog auto-commit default preserve and explicit opt-in behavior, retired Scribe `/init` cleanup, unmanaged `/init` preservation, and feature installs in `test/init.test.ts`.

### Vanilla `/init` Boundary Drift

Ghostbox previously had a managed `/init` override. Current Scribe behavior reserves `/init` for opencode vanilla `AGENTS.md` setup and uses `/init-gb` for Ghostbox repo context refresh. Stale docs or generated artifacts can confuse agents or users about which command owns context refreshes.

Mitigation: `installScribe()` removes only managed retired `.opencode/command/init.md` files, preserves unmanaged `/init`, and tests assert `/init-gb` carries the context-refresh prompt. README and Backlog docs are aligned with this behavior as of 2026-07-06; keep AGENTS guidance and generated templates aligned during future refreshes.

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

When `.backlog/` exists, `backlogFeature` omits fixed `--backlog-dir` and `--config-location` flags. This protects existing projects from directory/config-location churn. It also preserves Backlog.md `autoCommit` by default and only runs `backlog config set autoCommit true` when `--backlog-auto-commit` is explicitly passed.

Mitigation: use the default behavior when bootstrapping an existing Backlog project that should preserve a disabled or team-managed `autoCommit` setting. Use `--backlog-auto-commit` only when immediate Backlog commits are desired. Keep tests covering both default preserve and explicit opt-in behavior.

### Backlog Diff Visibility Expectations

Backlog.md task, doc, and decision edits may appear as `.backlog` working-tree changes after normal agent workflows. This is expected when Backlog auto-commit is not enabled and supports review, finalization, and normal commit workflow clarity. Agents should not treat visible `.backlog` diffs as inherently suspicious or missing cleanup.

### Documentation Freshness

README, AGENTS.md, Backlog docs, template strings, and tests all describe workflow behavior. Code should be treated as current if docs conflict, and durable docs should be refreshed after behavior changes such as generated command additions, removals, routing changes, or workflow default reversals. Durable docs record non-derivable knowledge (decisions, glossary, risks, invariants/non-goals); repo structure is re-derivable from code and is not maintained as a default doc, so a per-task Scribe assessment is replaced by a one-line documentation-drift note plus running `/map-repo` after a milestone.

### Selective Delegation Drift

Selective delegation can drift in either direction: agents might spawn workers for trivial work and add overhead, or avoid workers when code evidence, external docs, or isolated implementation/test slices would improve reliability.

Mitigation: Icculus and Forbin guidance should keep delegation soft rather than mandatory, preserve direct-execution escape hatches, and require workers to report adjacent discoveries without broadening their own assignment. Icculus justifies only read-only planning workers (`gb-scout`, `gb-librarian`, `gb-oracle`); `gb-builder` and `gb-tester` are Forbin-only implementation workers, since TASK-29 permission-denies Icculus from spawning them.

### Worker Scope Laundering

Worker prompts can accidentally redefine the Backlog task, broaden acceptance criteria, transfer parent accountability to a subagent, or let adjacent discoveries become unapproved work.

Mitigation: Icculus owns durable planning content, Forbin owns executable implementation planning, and worker prompts carry only tactical slice instructions. Subagents must stay within explicit prompt scope and agent purpose, report back on scope expansion, ambiguous ownership, extra files/docs/tasks, forbidden/shared areas, or plan changes, and avoid redefining scope, acceptance criteria, implementation plans, follow-up task decisions, or delegation prompts. Forbin verifies worker output, diagnostics, scope boundaries, acceptance criteria, and fan-in work before finalization.

## Suggested Search Terms

- `glossary`, `risk register`, `Backlog auto-commit opt-in`, `visible .backlog diffs`, `vanilla /init`, `retired Scribe artifacts`, `managed ownership metadata`, `external command availability`, `template source of truth`, `documentation freshness`, `light task tier`, `selective delegation`.

## Open Questions And Freshness Notes

- Backlog auto-commit is opt-in as of TASK-26; visible `.backlog` diffs are normal unless a user explicitly runs `gb init --backlog-auto-commit`.
- No durable decision record exists for retiring the managed `/init` override; current behavior is evidenced by source and tests rather than a decision.
- The repo-map doc (doc-2) was retired in TASK-33: repo structure is re-derivable from code, so it is not maintained as a durable doc.

## Evidence

- `src/features/scribe.ts`, `src/features/forbin.ts`, `src/features/icculus.ts` — durable-doc types, delegation permissions, and task-size preflight.
- `src/commands/init.ts` — feature registry, preflight, and target list.
- `test/init.test.ts` — template, delegation, and safety-gate assertions.
- Rediscover with `backlog search "risk register" --plain` and `backlog search "glossary" --plain`.
