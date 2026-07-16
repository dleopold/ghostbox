---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-16 17:52'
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

## Development Commands

Use pnpm. The lockfile and package metadata declare `pnpm@9.15.9` and Node `>=20`.

- Install: `pnpm install`.
- Run source CLI: `pnpm dev -- init --help` or `pnpm dev -- init [targets...] [--force] [--backlog-auto-commit] [--update-model-policy]`.
- Model UI and scripts: `pnpm dev -- model`, `pnpm dev -- model list`, `set`, `unset`, `set-default`, and `set-small`.
- Verify: `pnpm check`, `pnpm typecheck`, `pnpm test`; run `pnpm build` for CLI entrypoint, build configuration, emitted package shape, or default init-surface changes.
- Focused init/template tests: `pnpm vitest run test/init.test.ts -t "parseInitTargets|frontend templates|scribe templates|initCommand|CLI"`.

Biome owns lint and format with tab indentation. `pnpm check` reports diagnostics; `pnpm format` writes formatting changes.

## Init Target Contract

When adding or changing user-facing init behavior, update the `InitTarget` union when names change, `DEFAULT_TARGETS`, `FEATURES`, option/context forwarding, Commander help, `test/init.test.ts`, README, durable docs, and compact managed `AGENTS.md` guidance as applicable. External preflight commands apply only to selected features whose `command` is non-null; currently this is `backlog`. CodeGraph is optional and checked by its feature at runtime.

Default target order: `codegraph`, `backlog`, `tools`, `frontend`, `icculus`, `forbin`, `scribe`.

- `codegraph`: optional index init or sync.
- `backlog`: Backlog.md init while preserving `autoCommit` unless `--backlog-auto-commit` opts in.
- `tools`: MCP, task policy, and model-router setup.
- `frontend`: managed primary frontend design workflow; browser inspection remains opt-in through `gb-ui-debug`, and model choice remains user-configurable with `gb model set designer <provider/model>`.
- `icculus`: planning-only task workflow and `/interrogate`.
- `forbin`: single-task execution by default, workers, commit commands, opt-in UI debugging, and parallel-wave skill.
- `scribe`: Backlog documentation curator plus `/init-gb` and `/map-repo`; Scribe also owns the canonical Project UI Style Guide lifecycle.

## Generated Workflow Source Of Truth

Source templates under `src/features/*.ts` and their regenerated `.opencode/**` managed artifacts must change together. Generated Markdown uses `writeManagedTemplate` and `ghostbox.managed` frontmatter; legacy HTML managed markers remain accepted for upgrades. Ghostbox refuses to overwrite unmanaged files. `AGENTS.md` uses managed blocks and preserves surrounding user content.

Repository structure is re-derivable from source and CodeGraph when available. Durable docs prioritize non-derivable goals, decisions, vocabulary, risks, invariants, and approved design direction rather than default repo maps.

## Project UI Style Guide Lifecycle

- The canonical document is a user-owned Backlog guide titled exactly `Project UI Style Guide`. `gb init` installs only workflow guidance and never prepopulates a generic or Ghostbox-managed project style-guide file.
- Scribe discovers an exact title match through the Backlog CLI and creates the guide lazily only when durable design guidance needs persistence. Multiple exact matches require user clarification.
- Guidance is `provisional` or `approved`. Updates are extensions, project-wide revisions, or local exceptions. Provisional guidance cannot override approved guidance; project-wide revisions require explicit user approval and preserve or identify superseded guidance; local exceptions stay scoped.
- The Tela-to-Scribe handoff carries the decision, rationale, status, affected screens or components, implementation source references, superseded guidance, and remaining questions. Approved status includes the approved decision and explicit user approval. Scribe reports the resulting document ID and concise update summary.
- If the Backlog CLI cannot write, Scribe reports durable persistence as unavailable and returns the structured handoff rather than creating an unmanaged substitute.
- The guide records design direction, qualities and anti-goals, references, palette and type roles, density/layout, geometry/surfaces, imagery/iconography, motion, responsive/accessibility guidance, source references, exceptions, open questions, and a short change log. Component APIs remain code-owned.

## Model And Backlog Conventions

`gb model` edits persistent `.opencode/opencode.json` defaults; restart opencode for active sessions to load them. The model-router plugin provides temporary in-memory session overrides only.

Use Backlog docs and decisions for durable repository knowledge. Prefer direct `backlog ...` commands and never edit `.backlog/**/*.md` by hand. Visible `.backlog` diffs are expected when Backlog auto-commit is not enabled. CodeGraph is optional and must not be required by generated workflows.

## Workflow Agent Summary

- Designer implements and refines frontend/UI work from code and product context, using `gb-ui-debug` only for explicit or useful browser verification.
- Icculus plans substantial work and creates Backlog tasks only when asked or approved.
- Forbin executes one assigned Backlog task by default, records plans and evidence, and finalizes status.
- Scribe curates durable Backlog docs and decisions, owns the lazy Project UI Style Guide lifecycle, and updates `AGENTS.md` only through `/init-gb`.
- Tactical workers receive scoped prompts and do not mutate Backlog.

## Suggested Search Terms And Freshness

Search for `init target checklist`, `template source of truth`, `managed-file safety`, `Project UI Style Guide`, `Tela handoff`, `design approval`, `Backlog auto-commit`, and `model router`.

The Project UI Style Guide contract was added in TASK-39. The frontend workflow was added in TASK-36. The repo-map doc was retired in TASK-33 because structure is re-derivable.

## Evidence

- `src/commands/init.ts` and `src/program.ts` for init behavior.
- `src/features/frontend.ts`, `src/features/forbin.ts`, `src/features/scribe.ts`, and `src/features/agents.ts` for workflow templates and managed guidance.
- `test/init.test.ts` for template, install, target, and safety assertions.
