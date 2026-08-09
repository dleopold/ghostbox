## Ghostbox Project Guidance

Ghostbox is a pnpm-managed TypeScript ESM CLI. The shipped binary is `gb`, built from `src/main.ts` through `tsup` into `dist/`.

## Commands

- Use `pnpm`; the lockfile declares `pnpm@9.15.9` and Node `>=20`.
- Run the CLI in source with `pnpm dev -- init --help` or `pnpm dev -- init [targets...] [--force] [--backlog-auto-commit]`.
- Manage reusable user-level workflows with `pnpm dev -- global-profile install|remove [--config-dir <path>]` or `pnpm dev -- global-profile diagnose --project-dir <repo>`; restart OpenCode after any profile configuration change.
- Use `pnpm dev -- model` for the full-screen repo model TUI; `pnpm dev -- model list` and `set|unset|set-variant|clear-variant|set-default|set-small` are the scriptable persistent forms. Variant names are opaque and exact-model-specific; parseable OpenCode metadata validates them when available, otherwise persistence is explicitly unverified.
- Focused tests: `pnpm vitest run test/init.test.ts -t "parseInitTargets"`; for Backlog init behavior use `pnpm vitest run test/init.test.ts -t "backlog|initCommand|feature commands|CLI"`.
- Normal verification: `pnpm check`, `pnpm typecheck`, and `pnpm test`; run `pnpm build` when changing CLI entrypoints, build config, or emitted package shape.
- Biome owns lint/format with tab indentation; `pnpm check` is read-only-ish diagnostics, `pnpm format` writes changes.

## Codebase Shape

- CLI wiring is `src/main.ts` -> `src/program.ts` -> `src/commands/init.ts`.
- Global-profile lifecycle, ownership, and precedence diagnostics live in `src/commands/global-profile.ts`; focused coverage is `test/global-profile.test.ts`.
- Model management lives in `src/commands/model.ts` and `src/commands/model-tui.ts`; persistent defaults are `.opencode/opencode.json` and require an OpenCode restart.
- `gb init` defaults to targets in this order: `codegraph`, `backlog`, `tools`, `frontend`, `icculus`, `forbin`, `scribe`.
- Each init target is an `InitFeature` under `src/features/`; when adding or changing init behavior, update `InitTarget`/`InitOptions`, `DEFAULT_TARGETS`, `FEATURES`, Commander help text, README, Backlog docs, and `test/init.test.ts`.
- The `frontend` target installs Tela and `gb-frontend-design`. Tela follows the Project UI Style Guide and uses user-approved style tiles when top-level direction is unresolved. Browser checks stay opt-in through `gb-ui-check`; templates remain provider-neutral, repository policy defaults Tela to Sol/high, and users can run `gb model set tela <provider/model>`.
- External preflight commands are only required for selected features whose `command` is non-null: currently `backlog`. CodeGraph is optional and checked inside `src/features/codegraph.ts` at runtime.

## Init Safety

- Keep `gb init` idempotent and conservative because it writes into target repositories.
- `gb init` must run from the Git root unless `--force` is passed.
- The `backlog` target preserves Backlog.md `autoCommit` by default after `backlog init`; pass `--backlog-auto-commit` to opt in to automatic Backlog commits. Visible `.backlog` diffs are expected in normal agent workflows until the normal commit step.
- Do not overwrite unmanaged user files; generated Markdown agent/command/skill files use `writeManagedTemplate` and must contain `ghostbox.managed` frontmatter before Ghostbox may replace them. Legacy HTML managed markers remain accepted for upgrades.
- `gb init` removes only exact retired Ghostbox-managed operational blocks and unwraps former Ghostbox project guidance into the shared document while preserving its body and unrelated content.
- `.opencode/opencode.json` is structured JSON patching: preserve unrelated config and refuse conflicting Ghostbox MCP entries instead of overwriting.
- `gb global-profile` manages only manifest-recorded, hash-verified global artifacts and fields. It is never a substitute for project setup: repository Backlog, CodeGraph, `AGENTS.md`, UI-check, model, and workflow overrides stay local; project config overrides global config.

## Workflow Files

