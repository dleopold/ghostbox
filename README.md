# Ghostbox

Personal TypeScript CLI for bootstrapping a standard agent-assisted coding workflow into repositories.

The shipped binary is `gb`. Its main command, `gb init`, installs Backlog.md, opencode MCP tools, the active-session model-router plugin, Ghostbox's planning, execution, frontend design, and repository-documentation agents, and optional CodeGraph indexing when CodeGraph is available. The `gb model` command manages repo-local opencode model defaults.

## Requirements

- Node.js 20 or newer
- pnpm 9.15.9
- `backlog` on `PATH` when initializing the `backlog` target

Only selected required targets are preflighted. Local template targets such as `tools`, `frontend`, `icculus`, `forbin`, and `scribe` do not require external commands. CodeGraph is optional: if `codegraph` is on `PATH`, `gb init codegraph` initializes or syncs the repository index; otherwise Ghostbox reports that CodeGraph can be installed separately and continues. If `backlog` is missing for a selected target, `gb init` reports an actionable install-or-skip hint. Repositories with an existing `.backlog/` directory can still be read directly for context, but `.backlog` markdown must not be edited by hand.

## Usage

Run from the Git repository root of the project you want to initialize:

```sh
gb init
```

By default, `gb init` installs these targets in order:

```text
codegraph, backlog, tools, frontend, icculus, forbin, scribe
```

Targets can be selected positionally and are deduplicated in the order provided:

```sh
gb init codegraph backlog tools frontend icculus forbin scribe
gb init tools forbin scribe
gb init backlog --force
```

Valid targets are:

- `codegraph`: when CodeGraph is installed, runs `codegraph init .` for a new index or `codegraph sync .` for an existing `.codegraph/`; otherwise reports that CodeGraph is optional.
- `backlog`: runs `backlog init` with Ghostbox defaults.
- `tools`: patches `.opencode/opencode.json` with Playwright and Context7 MCP entries plus standard task-routing permissions, and installs the managed `gb-model-router` opencode plugin.
- `frontend`: installs the primary `designer` agent and reusable `gb-frontend-design` skill for design-intensive web UI work. Browser inspection remains opt-in through `gb-ui-debug` when verification, interaction debugging, screenshots, console/network inspection, or an explicit request makes it useful.
- `icculus`: installs the planning agent plus the `/interrogate` command for deeper planning interviews.
- `forbin`: installs the task-execution orchestrator, worker agents, special command-mediated workflows (`/forbin-loop`, `/commit`, and `/commit-push`), and lazy skills for opt-in UI debugging and parallel execution waves.
- `scribe`: installs Scribe plus `/init-gb` and `/map-repo` repo-documentation commands; it preserves `/init` for opencode's vanilla AGENTS.md setup.

The current directory must be the Git repository root unless `--force` is passed.

## Backlog Initialization

For a new Backlog project, Ghostbox runs:

```sh
backlog init <project-name> --defaults --integration-mode cli --agent-instructions none --backlog-dir .backlog --config-location folder
```

When `.backlog/` already exists, Ghostbox treats the repository as an existing Backlog project and omits the fixed directory/config flags:

```sh
backlog init <project-name> --defaults --integration-mode cli --agent-instructions none
```

By default, Ghostbox preserves Backlog.md's existing `autoCommit` setting and does not run `backlog config set autoCommit true`. This keeps Backlog task, document, and decision edits visible in `.backlog` diffs for normal agent review, finalization, and commit workflows.

Pass `--backlog-auto-commit` to explicitly opt in to Backlog.md auto-commit behavior. Ghostbox then runs `backlog config set autoCommit true` after `backlog init`. Pass `--update-model-policy` to refresh selected Ghostbox agent model and variant defaults; without it, existing repository model settings are preserved. Ghostbox also writes its own managed Backlog guidance into `AGENTS.md`, removing Backlog.md's default generated guidance block when present.

## Installed Workflow

`gb init` initializes the selected targets with:

