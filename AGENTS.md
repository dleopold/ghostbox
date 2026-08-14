## Ghostbox Project Guidance

Ghostbox is a pnpm-managed TypeScript ESM CLI. The shipped binary is `gb`, built from `src/main.ts` through `tsup` into `dist/`.

## Commands

- Use `pnpm`; the lockfile declares `pnpm@9.15.9` and Node `>=20`.
- Run the CLI in source with `pnpm dev -- init --help` or `pnpm dev -- init [targets...] [--force] [--backlog-auto-commit]`.
- Run the operational read-only readiness probe with stable `gb start [--json|--verbose]`; ready requires Git root, a paired compatible global profile, Backlog, and the managed-equivalent Context7 entry. `pnpm dev -- start` inspects compatibility against in-progress source and may intentionally report stale before promotion. Action states exit 1; CodeGraph is optional unless an existing index creates an expectation.
- Keep the normal `gb` executable paired with its installed global profile. `pnpm build` and the post-commit hook update only mutable development output; `pnpm local:install` explicitly promotes one staged CLI snapshot and its global profile together, then requires an OpenCode restart. Use `gb global-profile install|remove [--config-dir <path>]` or `gb global-profile diagnose --project-dir <repo>` for the promoted profile; do not install an in-progress source profile separately when other projects rely on stable `gb`.
- Use `pnpm dev -- model` for the full-screen repo model TUI; `pnpm dev -- model list` and `set|unset|set-variant|clear-variant|set-default|set-small` manage explicit persistent repository overrides. The managed global profile supplies complete-agent model/variant defaults; supported project config sources override them, while CLI writes stay visible in `.opencode/opencode.json` and fail when later JSONC or same-name agent frontmatter would shadow the targeted field. Listings report configured provenance, not proven runtime/session selection. With paired explicit `--server-url` and `--session`, list and TUI separately show read-only observed session evidence; it neither persists nor overrides a native non-persistent session choice, does not use ambient discovery or private storage, and reports an unavailable variant honestly. Variant names are opaque and exact-model-specific; parseable OpenCode metadata validates them when available, otherwise persistence is explicitly unverified. Restart OpenCode after persistent changes.
- Focused tests: `pnpm vitest run test/start.test.ts`; use `pnpm vitest run test/init.test.ts -t "parseInitTargets"` for init parsing and `pnpm vitest run test/init.test.ts -t "backlog|initCommand|feature commands|CLI"` for Backlog init behavior.
- Normal verification: `pnpm check`, `pnpm typecheck`, and `pnpm test`; run `pnpm build` when changing CLI entrypoints, build config, or emitted package shape.
- Biome owns lint/format with tab indentation; `pnpm check` is read-only-ish diagnostics, `pnpm format` writes changes.

## Codebase Shape

- CLI wiring is `src/main.ts` -> `src/program.ts` -> `src/commands/init.ts`.
- Readiness is implemented in `src/commands/start.ts`; the approval-gated global `/gb-setup` template is `src/features/setup.ts`.
- Global-profile lifecycle, ownership, and precedence diagnostics live in `src/commands/global-profile.ts`; focused coverage is `test/global-profile.test.ts`.
- Model management lives in `src/commands/model.ts` and `src/commands/model-tui.ts`; global defaults are owned through `src/commands/global-profile.ts`, repository overrides are written to `.opencode/opencode.json`, and persistent changes require an OpenCode restart.
- `gb init` defaults to targets in this order: `codegraph`, `backlog`, `tools`, `frontend`, `icculus`, `forbin`, `scribe`.
- Each init target is an `InitFeature` under `src/features/`; when changing init behavior, update `InitTarget`/`InitOptions`, `DEFAULT_TARGETS`, `FEATURES`, Commander help, README, Backlog docs, `test/init.test.ts`, and only exact stale AGENTS.md guidance.
- The `frontend` target normally retires only byte-identical current Ghostbox-managed local copies of Tela and `gb-frontend-design`; `--force` may retire matching managed copies despite content drift. The global profile supplies reusable workflow artifacts; browser checks stay opt-in through `gb-ui-check`, templates remain provider-neutral, and project model choices remain configurable with `gb model set tela <provider/model>`.
- External preflight commands are only required for selected features whose `command` is non-null: currently `backlog`. CodeGraph is optional and checked inside `src/features/codegraph.ts` at runtime.

## Init Safety