- `.opencode/**` files in this repo are installed workflow artifacts; the source of truth for changing generated content is the template functions in `src/features/*.ts` plus assertions in `test/init.test.ts`.
- The `scribe` target installs `/map-repo` as the single context refresh, removes only managed legacy `/init-gb` and retired `/init`/`gb-init` artifacts, and preserves opencode vanilla `/init` plus unmanaged files.
- `gb model` changes persistent repo defaults and requires restarting OpenCode before changes affect running sessions.
- This repo uses Backlog.md; use it as read-only context when project/task history, docs, decisions, architecture, or workflow context is relevant. Prefer the `backlog` CLI; if it is unavailable, read `.backlog/docs/` and `.backlog/decisions/` directly and never edit `.backlog` markdown by hand.
- Durable context: `doc-1` core goal, `doc-3` workflows/conventions, `doc-4` glossary/risks (`doc-2` repo map is retired; repo structure is re-derivable, mapped on explicit request only). Useful searches: `global profile`, `optional CodeGraph`, `retired /init`, `managed-file safety`, `model router`, `init target checklist`.
- Normal plan/build workflows should not create Backlog tasks by default; suggest the primary icculus agent for substantial planning or decomposition, and the primary forbin agent for executing existing Backlog tasks.
- `/forbin-loop` allows existing uncommitted changes, preserves unrelated changes without claiming ownership or using reset/stash/clean/revert, and stops on concrete overlapping edits or conflicts.
- Normal Forbin remains one-task. Same-conversation correction-plus-resume needs a Done corrective task and exact ordered original roots/options, then one explicit production-v2 `named-resume` invocation; prompt Forbin never reconstructs queue state or applies a transition. Structural `gb loop validate-resume` proves only envelope shape.
- Production-v2 is authoritative for future fresh loop starts and named resumes only through one foreground `gb loop execute --input <exact-v1-json>` route. The managed `gb_loop_runtime` tool supplies the active OpenCode tool-context session ID and the credential-free `GB_OPENCODE_SERVER_URL`; prompt Forbin never asks users to transcribe them or selects from ambient session/process evidence. Missing, malformed, or mismatched runtime-tool evidence blocks. Prompt Forbin remains the Chat-facing intent/decision transport but has no loop-transition, worker-dispatch, journal-import, fallback, takeover, or second-writer authority. `shadow` and `compare` remain authority-free inspection; retention remains explicit single-journal exact-preview cleanup. Compatibility still requires canonical `>=1.18.5 <1.19.0` membership plus fresh health/version, `gb-task-runner` role, endpoint/response-shape, staged lifecycle, and durable-attestation evidence. Owner rollback is future-run-only and never journal-to-prompt conversion. An owner-authorized fresh successor may carry exactly one current digest-bound `supersedes` relationship from read-only predecessor inspection, and the current user instruction must name that predecessor and digest; it never retries or mutates the predecessor, excludes only that predecessor from overlap evaluation, and retains it unless the successor completes terminal Done and reconciled. Do not claim commit, deployment, reboot, cross-machine behavior, retirement of already-loaded sessions, or live model/server semantics; see doc-3/doc-4 or search `production-v2 controller`.
- `gb loop evaluate-split-lifecycle` uses relevant-only parent/lineage/prerequisite/generated-child/downstream-barrier digests, write-boundary-only authorization consumption, and deterministic child provenance; materialization is prepare-materialization -> opaque receipt -> evaluate-materialization -> acknowledged cleanup, with same-receipt-only no-write recovery and no prompt reconstruction; stale, ambiguous, unsafe, partial, conflicting, mismatched, or exhausted cases remain hard stops.
- Keep direct UI checks always opt-in through `gb-ui-check`: run one only when the current user request or assigned task explicitly requires browser/UI validation, never from inferred web-change relevance or stored configuration. Stable defaults live in the exact-title `Direct UI Check Configuration` Backlog document and are discovered only after that explicit request; normal Forbin owns the visible interview, while the visible loop controller interviews and a fresh worker persists approved values. Configuration discovery performs no agent-browser preflight; only an approved execution/resume first uses non-mutating compatibility diagnostics: agent-browser must satisfy `>=0.1.0 <1.0.0` and expose the scoped session/namespace, snapshot, console, network, screenshot, trace, and close capabilities; missing or incompatible tooling is blocked without repair. `/forbin-loop` may finalize a requested check only after a passed expected outcome, outcome-linked evidence, and verified owned-resource cleanup. `/curate-tests` is the explicit user-visible whole-suite mode of `gb-tester`; tactical Forbin delegation remains separate.
- Use `codegraph explore "..."` before grep/read when discovering code structure or call paths; do not rely on discovering `.codegraph/` because hidden or ignored directories may be missed.
