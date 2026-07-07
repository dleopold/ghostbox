---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-07 05:52'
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

## Development Commands

Use pnpm. The lockfile/package metadata declares `pnpm@9.15.9` and Node `>=20`.

Common commands:

- Install dependencies: `pnpm install`.
- Run CLI from source: `pnpm dev -- init --help` or `pnpm dev -- init [targets...] [--force] [--backlog-auto-commit]`.
- Backlog init preserves Backlog.md `autoCommit` by default after `backlog init`; pass `--backlog-auto-commit` to opt in to automatic Backlog commits. Visible `.backlog` diffs are expected in normal agent workflows until the normal commit step.
- Open repo model TUI: `pnpm dev -- model`.
- Script model config: `pnpm dev -- model list`, `pnpm dev -- model set <agent> <provider/model>`, `pnpm dev -- model set-default <provider/model>`, and `pnpm dev -- model set-small <provider/model>`.
- Diagnostics: `pnpm check`.
- Typecheck: `pnpm typecheck`.
- Tests: `pnpm test`.
- Build: `pnpm build`.
- Focused init target parsing test: `pnpm vitest run test/init.test.ts -t "parseInitTargets"`.
- Focused Backlog/init behavior tests: `pnpm vitest run test/init.test.ts -t "backlog|initCommand|feature commands|CLI"`.
- Focused Forbin workflow template tests: `pnpm vitest run test/init.test.ts -t "forbin"`.
- Focused Icculus, Forbin, and Scribe template tests: `pnpm vitest run test/init.test.ts -t "icculus templates|forbin templates|scribe templates"`.

Run `pnpm build` when changing CLI entrypoints, build config, or emitted package shape. If plain `pnpm` is unavailable in the shell, `corepack pnpm ...` has been observed as a working fallback in task history.

## Formatting And Linting

Biome owns lint/format. `biome.json` enables recommended lint rules, import organization, and tab indentation. `pnpm check` is diagnostics-oriented; `pnpm format` writes formatting changes. Biome ignores `dist`, `node_modules`, `.codegraph`, `.backlog`, and `.opencode`.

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

## Repo Structure Is Re-Derivable

Repository structure (CLI entry flow, the init target registry, supporting modules, and the single `test/init.test.ts` test file) is re-derivable from the source and from CodeGraph when installed, so it is not maintained as a durable repo-map doc. Read `src/main.ts` -> `src/program.ts` -> `src/commands/init.ts` and the `src/features/*.ts` registry directly, or ask Scribe to generate a repo-map doc on explicit request. The durable docs record only non-derivable knowledge: core goal (doc-1), workflows/conventions (this doc), and glossary/risks/invariants (doc-4).

## Scribe Documentation Workflow

- The `scribe` target installs `.opencode/agent/scribe.md`, `.opencode/command/init-gb.md`, and `.opencode/command/map-repo.md` from `src/features/scribe.ts`.
- `/map-repo` curates the durable non-derivable Backlog doc set (core goal, decisions/rationale, glossary, risk register, invariants/non-goals) only. It must not update `AGENTS.md`, and it produces a repo-map or architecture doc only when the user explicitly asks.
- `/init-gb` is `/map-repo` plus a compact update to the managed project block in `AGENTS.md` after using the same evidence for Backlog docs.
- `/init` is intentionally not a Ghostbox-managed command now. `installScribe()` removes retired managed `.opencode/command/init.md` and `.opencode/agent/gb-init.md` artifacts only when they carry Ghostbox ownership metadata, and it preserves unmanaged files so opencode vanilla `AGENTS.md` setup remains available.
- Scribe should use the Backlog CLI for docs and decisions, never edit `.backlog/**/*.md` directly, and never create decisions or implementation tasks without explicit approval.
- Documentation drift is handled per milestone, not per task: task workflows add a one-line documentation-drift note to the final summary and suggest running `/map-repo` after a milestone instead of a per-task Scribe assessment.

## Model Management Workflow

- `gb model` edits persistent repo defaults in `.opencode/opencode.json`; restart opencode before expecting a running session to pick up those defaults.
- Agent-specific defaults are stored under `agent.<name>.model`; global defaults are `model` and `small_model`.
- The TUI may discover installed agent defaults from `.opencode/agent(s)/*.md`, but saves overrides to `.opencode/opencode.json` rather than editing generated managed agent files.
- The TUI picker uses `opencode models` when available so authenticated/configured provider models are selectable; it merges those options with repo-local values.
- Model editing is provider-first: choose a provider, then choose a model scoped to that provider. Both pickers are scroll-windowed, show position/count and visible range for long lists, and support type-to-filter.
- Keyboard behavior: `Enter` selects, typed characters filter, Backspace edits the filter, Escape returns to the previous step or cancels, and Tab opens custom provider/model entry.
- If opencode model discovery fails, the TUI should continue with local model options and a clear status message instead of blocking edits.
- The `gb-model-router` plugin handles active-session overrides only. Its overrides are in-memory, exposed through opencode tools, and disappear when opencode exits.
- If persistent config and active-session overrides disagree, treat the plugin override as temporary runtime state and `.opencode/opencode.json` as the durable default.

