---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-18 21:27'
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
- Verify: `pnpm check`, `pnpm typecheck`, and `pnpm test`; run `pnpm build` for CLI entrypoint, build configuration, emitted package shape, or default init-surface changes.
- Focused init/template tests: `pnpm vitest run test/init.test.ts -t "parseInitTargets|frontend templates|scribe templates|initCommand|CLI"`.

Biome owns lint and format with tab indentation. `pnpm check` reports diagnostics; `pnpm format` writes formatting changes.

## Init Target Contract

When adding or changing user-facing init behavior, update the `InitTarget` union when names change, `DEFAULT_TARGETS`, `FEATURES`, option/context forwarding, Commander help, `test/init.test.ts`, README, durable docs, and compact managed `AGENTS.md` guidance as applicable. External preflight commands apply only to selected features whose `command` is non-null; currently this is `backlog`. CodeGraph is optional and checked by its feature at runtime.

Default target order: `codegraph`, `backlog`, `tools`, `frontend`, `icculus`, `forbin`, `scribe`.

- `codegraph`: optional index init or sync.
- `backlog`: Backlog.md init while preserving `autoCommit` unless `--backlog-auto-commit` opts in.
- `tools`: MCP, task policy, and model-router setup.
- `frontend`: installs the managed Tela product-design agent and `gb-frontend-design` craft skill. Tela follows approved project direction, asks for user-approved style tiles only when top-level direction is unresolved, and keeps browser work opt-in through `gb-ui-debug`.
- `icculus`: planning-only task workflow and `/interrogate`.
- `forbin`: single-task execution by default, workers, commit commands, opt-in UI debugging, and parallel-wave skill.
- `scribe`: Backlog documentation curator plus `/init-gb` and `/map-repo`; Scribe also owns the canonical Project UI Style Guide lifecycle.

## Agent-Browser Direct Checks

`gb-ui-debug` is opt-in and task-scoped. It uses the agent-browser CLI for direct UI checks, not Playwright MCP. Start only when a user explicitly requests browser/UI work or an assigned task requires it.

- Require a task ID, unique run ID, canonical worktree-derived scope, target URL/routes, expected outcome, least-privilege interaction boundary, and repository-declared or explicit app launch, readiness bound/probe, isolation, and cleanup inputs. Return `blocked` rather than guessing or installing missing tooling.
- Run only non-mutating `command -v agent-browser`, `agent-browser --version`, and `agent-browser --help` preflight. Missing or incompatible tooling is `blocked`; do not install, upgrade, repair, or invoke doctor.
- Derive namespace, browser session/profile/config, artifact directory, app marker, port allocation, and test-data namespace from the scope. Reserve that complete identity tuple; never use default/shared sessions, profiles, state, ports, or persisted data.
- Prefer read-only interactions. Real accounts, credentials, production systems, destructive submissions, payments, external messages, migrations, and shared persisted data need explicit approval; without it return `unsafe`.
- Capture an outcome-linked assertion or snapshot plus concise console/network evidence. Screenshots corroborate rather than prove outcomes. Store only scoped, secret-free artifacts.
- On success, failure, timeout, or interruption, close only the owned browser session plus optional trace/HAR, then clean up only the owned app process group and marker. Reused apps are unowned and must never be stopped. Record readiness diagnostics and cleanup results in the result envelope.

## Generated Workflow Source Of Truth

Source templates under `src/features/*.ts` and their regenerated `.opencode/**` managed artifacts must change together. Generated Markdown uses `writeManagedTemplate` and `ghostbox.managed` frontmatter; legacy HTML managed markers remain accepted for upgrades. Ghostbox refuses to overwrite unmanaged files. `AGENTS.md` uses managed blocks and preserves surrounding user content.

The frontend installer writes `.opencode/agent/tela.md` and removes the retired `.opencode/agent/designer.md` only when Ghostbox managed ownership is proven. Unmanaged designer, Tela, and skill files are preserved; conflicting unmanaged destinations are reported rather than overwritten.

Repository structure is re-derivable from source and CodeGraph when available. Durable docs prioritize non-derivable goals, decisions, vocabulary, risks, invariants, and approved design direction rather than default repo maps.

## Project UI Style Guide Lifecycle

