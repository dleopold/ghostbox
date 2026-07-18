---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-18 23:38'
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

Use pnpm. The lockfile and package metadata declare pnpm@9.15.9 and Node >=20.

- Install: pnpm install.
- Run source CLI: pnpm dev -- init --help or pnpm dev -- init [targets...].
- Model UI and scripts: pnpm dev -- model, model list, set, unset, set-default, and set-small.
- Verify: pnpm check, pnpm typecheck, and pnpm test; run pnpm build for CLI entrypoint, build configuration, emitted package shape, or default init-surface changes.
- Focused init/template tests: pnpm vitest run test/init.test.ts -t parseInitTargets|frontend templates|scribe templates|initCommand|CLI.

Biome owns lint and format with tab indentation. pnpm check reports diagnostics; pnpm format writes formatting changes.

## Init Target Contract

When changing user-facing init behavior, update InitTarget when names change, DEFAULT_TARGETS, FEATURES, option/context forwarding, Commander help, test/init.test.ts, README, durable docs, and compact managed AGENTS.md guidance as applicable. External preflight commands apply only to selected features whose command is non-null; currently this is backlog. CodeGraph is optional and checked by its feature at runtime.

Default target order: codegraph, backlog, tools, frontend, icculus, forbin, scribe.

- codegraph: optional index init or sync.
- backlog: Backlog.md init while preserving autoCommit unless --backlog-auto-commit opts in.
- tools: MCP, task policy, and model-router setup.
- frontend: installs the managed Tela product-design agent and gb-frontend-design craft skill. Tela keeps browser work opt-in through gb-ui-check.
- icculus: planning-only task workflow and /interrogate.
- forbin: single-task execution by default, fresh loop workers, commit commands, enforced loop direct checks, and parallel-wave skill.
- scribe: Backlog documentation curator plus /init-gb and /map-repo; Scribe owns the canonical Project UI Style Guide lifecycle.

## Agent-Browser Direct Checks

`gb-ui-check` is the canonical opt-in, task-scoped agent-browser contract for direct UI verification, evidence collection, and debugging; it does not use Playwright MCP. Start a check only when a user explicitly requests browser/UI work or an assigned task requires it. The skill owns the detailed preflight, launch and readiness, isolation, approval, evidence, ownership, cleanup, and result-reporting procedure; callers must load it rather than reproduce that procedure.

### Forbin Loop Enforcement

For every runnable /forbin-loop task, the controller records `warranted`, `not-warranted`, or `explicitly-skipped` before dispatching a fresh worker, with the supporting trigger or exclusion evidence.

- A warranted check must load `gb-ui-check`. A worker may finalize `done` only after its passed expected outcome, outcome-linked evidence, and verified cleanup of owned resources.
- A failed, blocked, unsafe, or materially uncertain required check stops serial processing and applies the established downstream dependency-skip rules; it cannot become `done`.
- Not-warranted and explicitly-skipped checks do not launch browser tooling and retain their exclusion or disablement evidence in summaries.

## Generated Workflow Source Of Truth

Source templates under src/features/*.ts and regenerated .opencode/** managed artifacts change together. Generated Markdown uses writeManagedTemplate and ghostbox.managed frontmatter; legacy HTML markers remain accepted for upgrades. Ghostbox refuses to overwrite unmanaged files. AGENTS.md uses managed blocks and preserves surrounding user content.

The frontend installer writes .opencode/agent/tela.md and removes retired .opencode/agent/designer.md only when Ghostbox managed ownership is proven. Unmanaged designer, Tela, and skill files are preserved; conflicting unmanaged destinations are reported rather than overwritten.

Repository structure is re-derivable from source and CodeGraph when available. Durable docs prioritize non-derivable goals, decisions, vocabulary, risks, invariants, and approved design direction rather than default repo maps.

## Project UI Style Guide Lifecycle

- The canonical document is a user-owned Backlog guide titled exactly Project UI Style Guide. gb init installs workflow guidance and never prepopulates a generic or Ghostbox-managed project style-guide file.
- Tela discovers and follows approved guidance without reopening settled choices. New products, major redesigns, or unresolved top-level direction require two or three comparable style tiles and explicit user approval; bounded work under established guidance does not.
- Scribe discovers an exact title match through the Backlog CLI and creates the guide lazily only when durable design guidance needs persistence. Multiple exact matches require user clarification.
- Guidance is provisional or approved. Updates are extensions, project-wide revisions, or local exceptions. Provisional guidance cannot override approved guidance; project-wide revisions require explicit user approval; local exceptions stay scoped.
- The guide records design direction, qualities and anti-goals, references, palette and type roles, density/layout, geometry/surfaces, imagery/iconography, motion, responsive/accessibility guidance, source references, exceptions, open questions, and a short change log. Component APIs remain code-owned.

## Model And Backlog Conventions

gb model edits persistent .opencode/opencode.json defaults; restart opencode for active sessions to load them. The model-router plugin provides temporary in-memory session overrides only. Repository policy defaults agent.tela to Sol/high while generated Tela and skill templates remain provider-neutral; users can select another model with gb model set tela <provider/model>.

Use Backlog docs and decisions for durable repository knowledge. Prefer direct backlog commands and never edit .backlog/**/*.md by hand. Visible .backlog diffs are expected when Backlog auto-commit is not enabled. CodeGraph is optional and must not be required by generated workflows.

## Workflow Agent Summary

- Tela leads product design and frontend craft from product, code, and approved project direction; browser tooling remains opt-in through gb-ui-check.
- Icculus plans substantial work and creates Backlog tasks only when asked or approved.
- Forbin executes one assigned Backlog task by default, records plans and evidence, and finalizes status. /forbin-loop supplies fresh one-task workers and enforces warranted direct checks before finalization.
- Scribe curates durable Backlog docs and decisions, owns the lazy Project UI Style Guide lifecycle, and updates AGENTS.md only through /init-gb.
- Tactical workers receive scoped prompts and do not mutate Backlog.

## Suggested Search Terms And Freshness

Search for init target checklist, template source of truth, managed-file safety, gb-ui-check, direct-check enforcement, Tela, direction lenses, Project UI Style Guide, Tela handoff, design approval, Backlog auto-commit, and model router.

The direct-check lifecycle contract was documented in TASK-46; loop enforcement and propagation were added in TASK-47. TASK-48 renamed the canonical skill and consolidated detailed lifecycle guidance into it. The Tela workflow and migration were added in TASK-40. The Project UI Style Guide contract was added in TASK-39. The frontend workflow originated in TASK-36. The repo-map doc was retired in TASK-33 because structure is re-derivable.

## Evidence

- src/commands/init.ts and src/program.ts for init behavior.
- src/features/frontend.ts, src/features/model-policy.ts, src/features/forbin.ts, and src/features/agents.ts for workflow templates, managed guidance, model migration, and safety.
- test/init.test.ts and test/agent-browser-workflow.test.ts for template, install, lifecycle-fixture, migration, target, and safety assertions.
