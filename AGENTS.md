<!-- ghostbox:start project -->
## Ghostbox Project Guidance

Ghostbox is a pnpm-managed TypeScript ESM CLI. The shipped binary is `gb`, built from `src/main.ts` through `tsup` into `dist/`.

## Commands

- Use `pnpm`; the lockfile declares `pnpm@9.15.9` and Node `>=20`.
- Run the CLI in source with `pnpm dev -- init --help` or `pnpm dev -- init [targets...] [--force] [--backlog-auto-commit]`.
- Use `pnpm dev -- model` for the full-screen repo model TUI; `pnpm dev -- model list` and `set|unset|set-variant|clear-variant|set-default|set-small` are the scriptable persistent forms. Variant names are opaque and exact-model-specific; parseable OpenCode metadata validates them when available, otherwise persistence is explicitly unverified.
- Focused tests: `pnpm vitest run test/init.test.ts -t "parseInitTargets"`; for Backlog init behavior use `pnpm vitest run test/init.test.ts -t "backlog|initCommand|feature commands|CLI"`.
- Normal verification: `pnpm check`, `pnpm typecheck`, and `pnpm test`; run `pnpm build` when changing CLI entrypoints, build config, or emitted package shape.
- Biome owns lint/format with tab indentation; `pnpm check` is read-only-ish diagnostics, `pnpm format` writes changes.

## Codebase Shape

- CLI wiring is `src/main.ts` -> `src/program.ts` -> `src/commands/init.ts`.
- Model management lives in `src/commands/model.ts` and `src/commands/model-tui.ts`; persistent defaults are `.opencode/opencode.json`, while the generated model-router plugin handles active-session overrides only.
- `gb init` defaults to targets in this order: `codegraph`, `backlog`, `tools`, `frontend`, `icculus`, `forbin`, `scribe`.
- Each init target is an `InitFeature` under `src/features/`; when adding or changing init behavior, update `InitTarget`/`InitOptions`, `DEFAULT_TARGETS`, `FEATURES`, Commander help text, README, Backlog docs, and `test/init.test.ts`.
- The `frontend` target installs Tela and `gb-frontend-design`. Tela follows the Project UI Style Guide and uses user-approved style tiles when top-level direction is unresolved. Browser checks stay opt-in through `gb-ui-check`; templates remain provider-neutral, repository policy defaults Tela to Sol/high, and users can run `gb model set tela <provider/model>`.
- External preflight commands are only required for selected features whose `command` is non-null: currently `backlog`. CodeGraph is optional and checked inside `src/features/codegraph.ts` at runtime.

## Init Safety

- Keep `gb init` idempotent and conservative because it writes into target repositories.
- `gb init` must run from the Git root unless `--force` is passed.
- The `backlog` target preserves Backlog.md `autoCommit` by default after `backlog init`; pass `--backlog-auto-commit` to opt in to automatic Backlog commits. Visible `.backlog` diffs are expected in normal agent workflows until the normal commit step.
- Do not overwrite unmanaged user files; generated Markdown agent/command/skill files use `writeManagedTemplate` and must contain `ghostbox.managed` frontmatter before Ghostbox may replace them. Legacy HTML managed markers remain accepted for upgrades; the TypeScript model-router plugin still uses a comment marker.
- Text guidance in `AGENTS.md` is patched with managed blocks via `upsertManagedBlock`; preserve surrounding user content.
- `.opencode/opencode.json` is structured JSON patching: preserve unrelated config and refuse conflicting Ghostbox MCP entries instead of overwriting.

## Workflow Files

- `.opencode/**` files in this repo are installed workflow artifacts; the source of truth for changing generated content is the template functions in `src/features/*.ts` plus assertions in `test/init.test.ts`.
- The `scribe` target installs `/map-repo` as the single context refresh, removes only managed legacy `/init-gb` and retired `/init`/`gb-init` artifacts, and preserves opencode vanilla `/init` plus unmanaged files.
- `gb model` changes persistent repo defaults and requires restarting opencode for running sessions; the `gb-model-router` opencode plugin provides temporary in-memory active-session overrides.
- This repo uses Backlog.md; use it as read-only context when project/task history, docs, decisions, architecture, or workflow context is relevant. Prefer the `backlog` CLI; if it is unavailable, read `.backlog/docs/` and `.backlog/decisions/` directly and never edit `.backlog` markdown by hand.
- Durable context: `doc-1` core goal, `doc-3` workflows/conventions, `doc-4` glossary/risks (`doc-2` repo map is retired; repo structure is re-derivable, mapped on explicit request only). Useful searches: `optional CodeGraph`, `retired /init`, `managed-file safety`, `model router`, `init target checklist`.
- Normal plan/build workflows should not create Backlog tasks by default; suggest the primary icculus agent for substantial planning or decomposition, and the primary forbin agent for executing existing Backlog tasks.
- `/forbin-loop` uses deterministic read-only worktree classification: stable initial and unrelated drift is preserved without task ownership, Backlog drift requires semantic rereads, and unowned control-plane, prior-task, overlap, topology, or unstable evidence fails closed. See `doc-3`/`doc-4` or search `worktree attribution`.
- Normal Forbin remains one-task. Same-conversation correction-plus-resume needs a Done corrective task, exact ordered original roots plus effective review/split/repair options, and one fresh controller dispatch; structural `gb loop validate-resume` proves only envelope shape. First dispatch consumes authorization regardless of outcome: no self-orchestration, implicit retry, run ID, or replay-prevention claim. See `doc-3`/`doc-4` or search `correction-plus-resume`.
- Keep direct UI checks always opt-in through `gb-ui-check`: run one only when the current user request or assigned task explicitly requires browser/UI validation, never from inferred web-change relevance or stored configuration. Stable defaults live in the exact-title `Direct UI Check Configuration` Backlog document and are discovered only after that explicit request; normal Forbin owns the visible interview, while the visible loop controller interviews and a fresh worker persists approved values. Configuration discovery performs no agent-browser preflight; only an approved execution/resume first uses non-mutating compatibility diagnostics: agent-browser must satisfy `>=0.1.0 <1.0.0` and expose the scoped session/namespace, snapshot, console, network, screenshot, trace, and close capabilities; missing or incompatible tooling is blocked without repair. `/forbin-loop` may finalize a requested check only after a passed expected outcome, outcome-linked evidence, and verified owned-resource cleanup. `/curate-tests` is the explicit user-visible whole-suite mode of `gb-tester`; tactical Forbin delegation remains separate.
- Use `codegraph explore "..."` before grep/read when discovering code structure or call paths; do not rely on discovering `.codegraph/` because hidden or ignored directories may be missed.
<!-- ghostbox:end project -->