## Managed-File Safety Conventions

- Generated Markdown workflow files, including `.opencode/agent/*.md`, `.opencode/command/*.md`, and `.opencode/skills/**/SKILL.md`, use `writeManagedTemplate` and carry ownership metadata in frontmatter.
- `writeManagedTemplate` treats `ghostbox.managed` frontmatter as proof that Ghostbox owns the generated Markdown file path and may update it.
- Legacy HTML markers such as `<!-- ghostbox:managed forbin -->` remain accepted for upgrades and stale-file cleanup, so existing installs can migrate without manual edits.
- The generated TypeScript model-router plugin is not Markdown and still uses the comment marker `<!-- ghostbox:managed model-router -->` inside the plugin template.
- Ghostbox refuses to overwrite unmanaged files at managed paths, including `.opencode/plugin/gb-model-router.ts`.
- Obsolete generated files may be removed only through managed-ownership-aware cleanup. Current stale cleanup includes retired `.opencode/command/forbin.md`, `.opencode/command/icculus.md`, `.opencode/command/init.md`, `.opencode/command/project-charter.md`, and `.opencode/agent/gb-init.md` only when matching Ghostbox ownership metadata is present; missing files and unmanaged user files are left alone.
- `AGENTS.md` uses named managed blocks via `upsertManagedBlock`, preserving surrounding user content. The `codegraph` target removes old Ghostbox-managed CodeGraph blocks instead of inserting new CodeGraph instructions.
- `.opencode/opencode.json` is patched as structured JSON; unrelated config is preserved, and conflicting Ghostbox MCP, task-routing, or model config shapes are refused.

## Source-Of-Truth Convention For Installed Workflow Files

Files under `.opencode/**` in this repository are installed workflow artifacts. To change generated content, edit the template functions under `src/features/*.ts` and update assertions in `test/init.test.ts`; do not treat installed `.opencode/**` files as the durable source of truth.

## Backlog And Optional CodeGraph Conventions For Agents

- Use Backlog docs/decisions for durable repository knowledge. Prefer the `backlog` CLI; if it is unavailable but `.backlog/` exists, read `.backlog/docs/` and `.backlog/decisions/` directly and never edit `.backlog/**/*.md` by hand.
- Ghostbox leaves Backlog.md `autoCommit` unchanged by default. Agents and users should expect `.backlog` task/doc/decision edits to remain visible in the working diff until the normal commit step unless `--backlog-auto-commit` was explicitly used.
- Ghostbox does not insert CodeGraph exploration instructions. If CodeGraph is installed into opencode separately, its own global guidance controls when agents use it. Ghostbox workers should choose the cheapest useful local exploration path and must not require optional CodeGraph support.
- Normal plan/build workflows should not create Backlog tasks by default. Use the primary icculus agent for substantial planning/decomposition and the primary forbin agent for executing existing Backlog tasks.

### Tactical Worker Backlog Access Convention

- Primary orchestrators own broad Backlog context lookup: `icculus` for planning and task creation, `forbin` and `gb-task-runner` for task execution and finalization, and Scribe for durable docs and decisions.
- Tactical workers should not run broad Backlog searches by default. This applies to `gb-scout`, `gb-librarian`, `gb-oracle`, `gb-builder`, `gb-tester`, and standalone `gb-reviewer` use.
- Parent/orchestrator prompts should pass only the Backlog context a worker needs: task excerpts, acceptance criteria, relevant docs or decisions, constraints, and expected verification.
- Tactical workers may use Backlog only when the caller explicitly asks for a specific task, doc, decision, or search, or when one missing narrow Backlog fact blocks the assigned work.
- If Backlog context seems useful but not necessary, tactical workers should report the gap to the caller instead of expanding research themselves.
- Workers must never mutate Backlog. Backlog scope, acceptance criteria, implementation plans, follow-up task decisions, and documentation updates remain owned by the relevant orchestrator workflow.
- `gb-reviewer` task mode remains allowed to read an explicit `backlog task view <id> --plain` when the caller supplies a task ID; standalone review should not require, invent, or force a Backlog task.

## Icculus Planning Workflow

Icculus is the directly selectable planning-only Backlog workflow installed by the `icculus` target. Its source of truth is `src/features/icculus.ts`, with template assertions in `test/init.test.ts`. The `icculus` target installs the primary agent and `/interrogate`; it does not install a primary `/icculus` command shim.