- Keep `gb init` idempotent and conservative because it writes into target repositories.
- `gb init` must run from the Git root unless `--force` is passed. Force also authorizes selected targets to remove matching Ghostbox-managed local artifacts regardless of content.
- The `forbin` target removes only the retired `.gb/forbin/` rule from `.gitignore`; preserve all unrelated ignore content.
- The `backlog` target preserves Backlog.md `autoCommit` by default after `backlog init`; pass `--backlog-auto-commit` to opt in to automatic Backlog commits. Visible `.backlog` diffs are expected in normal agent workflows until the normal commit step.
- Do not overwrite unmanaged user files. Normal repository migration removes current-path managed local agent, command, skill, and runtime files only when byte-identical to current templates; changed matching files fail before retirement and remain intact. With `--force`, matching Ghostbox-managed files may be removed despite content drift, but unmanaged and foreign-managed files remain intact. Legacy HTML managed markers remain accepted for migration.
- `gb init` removes only exact retired Ghostbox-managed operational blocks and unwraps former Ghostbox project guidance into the shared document while preserving its body and unrelated content.
- `.opencode/opencode.json` is structured JSON patching: preserve unrelated config, retain the repository Context7 MCP entry, retire only the complete recognizable local Build/Plan task policy, and refuse conflicting Ghostbox MCP entries instead of overwriting.
- `gb global-profile` manages only manifest-recorded, hash-verified global artifacts and fields. Repository Backlog, CodeGraph, `AGENTS.md`, UI-check, explicit model choices, and unmanaged workflow overrides remain local; project config overrides global config.

## Workflow Files

- Reusable workflow templates are sourced in `src/features/*.ts`; `gb init` normally migrates only byte-identical current local copies rather than installing them, while `--force` retires matching managed copies despite content drift. `test/init.test.ts` covers both modes.
- The `scribe` target normally retires only byte-identical current Ghostbox-managed local Scribe and `/map-repo` copies plus matching legacy artifacts; force may retire changed matching current copies, but opencode vanilla `/init`, unmanaged files, and foreign-managed files remain preserved.
- `gb model` changes explicit persistent repository choices and requires restarting OpenCode before changes affect running sessions.
- Only the primary Tela, icculus, and Forbin templates automatically run one `gb start` probe. `/gb-setup` reads `gb start --json`, proposes exact `gb init` targets, requires current-user approval before one `gb init` invocation, and may suggest—but never invoke—`/map-repo`; it is distinct from `/init` and retired `/init-gb`/`gb-init` names.
- This repo uses Backlog.md; use it as read-only context when project/task history, docs, decisions, architecture, or workflow context is relevant. Prefer the `backlog` CLI; if it is unavailable, read `.backlog/docs/` and `.backlog/decisions/` directly and never edit `.backlog` markdown by hand.
- Durable context: `doc-1` core goal, `doc-3` workflows/conventions, `doc-4` glossary/risks (`doc-2` repo map is retired; repo structure is re-derivable, mapped on explicit request only). Useful searches: `global profile`, `optional CodeGraph`, `retired /init`, `managed-file safety`, `model router`, `init target checklist`.
- Normal plan/build workflows should not create Backlog tasks by default; suggest the primary icculus agent for substantial planning or decomposition, and the primary forbin agent for executing existing Backlog tasks.
- Ghostbox amendment to the upstream `backlog instructions task-creation` guide: tasks shaped by substantial planning research carry an advisory Draft Plan (verified findings, relevant seams, ruled-out approaches with reasons — findings, not speculation); binding scope stays in the description, acceptance criteria, and referenced decisions. Executors verify a Draft Plan against current code at activation and own the final Implementation Plan. Keep decision records minimal: commitments, rationale, and rejected alternatives only.
- Forbin executes exactly one Backlog task per explicit request. Multi-task execution is unavailable until a replacement is separately designed and proven.
- Keep direct UI checks always opt-in through `gb-ui-check`: run one only when the current user request or assigned task explicitly requires browser/UI validation, never from inferred web-change relevance or stored configuration. Stable defaults live in the exact-title `Direct UI Check Configuration` Backlog document and are discovered only after that explicit request. Configuration discovery performs no agent-browser preflight; an approved execution first uses non-mutating compatibility diagnostics. A requested check succeeds only after a passed expected outcome, outcome-linked evidence, and verified owned-resource cleanup. `/curate-tests` remains the explicit user-visible whole-suite mode of `gb-tester`.
- Use `codegraph explore "..."` before grep/read when discovering code structure or call paths; do not rely on discovering `.codegraph/` because hidden or ignored directories may be missed.