<!-- ghostbox:start scribe -->
Use Scribe directly or through /map-repo for high-density, non-derivable repo knowledge, project charter reviews, the compact managed AGENTS.md project block, and the lazily created canonical Project UI Style Guide. /map-repo is the single context-refresh command. Prefer pruning or consolidation over accumulation; omit facts easily recovered from code. Keep AGENTS.md operational; put durable repo knowledge in Backlog docs and decisions through the Backlog CLI.
<!-- ghostbox:end scribe -->

<!-- ghostbox:start backlog -->
When project or task context is relevant, use Backlog as read-only context before editing:

- Run `backlog instructions overview` when the request mentions tasks, plans, repo docs, decisions, architecture, workflows, or prior project context.
- Search durable context with `backlog search "<topic>" --plain`, `backlog search "<topic>" --type document --plain`, and `backlog search "<topic>" --type decision --plain`.
- List or read docs with `backlog doc list --plain` and `backlog doc view <doc-id> --plain`.
- Read explicit tasks with `backlog task view <task-id> --plain`.
- Run Backlog commands directly with `backlog ...`; do not prefix them with environment assignments such as `TERM=dumb`, wrappers, or chained shell commands.
- If the `backlog` CLI is unavailable but `.backlog/` exists, say the CLI is recommended, ask whether to install it when writes are needed, and read committed context directly from `.backlog/docs/` and `.backlog/decisions/`; read `.backlog/tasks/` only when task history is relevant.
- Never modify `.backlog/**/*.md` directly; Backlog writes must go through the CLI.
- Ghostbox leaves Backlog.md `autoCommit` unchanged by default; visible `.backlog` diffs are expected in normal agent workflows until the normal commit step.
- Do not create or edit Backlog tasks, docs, or decisions in normal plan/build flow unless the user explicitly asks or an exact bounded Forbin final-phase Scribe handoff applies; use icculus for task planning and Scribe for repo docs/decisions.
- Treat Scribe dry-run output, including `/map-repo dry run`, as advisory only; do not convert it into Backlog tasks, docs, or implementation unless the user explicitly approves that next step.
- If Backlog docs conflict with code, treat code as current, mention the stale doc risk, and suggest Scribe if durable docs should be updated.
<!-- ghostbox:end backlog -->

<!-- ghostbox:start forbin -->
Use icculus to plan; forbin runs one existing task unless /forbin-loop. Same-conversation correction-plus-resume needs a Done correction, exact roots/options, a baseline token, and one fresh controller; no generic entry, retry, or replay claim. /forbin-loop uses fresh-worker dependency-aware serial queues with downstream skips; review=auto|ask|off|always. Worktree preserves initial/unrelated drift, rereads Backlog, and fails closed on control-plane/prior-task drift. Splits: bounded (5/proposal, 12/invocation, depth 1); ask gates, off disables. Within-child criterion dedup gets 2 revisions; cross-child ownership, ordering, semantic, stale, unsafe, or no-progress stops. Limits are not transactional. It validates manifests; a worker creates/re-reads children; a fresh parent reconciles criteria. Direct UI checks are opt-in only when the user/task requires browser/UI validation; normal Forbin interviews, the loop controller interviews and a fresh worker persists approval; passed checks need evidence and cleanup. Docs: `source-generated-sync` stays task-owned; exact durable doc/decision/managed-AGENTS drift auto-routes one bounded final-phase Scribe subagent with no extra prompt; `no-durable-drift` keeps the note + milestone `/map-repo`. `review-ready` stays In Progress through review/remediation or bypass, final-phase `documentation-required` auto-routes bounded Scribe, then `finalize-task`; repair=bounded|ask|off and owner gates stop. Load lazy `gb-forbin-remediation`. `materialized` recomputes/resumes; `configuration-required` pauses/resumes that task; `split-proposed` pauses for validation; `worktree-attribution-review` audits before skips and resumes unsupported claims; other non-done results stop/skip downstream. /curate-tests opens the existing gb-tester in approval-gated mode. Commit commands relay result only; then stop.
<!-- ghostbox:end forbin -->
