<!-- ghostbox:start project -->
## Ghostbox Project Guidance

Ghostbox is a pnpm-managed TypeScript ESM CLI. The shipped binary is `gb`, built from `src/main.ts` through `tsup` into `dist/`.

## Commands

- Use `pnpm`; the lockfile declares `pnpm@9.15.9` and Node `>=20`.
- Run the CLI in source with `pnpm dev -- init --help` or `pnpm dev -- init [targets...] [--force]`.
- Focused tests: `pnpm vitest run test/init.test.ts -t "parseInitTargets"`.
- Normal verification: `pnpm check`, `pnpm typecheck`, and `pnpm test`; run `pnpm build` when changing CLI entrypoints, build config, or emitted package shape.
- Biome owns lint/format with tab indentation; `pnpm check` is read-only-ish diagnostics, `pnpm format` writes changes.

## Codebase Shape

- CLI wiring is `src/main.ts` -> `src/program.ts` -> `src/commands/init.ts`.
- `gb init` defaults to targets in this order: `codegraph`, `backlog`, `tools`, `icculus`, `forbin`, `steward`.
- Each init target is an `InitFeature` under `src/features/`; when adding a target, update `InitTarget`, `DEFAULT_TARGETS`, `FEATURES`, Commander help text, and `test/init.test.ts`.
- External preflight commands are only required for selected features whose `command` is non-null: currently `codegraph` and `backlog`.

## Init Safety

- Keep `gb init` idempotent and conservative because it writes into target repositories.
- `gb init` must run from the Git root unless `--force` is passed.
- Do not overwrite unmanaged user files; generated agent/command/skill files use `writeManagedTemplate` and must contain their `<!-- ghostbox:managed ... -->` marker before Ghostbox may replace them.
- Text guidance in `AGENTS.md` is patched with managed blocks via `upsertManagedBlock`; preserve surrounding user content.
- `.opencode/opencode.json` is structured JSON patching: preserve unrelated config and refuse conflicting Ghostbox MCP entries instead of overwriting.

## Workflow Files

- `.opencode/**` files in this repo are installed workflow artifacts; the source of truth for changing generated content is the template functions in `src/features/*.ts` plus assertions in `test/init.test.ts`.
- This repo uses Backlog.md; run `backlog instructions overview` before acting, and use the `backlog` CLI rather than editing `.backlog` markdown directly.
- Normal plan/build workflows should not create Backlog tasks by default; suggest icculus for substantial planning or decomposition, and forbin for executing existing Backlog tasks.
- Keep browser/UI debugging opt-in through the `gb-ui-debug` skill; do not launch Playwright/UI debugging unless explicitly requested or required by an assigned task.
- `.codegraph/` exists in this repo; use `codegraph explore "..."` before grep/read when discovering code structure or call paths.
<!-- ghostbox:end project -->

<!-- ghostbox:start steward -->
Use gb-steward for repo documentation curation, project charter reviews, and grilling plans against Backlog docs and decisions. Keep AGENTS.md operational; put durable repo knowledge in Backlog docs and decisions through the Backlog CLI.
<!-- ghostbox:end steward -->

<!-- BACKLOG.MD GUIDELINES START -->
<CRITICAL_INSTRUCTION>

## Backlog.md Workflow

This project uses Backlog.md for task and project management.

**For every user request in this project, run `backlog instructions overview` before answering or taking action.**

Use the overview to decide whether to search, read, create, or update Backlog tasks.

Use the detailed guides when needed:
- `backlog instructions task-creation` for creating or splitting tasks
- `backlog instructions task-execution` for planning and implementation workflow
- `backlog instructions task-finalization` for completion and handoff

Use `backlog <command> --help` before running unfamiliar commands. Help shows options, fields, and examples.

Do not edit Backlog task, draft, document, decision, or milestone markdown files directly. Use the `backlog` CLI so metadata, relationships, and history stay consistent.

</CRITICAL_INSTRUCTION>
<!-- BACKLOG.MD GUIDELINES END -->
