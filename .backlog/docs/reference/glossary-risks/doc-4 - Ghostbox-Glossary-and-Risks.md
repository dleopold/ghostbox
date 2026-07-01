---
id: doc-4
title: Ghostbox Glossary and Risks
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-01 04:25'
tags:
  - ghostbox
  - glossary
  - risks
  - safety
  - verification
---
# Ghostbox Glossary and Risks

Type: glossary, risk register
Tags: ghostbox, glossary, risks, safety, verification

## Glossary

- **Ghostbox**: this CLI and workflow package; installs agent-assisted coding workflow artifacts into target repositories.
- **`gb`**: shipped binary built from `src/main.ts` into `dist/main.js`.
- **`gb init`**: main command that initializes selected targets in the current repository.
- **Init target**: one selectable bootstrap unit: `codegraph`, `backlog`, `tools`, `icculus`, `forbin`, or `scribe`.
- **`InitFeature`**: interface implemented by each target; includes `target`, optional external `command`, `description`, and `run` behavior.
- **Managed marker**: HTML comment such as `<!-- ghostbox:managed forbin -->` that proves Ghostbox owns a generated file path.
- **Managed block**: `AGENTS.md` block delimited by `<!-- ghostbox:start NAME -->` and `<!-- ghostbox:end NAME -->`.
- **CodeGraph**: repository indexing/exploration tool initialized by the `codegraph` target and preferred before grep/read when available.
- **Backlog.md / Backlog**: CLI-backed task, docs, and decision system initialized by the `backlog` target.
- **opencode MCP tools**: configured tool integrations in `.opencode/opencode.json`; Ghostbox currently installs Playwright and Context7 entries.
- **icculus**: planning-only agent that turns substantial work into Backlog tasks and supports `/icculus` and `/interrogate`.
- **forbin**: Backlog task execution orchestrator that coordinates worker agents.
- **Scribe**: repo documentation curator that writes durable repo docs/decisions through the Backlog CLI.
- **Worker agents**: `gb-scout`, `gb-librarian`, `gb-oracle`, `gb-builder`, and `gb-tester`.
- **`gb-ui-debug`**: opt-in Playwright-oriented UI debugging skill.

## Risk register

### Writes into user repositories

`gb init` writes to target repositories, including `AGENTS.md`, `.opencode/**`, `.backlog/`, and CodeGraph state. Safety depends on the Git-root guard, managed markers, structured JSON conflict checks, and idempotent behavior.

Verification evidence: tests for `assertGitRoot`, managed templates, managed blocks, opencode conflict refusal, and feature installs in `test/init.test.ts`.

### Template source-of-truth drift

Installed `.opencode/**` files in this repo are artifacts, while source templates live in `src/features/*.ts`. Editing installed files directly can create drift and weak tests.

Mitigation: update template functions and matching tests together.

### Target registry drift

Adding/removing an init target requires coordinated changes in the type union, default list, feature registry, Commander help, README, and tests. Missing any one can produce user-facing inconsistency.

Mitigation: follow the target-change checklist in `Ghostbox Workflows and Conventions`.

### External command availability

Only selected features with non-null `command` are preflighted. Currently this covers `codegraph` and `backlog`; changes to external behavior must keep `InitFeature.command` accurate.

### Backlog reinitialization behavior

When `.backlog/` exists, `backlogFeature` omits fixed `--backlog-dir` and `--config-location` flags. This protects existing projects but makes behavior dependent on directory presence.

### Documentation freshness

README, AGENTS.md, Backlog docs, template strings, and tests all describe workflow behavior. Code should be treated as current if docs conflict, and Scribe should refresh durable docs after behavior changes.

## Unknowns

- No release/publish workflow beyond local `pnpm build` is documented.
- No CI configuration was found during this mapping.
- Compatibility outside Linux/macOS shells is only partially visible; `commandExists` has a Windows branch, but the main workflow appears optimized for local CLI use.

## Evidence

- `README.md` lines 3-5, 38-45, 65-84, 103-116.
- `src/commands/init.ts` lines 11-17, 29-34, 59-74, 101-154.
- `src/features/backlog.ts` lines 31-60.
- `src/features/tools.ts` lines 20-64, 67-80, 82-194.
- `src/features/icculus.ts` lines 15-44.
- `src/features/forbin.ts` lines 15-42, 44-136, 152-204.
- `src/features/scribe.ts` lines 9-34, 36-116, 119-171, 174-211.
- `src/features/agents.ts` lines 25-112.
- `src/lib/managed-template.ts` lines 4-30.
- `src/lib/git.ts` lines 21-47.
- `test/init.test.ts` lines 56-245 and broader template/config coverage.