- Optional CodeGraph repository indexing support when the `codegraph` CLI is installed; CodeGraph's own opencode installation supplies any CodeGraph-specific agent guidance.
- Backlog.md task, documentation, and decision workflow guidance, including read-only `.backlog/docs/` and `.backlog/decisions/` fallback pointers when the Backlog CLI is unavailable.
- opencode MCP tools for Playwright and Context7.
- `gb model`, a full-screen model table TUI with scriptable `list`, `set`, `unset`, `set-default`, and `set-small` subcommands for persistent `.opencode/opencode.json` defaults. The table shows effective model, variant, source, and repository override; `unset` (or `u` in the TUI) clears an agent's repository model and reasoning overrides. The TUI loads picker choices from `opencode models` when available, merges them with repo-local values, and uses provider-first, filterable, scrolling pickers with Tab for custom entry.
- `gb-model-router`, an opencode plugin with temporary active-session model override tools; these overrides do not edit repo config and disappear when opencode exits.
- `designer`, a directly selectable frontend/UI implementation and refinement agent for design-intensive web interface work, plus the `gb-frontend-design` skill. Ghostbox does not hardcode a designer model; set one with `gb model set designer <provider/model>` if desired.
- `icculus`, a directly selectable planning-only agent that turns substantial work into Backlog.md tasks.
- `forbin`, a directly selectable execution orchestrator for existing Backlog.md tasks.
- `gb-scout`, `gb-librarian`, `gb-oracle`, `gb-builder`, and `gb-tester` worker agents for exploration, external documentation research, plan critique, implementation, and tests.
- `gb-ui-debug`, an opt-in Playwright-oriented UI debugging skill.
- `gb-parallel-waves`, a lazy skill holding the parallel implementation wave rules forbin loads only when a plan defines a parallel-safe execution wave.
- Scribe plus `/init-gb` and `/map-repo` commands for Backlog-native repository documentation and compact repo guidance refreshes.

## Safety

- `gb init` is intended to be idempotent and conservative.
- Generated Markdown agent, command, and skill files include `ghostbox.managed` frontmatter; Ghostbox refuses to overwrite unmanaged user files. Legacy HTML managed markers remain accepted for upgrades, and the TypeScript model-router plugin still uses a comment marker.
- `AGENTS.md` is patched with managed blocks while preserving surrounding user content.
- `.opencode/opencode.json` is patched as structured JSON; unrelated config is preserved, and conflicting Ghostbox MCP or task-routing entries are refused instead of overwritten.
- `gb model` changes persistent repo defaults in `.opencode/opencode.json`; restart opencode for running sessions to pick up those defaults, or use the temporary active-session plugin override tools.
- Ghostbox does not install a managed `/init` command. The Scribe target removes only retired managed Ghostbox `/init` artifacts and preserves unmanaged `/init` files so opencode's vanilla AGENTS.md setup remains available.

## Development

```sh
pnpm install
pnpm check
pnpm typecheck
pnpm test
pnpm build
```

Run the CLI from source with:

```sh
pnpm dev -- init --help
pnpm dev -- init [targets...] [--force] [--backlog-auto-commit] [--update-model-policy]
pnpm dev -- model
pnpm dev -- model list
pnpm dev -- model unset <agent>
```

## Workflow Roles

- `icculus` plans substantial work and creates Backlog.md tasks without implementing code.
- `designer` implements and refines frontend/UI work, loading `gb-frontend-design` for design-intensive UI changes and using browser tooling only through explicit `gb-ui-debug` verification/debugging.
- `/interrogate` asks icculus to work through a plan or Backlog task one decision at a time before implementation.
- `forbin` executes existing Backlog.md tasks and keeps task progress updated through the Backlog CLI.
- Scribe curates durable repo knowledge in Backlog.md docs and decisions without implementing code.
- `/init-gb` asks Scribe to refresh durable Backlog repository docs and the compact managed project block in `AGENTS.md`; `/map-repo` performs the Backlog documentation half without editing `AGENTS.md`.
- `gb-scout`, `gb-librarian`, `gb-oracle`, `gb-builder`, and `gb-tester` are focused worker agents for exploration, documentation research, plan review, implementation, and tests.
- `gb-ui-debug` is an opt-in browser debugging skill that uses Playwright MCP only when explicitly requested or required by an assigned task.
- `gb-parallel-waves` is a lazy skill with forbin's parallel execution wave rules; it loads only when a parallel-safe wave is planned or proven from task structure.

## Repo Documentation

- `/map-repo` maps architecture, entry points, workflows, conventions, glossary, risks, and verification commands into `.backlog/docs` through the Backlog CLI.
- `AGENTS.md` stays operational; durable project knowledge belongs in Backlog docs and decisions.
- Generated repository docs should describe the target repository in its own terms. They should not mention Ghostbox commands such as `gb init`, `/init-gb`, or `/map-repo` unless those commands are actual product concepts in that repository, as they are in this repo.