- The canonical document is a user-owned Backlog guide titled exactly `Project UI Style Guide`. `gb init` installs only workflow guidance and never prepopulates a generic or Ghostbox-managed project style-guide file.
- Tela discovers and follows approved guidance without repeatedly reopening settled choices. New products, major redesigns, or unresolved top-level direction require two or three comparable style tiles and explicit user approval; bounded work under established guidance does not.
- Scribe discovers an exact title match through the Backlog CLI and creates the guide lazily only when durable design guidance needs persistence. Multiple exact matches require user clarification.
- Guidance is `provisional` or `approved`. Updates are extensions, project-wide revisions, or local exceptions. Provisional guidance cannot override approved guidance; project-wide revisions require explicit user approval and preserve or identify superseded guidance; local exceptions stay scoped.
- Tela retains creative latitude inside approved direction. The Tela-to-Scribe handoff carries the decision, rationale, status, affected screens or components, implementation source references, superseded guidance, remaining questions, and approval evidence when status is approved. Scribe reports the guide document ID and concise update summary.
- If Backlog or Scribe support cannot persist a decision, Tela continues the design task safely, reports durable persistence as unavailable, and returns the structured handoff rather than creating an unmanaged substitute.
- The guide records design direction, qualities and anti-goals, references, palette and type roles, density/layout, geometry/surfaces, imagery/iconography, motion, responsive/accessibility guidance, source references, exceptions, open questions, and a short change log. Component APIs remain code-owned.

## Frontend Direction And Craft

`gb-frontend-design` recommends Precise Product Minimalism by default and offers Premium Dimensional, Warm Editorial, and Expressive Tech as optional direction lenses. They are starting vocabularies, not fixed themes, palettes, component kits, or restrictions; projects may blend them or define a different direction. The craft doctrine prioritizes clarity, hierarchy, purposeful visual devices, coherent systems, useful density, responsive recomposition, accessibility, complete interaction states, and project-specific distinctiveness. Techniques such as gradients, rounded surfaces, cards, depth, motion, or playfulness are judged by purpose and execution rather than categorically prohibited.

## Model And Backlog Conventions

`gb model` edits persistent `.opencode/opencode.json` defaults; restart opencode for active sessions to load them. The model-router plugin provides temporary in-memory session overrides only. Repository policy defaults `agent.tela` to Sol/high as the quality-first choice for its direction-setting and frontend-craft role while generated Tela and skill templates remain provider-neutral; users can select another model with `gb model set tela <provider/model>`.

On frontend upgrades, a policy-only `agent.designer` entry migrates to `agent.tela`, preserving user-selected model and variant values. Existing Tela choices win. Customized legacy agent configuration and unrelated repository settings are preserved rather than destructively rewritten.

Use Backlog docs and decisions for durable repository knowledge. Prefer direct `backlog ...` commands and never edit `.backlog/**/*.md` by hand. Visible `.backlog` diffs are expected when Backlog auto-commit is not enabled. CodeGraph is optional and must not be required by generated workflows.

## Workflow Agent Summary

- Tela leads product design and frontend craft from product, code, and approved project direction; browser tooling remains opt-in through `gb-ui-debug`.
- Icculus plans substantial work and creates Backlog tasks only when asked or approved.
- Forbin executes one assigned Backlog task by default, records plans and evidence, and finalizes status.
- Scribe curates durable Backlog docs and decisions, owns the lazy Project UI Style Guide lifecycle, and updates `AGENTS.md` only through `/init-gb`.
- Tactical workers receive scoped prompts and do not mutate Backlog.

## Suggested Search Terms And Freshness

Search for `init target checklist`, `template source of truth`, `managed-file safety`, `agent-browser direct checks`, `Tela`, `direction lenses`, `Project UI Style Guide`, `Tela handoff`, `design approval`, `Backlog auto-commit`, and `model router`.

The agent-browser direct-check contract was documented in TASK-46 after TASK-42/TASK-45. The Tela workflow and migration were added in TASK-40. The Project UI Style Guide contract was added in TASK-39. The frontend workflow originated in TASK-36. The repo-map doc was retired in TASK-33 because structure is re-derivable.

## Evidence

- `src/commands/init.ts` and `src/program.ts` for init behavior.
- `src/features/frontend.ts`, `src/features/model-policy.ts`, `src/features/forbin.ts`, `src/features/scribe.ts`, and `src/features/agents.ts` for workflow templates, managed guidance, model migration, and safety.
- `test/init.test.ts` and `test/agent-browser-workflow.test.ts` for template, install, lifecycle-fixture, migration, target, and safety assertions.