- Icculus helps shape substantial work and converts plans into Backlog tasks only when the user explicitly asks or approves task creation.
- `/interrogate` is the deeper planning interview command and keeps targeting the icculus agent with no subtask override.
- Icculus does not implement code and does not use `gb-builder` or `gb-tester` for planning or implementation; its task permissions allow only the read-only planning workers `gb-scout`, `gb-librarian`, and `gb-oracle`.
- Icculus should use a soft delegation checkpoint before committing to task boundaries. Delegation is encouraged when evidence would improve planning quality, but direct planning remains acceptable for simple, already-evidenced, low-overhead cases.
- Use `gb-scout` for read-only code evidence when relevant files, symbols, task boundaries, blast radius, or observed code behavior are unclear.
- Use `gb-librarian` when external documentation, framework/API behavior, version-specific contracts, provider semantics, or CLI semantics affect task scope.
- Use `gb-oracle` for high-risk critique, major ambiguity, architecture tradeoffs, destructive or irreversible choices, unclear terminology, and hidden scope expansion.

## Forbin Execution Workflows

Forbin is the directly selectable Backlog task execution workflow installed by the `forbin` target. Its source of truth is `src/features/forbin.ts`, with template assertions in `test/init.test.ts`. The `forbin` target installs the primary agent, worker agents, `/forbin-loop`, `/commit`, `/commit-push`, and `gb-ui-debug`; it does not install a primary `/forbin` command shim.

- Normal/main Forbin execution is single-task by default. Direct conversations with the primary Forbin agent should work exactly one assigned Backlog task, finalize it or report a terminal state, then stop.
- Forbin terminal states are `done`, `blocked`, `failed`, `needs-split`, and `unsafe`.
- Before implementation file edits begin, Forbin classifies task size and safety as `light`, `ready`, `needs-split`, `blocked`, or `unsafe`.
- `light` and `ready` proceed to implementation; `needs-split`, `blocked`, and `unsafe` do not proceed to implementation in that pass. `light` is single-file or trivially bounded work with no contract, permission, safety, or generated-template surface, and it skips the Implementation Plan of record and mid-work note appends while keeping verification, a final summary, and the status move. Generated-template or permission changes are never light.
- Forbin may create internal execution slices inside one assigned task, but those slices are not Backlog tasks and must stay inside the recorded task plan and one focused context.
- Before non-trivial edits or worker delegation, Forbin records the current executable how in the Backlog Implementation Plan (skipped for `light` tasks).
- Use `gb-scout` for read-only exploration before editing when relevant files, blast radius, multi-module behavior, generated workflow or config changes, or prior failed attempts make direct editing less reliable.
- Use `gb-builder` for clear non-trivial implementation slices with owned files/modules, forbidden or shared areas, scope constraints, expected verification, and instructions to stop on conflicts instead of widening scope.
- Use `gb-tester` for focused test additions or repair with owned test files/modules, implementation assumptions, forbidden or shared areas, and expected diagnostics.
- Read-only workers such as `gb-scout`, `gb-librarian`, `gb-oracle`, and `gb-reviewer` keep findings scoped to the requested evidence, research, critique, or reviewed scope and return recommendations without redefining implementation scope, task ownership, or acceptance criteria.
- Forbin remains the parent owner when delegating: it verifies worker changes, diagnostics, acceptance criteria, scope boundaries, and any integration or fan-in work before recording progress or finalizing.

## Suggested Search Terms

- `workflows`, `verification commands`, `init target checklist`, `Scribe documentation workflow`, `retired /init`, `managed-file safety`, `Forbin execution`, `Icculus planning`, `model management`, `Backlog auto-commit opt-in`, `tactical worker Backlog access`, `repo structure re-derivable`, `light task tier`.

## Open Questions And Freshness Notes

- Backlog auto-commit is opt-in as of TASK-26; visible `.backlog` diffs are normal unless a user explicitly runs `gb init --backlog-auto-commit`.
- README Scribe `/init` wording is aligned with current code as of 2026-07-06.
- No package release or publishing workflow was found beyond `pnpm build` and local install/link helper scripts.
- The repo-map doc (doc-2) was retired in TASK-33; repo structure is re-derivable and mapped on explicit request only.

## Evidence

- `src/commands/init.ts` and `src/program.ts` — target registry, preflight, and CLI surface.
- `src/features/scribe.ts`, `src/features/icculus.ts`, `src/features/forbin.ts` — Scribe/Icculus/Forbin workflow templates.
- `test/init.test.ts` — focused-test commands and template/behavior assertions.
- Rediscover with `backlog search "workflows" --plain` and `backlog search "managed-file safety" --plain`.
