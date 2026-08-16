# Ghostbox

Personal TypeScript CLI for bootstrapping a standard agent-assisted coding workflow into repositories.

The shipped binary is `gb`. Install Ghostbox's reusable agents, commands, skills, permissions, and universal defaults once with `gb global-profile install`. Then use the approval-gated `/gb-setup` workflow to inspect and enroll a repository through `gb init`, which remains the only setup mutator. The `gb model` command manages repo-local OpenCode model overrides.

## Requirements

- Node.js 20 or newer
- pnpm 9.15.9
- `backlog` on `PATH` when initializing the `backlog` target

Only selected required targets are preflighted. Migration targets such as `tools`, `frontend`, `icculus`, `forbin`, and `scribe` do not require external commands. CodeGraph is optional: if `codegraph` is on `PATH`, `gb init codegraph` initializes or syncs the repository index; otherwise Ghostbox reports that CodeGraph can be installed separately and continues. If `backlog` is missing for a selected target, `gb init` reports an actionable install-or-skip hint. Repositories with an existing `.backlog/` directory can still be read directly for context, but `.backlog` markdown must not be edited by hand.

## Usage

Check the current repository without changing files, configuration, indexes, or Backlog state:

```sh
gb start
gb start --agent
gb start --json
gb start --verbose
```

`gb start` checks the running CLI, Git-root state, managed global-profile compatibility, and repository enrollment. Normal enrollment requires initialized Backlog state plus Ghostbox's managed-equivalent Context7 repository entry. CodeGraph is optional and omitted from normal output unless an existing `.codegraph/` index creates an initialized expectation. The default output is one line when ready and at most three short action lines otherwise; `--agent` is silent when ready and prints the same bounded actions otherwise, `--json` emits the stable version-1 automation result, and `--verbose` prints bounded diagnostics. The probe exits zero only when ready and never installs, initializes, repairs, indexes, or writes state.

The globally installed primary Tela, icculus, and Forbin agents run `gb start --agent` once at the start of a primary interaction, adding no readiness payload to the session when the repository is ready. Scribe, worker subagents, commands, and skills do not repeat it unless an explicit workflow requires fresh state.

Invoke `/gb-setup` for interactive project enrollment. It reuses `gb start --json`, presents the exact proposed `gb init` target list, and requires explicit current-user approval of that command before invoking it once. A ready repository produces no initialization call. After successful setup it suggests `/map-repo` as an optional documentation refresh but never invokes it. `/gb-setup` means environment setup: it is not OpenCode `/init`, the retired `/init-gb` or `gb-init` workflow, or documentation mapping, and no redundant `gb setup` CLI alias exists.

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
gb init frontend --force
```

Valid targets are:

- `codegraph`: when CodeGraph is installed, runs `codegraph init .` for a new index or `codegraph sync .` for an existing `.codegraph/`; otherwise reports that CodeGraph is optional.
- `backlog`: runs `backlog init` with Ghostbox defaults.
- `tools`: patches `.opencode/opencode.json` with the repository Context7 MCP entry, removes only the complete recognizable project-local Build/Plan task policy now owned globally, safely removes only the exact legacy Ghostbox browser-MCP entry, and retires managed local runtime/model-router artifacts. Direct UI checks use the globally installed opt-in agent-browser CLI skill rather than an MCP server.
- `frontend`: retires only Ghostbox-managed repository copies of Tela and `gb-frontend-design`; unmanaged project overrides are preserved.
- `icculus`: retires only Ghostbox-managed repository copies of icculus and `/interrogate`.
- `forbin`: retires Ghostbox-managed repository copies of Forbin workflow artifacts, including obsolete multi-task execution artifacts, and removes the retired `.gb/forbin/` ignore rule while preserving unrelated ignore content and unmanaged project overrides.
- `scribe`: retires only Ghostbox-managed repository copies of Scribe, `/map-repo`, and legacy Scribe artifacts while preserving unmanaged `/init` and other project overrides.

The current directory must be the Git repository root unless `--force` is passed. Force also authorizes selected migration targets to retire matching Ghostbox-managed local files even when their contents changed. It never authorizes removal of unmanaged or foreign-managed files, and structured `.opencode/opencode.json` migration keeps its normal signature and conflict checks.

## Global Ghostbox Profile

Install Ghostbox's reusable OpenCode workflow profile once at the user level:

```sh
gb global-profile install
gb global-profile diagnose --project-dir /path/to/repository
```

The profile defaults to `$XDG_CONFIG_HOME/opencode` when `XDG_CONFIG_HOME` is an absolute non-empty path, otherwise `~/.config/opencode`. `--config-dir <path>` selects another supported configuration root. Installation adds the complete managed Ghostbox agents, commands (including `/gb-setup`), skills, and the charter-loop plugin (`plugin/gb-loop.ts`) without selecting a default agent. It supplies the approved model and variant defaults only for those complete managed agents and appends deny rules for `gb-*` and `scribe` tasks to OpenCode's standard Build and Plan agents, so Ghostbox remains dormant in ordinary repositories until a Ghostbox agent or workflow is explicitly invoked. Upgrades remove unchanged manifest-recorded artifacts retired by the current profile.

Ownership is recorded in `.ghostbox/global-profile.json` under the selected global configuration root. The versioned manifest lists every managed artifact and its content hash, plus only the permission, model, variant, and container fields Ghostbox added. Pre-existing agent model choices remain unmanaged user overrides. Reinstalling an unchanged profile is idempotent; an upgrade may add newly managed artifacts and model defaults, but refuses changed or missing recorded files, changed owned policy, unmanaged same-name or singular/plural aliases, ambiguous permission ordering, invalid ownership metadata, and symbolic-link traversal. Unrelated global configuration and unmanaged files remain user-owned.

OpenCode deep-merges global configuration before repository configuration, with later project sources winning. Explicit model and variant values in repository `.opencode/opencode.json` therefore override the inherited Ghostbox defaults; removing only those local fields reveals the inherited values again. Same-name unmanaged repository workflow artifacts remain intentional project overrides, although directory loading order is source-derived rather than an upstream compatibility promise. Use `gb global-profile diagnose` to report overlapping configuration values and artifacts before migration. After installing the global profile, run `gb init` with the relevant targets in each repository: byte-identical Ghostbox-managed local workflow copies are retired normally, or pass `--force` to retire matching managed copies despite content drift. Unmanaged and foreign-managed files are preserved in either mode. The global profile excludes repository-specific Backlog data, CodeGraph state, `AGENTS.md` guidance, UI-check decisions, project model choices, and other project state.

Remove the profile with:

```sh
gb global-profile remove
```

Removal deletes only unchanged manifest-recorded artifacts and Ghostbox-owned configuration fields. It refuses changed artifacts or policy, incomplete ownership evidence, and comment-bearing configuration when comment-safe field removal cannot be guaranteed. Resolve the reported conflict rather than deleting the manifest by hand.

Restart OpenCode after every install, upgrade, or removal.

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

Pass `--backlog-auto-commit` to explicitly opt in to Backlog.md auto-commit behavior. Ghostbox then runs `backlog config set autoCommit true` after `backlog init`. Initialization does not seed or refresh repository model policy; use `gb model` for explicit project overrides. Ghostbox does not add operational Backlog, Forbin, or Scribe guidance to `AGENTS.md`; selected legacy targets remove only their exact retired Ghostbox-managed blocks and unwrap the former project block while preserving its repo-native content.

## Installed Workflow

The global profile supplies the reusable Ghostbox workflow. `gb init` initializes only selected repository state:

- Optional CodeGraph repository indexing support when the `codegraph` CLI is installed; CodeGraph's own opencode installation supplies any CodeGraph-specific agent guidance.
- Backlog.md repository state used by the globally installed workflow, including read-only `.backlog/docs/` and `.backlog/decisions/` fallback behavior when the Backlog CLI is unavailable.
- the repository Context7 OpenCode MCP entry; the global profile owns reusable direct UI-check guidance.
- `gb model`, a full-screen model table TUI with scriptable `list`, `set`, `unset`, `set-variant`, `clear-variant`, `set-default`, and `set-small` subcommands for persistent `.opencode/opencode.json` overrides. The table merges supported global, repository-root, `.opencode` JSON/JSONC, and project agent-frontmatter sources in their supported order and shows configured model, variant, provenance, and repository override. Optional paired `--server-url <url> --session <id>` arguments on the TUI and `list` perform bounded credential-free read-only requests to that explicit healthy OpenCode server and report its observed session model separately; no server or session is discovered automatically. A session variant is reported only when the response contains it; unavailable, malformed, redirected, or failed evidence remains visibly unavailable and never falls back to configured provenance. Native OpenCode session selection remains non-persistent and can differ from configured defaults without changing global or repository configuration. Because the CLI writes only the visible JSON override file, mutations fail clearly when later `.opencode/opencode.jsonc` or same-name agent frontmatter would shadow the targeted field. `unset` (or `u` in the TUI) clears an agent's repository model, variant, and reasoning overrides so inherited configured policy is visible again. Agent variants are opaque, exact provider/model-specific values: when parseable `opencode models --verbose` metadata is available, the CLI validates them and the TUI offers its keys; otherwise persistence is explicitly marked unverified.
- `tela`, a directly selectable product design and frontend craft agent, plus the `gb-frontend-design` skill. The managed global profile supplies Tela's Sol/high quality-first default while generated workflow templates remain provider-neutral; customize it per repository with `gb model set tela <provider/model>`.
- `icculus`, a directly selectable planning-only agent that turns substantial work into Backlog.md tasks.
- `forbin`, a directly selectable single-task execution orchestrator for existing Backlog.md tasks. Interactive forbin stays single-task; general multi-task execution is intentionally unavailable pending a separately proven replacement. The one exception is charter loop mode (see below), accepted under decision-2.
- Charter loop mode, the accepted decision-2 capability that runs a closed, user-approved set of existing Backlog tasks end to end. It ships as the global `gb-loop` skill plus the thin `plugin/gb-loop.ts` observer over the deterministic `gb loop` state CLI (`.gb/loop/state.json`). The `loop` keyword loads the skill only after the user approves a charter — an ordered task set with per-task iteration and review-cycle budgets and a `workflow/*` branch that per-task commits land on and that is never pushed. A charter finishes early but never adds, invents, or splits goals, and the `gb-reviewer` gate is mandatory once per task. `loop <TASK-ID>` uses normal permission prompts; `loop auto <TASK-ID>` explicitly enables charter-scoped auto approval for ask-gated operations in the bound driver and child-session tree. Explicit denies remain enforced in both modes. Decision-2 was accepted after its TASK-102 kill-and-resume viability eval passed. A deliberately parked loop is recovered with `gb loop resume`, which preserves counters, checkpoints, and reconciliation history and is user-only because only the user may resolve its recorded decision. One root session drives a charter; unrelated sessions remain outside both continuation and auto-approval scope, and a resume clears the binding. Checkpoint notes and park reasons travel by `--note-file`/`--reason-file` so evidence text never reaches a command line, a `gb loop` failure in the plugin surfaces as an explicit halt notice instead of looking like a clean finish, and continuations without an intervening recorded transition are capped so an idle session cannot be re-injected forever.
- `/gb-setup`, the approval-gated environment and repository-enrollment workflow backed only by read-only `gb start` inspection and the existing mutating `gb init` command.
- `gb-scout`, `gb-librarian`, `gb-oracle`, `gb-builder`, and `gb-tester` worker agents for exploration, external documentation research, plan critique, implementation, and tests.
- `gb-ui-check`, the opt-in direct UI-check and debugging skill for agent-browser.
- `gb-parallel-waves`, a lazy skill holding the parallel implementation wave rules forbin loads only when a plan defines a parallel-safe execution wave.

### Direct UI Checks

`gb-ui-check` is a task-scoped, opt-in lifecycle: only an explicit current-user request or assigned task requirement may run it. Configuration discovery performs no `agent-browser` preflight. After approved configuration and task-specific inputs are present, the execution/resume lifecycle first performs non-mutating compatibility diagnostics. Supported tools satisfy `>=0.1.0 <1.0.0` and expose `--session`, `--namespace`, `snapshot`, `console`, `network`, `screenshot`, `trace`, and `close`; missing, unreadable, or incompatible tooling is `blocked` without installation, upgrade, repair, app launch, or browser launch.

After approved task inputs are present, the lifecycle derives and reserves an isolated run scope from the task, canonical worktree, and run ID; keeps browser state, app ownership, evidence, and cleanup inside that scope; and never stops a reused or otherwise unowned app. It records a validated structured result with outcome-linked browser, diagnostic, approval, and cleanup evidence. Only `passed` with verified cleanup is finalizable as `done`; `partial`, `failed`, `blocked`, `unsafe`, and `application-safety-stop` remain distinct non-done outcomes. Use the exact-title `Direct UI Check Configuration` Backlog guide only after opt-in for stable defaults—it never authorizes a check.
- `/curate-tests`, a user-visible approval-gated mode of the existing `gb-tester` for whole-suite curation without implicit task creation, commits, or pushes.
- Scribe plus `/map-repo` for Backlog-native repository documentation and explicit evidence-bound reconciliation of portable, repo-native `AGENTS.md` guidance.

## Safety

- `gb init` is intended to be idempotent and conservative. `--force` is an explicit destructive opt-in for matching Ghostbox-managed local artifacts as well as a Git-root bypass.
- Globally installed Markdown agent, command, and skill files include `ghostbox.managed` frontmatter. Repository migration removes only matching Ghostbox-managed copies; unmanaged and foreign-managed files remain project overrides. Legacy HTML managed markers remain accepted for migration.
- Current managed workflow copies must be byte-identical in normal migration; changed managed files fail before any current file in that target is retired. With `--force`, selected targets retire matching Ghostbox-managed files regardless of content while preserving unmanaged and foreign-managed files.
- `gb init` does not create `AGENTS.md` solely for Ghostbox operational guidance. It removes only exact retired Ghostbox operational blocks from existing files and preserves unrelated human, foreign-managed, and Backlog-provided content.
- `.opencode/opencode.json` is patched as structured JSON; unrelated config is preserved, and conflicting Ghostbox MCP or task-routing entries are refused instead of overwritten.
- The `forbin` init target preserves existing `.gitignore` content while removing only the retired `.gb/forbin/` rule and ensuring the `.gb/loop/` rule that keeps charter-loop state (`.gb/loop/state.json`) untracked; the rule is added once and never duplicated. The same target reclaims the empty `gb-forbin-loop` and `gb-forbin-remediation` skill directories left by the decision-1 teardown, but only when nothing else remains inside them.
- `gb model` changes only persistent repository overrides in `.opencode/opencode.json`; restart OpenCode before relying on changed configuration for new work. Configured provenance is never runtime/session attestation. Optional explicit session observation is read-only, sends no credentials, follows no redirects, and neither mutates nor supplies a Ghostbox session override.
- Ghostbox does not install a managed `/init` command. The Scribe target removes only retired managed Ghostbox `/init` artifacts and preserves unmanaged `/init` files so opencode's vanilla AGENTS.md setup remains available.
- Ghostbox does not prepopulate or manage a generic project style-guide file. Scribe creates the user-owned `Project UI Style Guide` Backlog document only when durable design guidance is needed.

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
pnpm dev -- init [targets...] [--force] [--backlog-auto-commit]
pnpm dev -- start [--json|--verbose]
pnpm dev -- model
pnpm dev -- model list
pnpm dev -- model list --server-url http://127.0.0.1:4096 --session <session-id>
pnpm dev -- model unset <agent>
```

The operational `gb` executable is a promoted stable snapshot paired with the installed global profile. Ordinary `pnpm build` runs and the post-commit hook update only `dist/`, so in-progress template changes do not make `gb start` block this repository or other Ghostbox projects. A source-level `pnpm dev -- start` compares the in-progress templates with the promoted profile and may intentionally report it as stale.

Explicitly promote a verified development build and its matching global profile with:

```sh
pnpm local:install
```

Promotion preflights the existing executable link, builds and stages a snapshot under the ignored `.local-bin/` directory, installs the profile with that exact staged CLI, and then atomically redirects `~/.local/bin/gb` (or `$GHOSTBOX_BIN_DIR/gb`) to the snapshot. The former direct `dist/main.js` link is accepted for one-time migration; unrelated links and regular files are refused unless the existing explicit force-link override is used. `pnpm local:link` is retained as a safe alias for the same paired promotion. Restart OpenCode after promotion. Do not run a source-level global-profile install independently when other projects depend on the promoted pair.

## Workflow Roles

- `icculus` plans substantial work and creates Backlog.md tasks without implementing code.
- Tela leads product design and frontend craft, follows the approved Project UI Style Guide, asks users to choose among comparable style tiles when top-level direction is unresolved, and uses browser tooling only through opt-in `gb-ui-check`.
- `/interrogate` asks icculus to work through a plan or Backlog task one decision at a time before implementation.
- `forbin` executes existing Backlog.md tasks and keeps task progress updated through the Backlog CLI.
- Scribe curates compact, high-density, non-derivable repo knowledge in Backlog.md docs and decisions without implementing code. It consolidates or prunes before adding material and omits facts easily recovered from code, configuration, tests, or generated output.
- `/map-repo` is Scribe's single repository context refresh: it reconciles durable non-derivable Backlog docs and may create or reconcile the complete `AGENTS.md` only when verified evidence warrants it. It preserves verified human guidance and exact foreign-managed sections, changes existing content only for evidenced stale, duplicate, contradictory, or misplaced guidance, and fails safely on unresolved ownership. `dry run` and `dry-run` report proposals without writing.
- `gb-scout`, `gb-librarian`, `gb-oracle`, `gb-builder`, and `gb-tester` are focused worker agents for exploration, documentation research, plan review, implementation, and tests.
- `gb-ui-check` is the canonical opt-in agent-browser contract for verification, evidence collection, and debugging. Forbin runs it only when the current user request or assigned task explicitly requires browser/UI validation; visible web changes, apparent verification value, and persisted configuration never imply opt-in. It discovers stable approved defaults from the exact-title `Direct UI Check Configuration` Backlog document only after that explicit request. Missing or incomplete configuration is proposed from safe evidence, interviewed visibly one decision at a time, and written only after explicit approval. A requested check still requires a passed expected outcome, outcome-linked evidence, and verified owned-resource cleanup.
- `/curate-tests` runs the existing `gb-tester` in a separate user-visible curation mode. It records a trustworthy baseline, inventories distinct regression defenses, and requires approval of an exact bounded change batch before editing tests or directly necessary fixtures; uncertain or destructive findings cannot ride on blanket approval.
- `gb-parallel-waves` is a lazy skill with forbin's parallel execution wave rules; it loads only when a parallel-safe wave is planned or proven from task structure.

## Repo Documentation

- `/map-repo` reconciles durable workflows, conventions, glossary, risks, and verification guidance in `.backlog/docs` through the Backlog CLI and may create or reconcile the complete `AGENTS.md` when verified evidence warrants it; it generates a re-derivable architecture/repo map only when explicitly requested.
- `AGENTS.md` stays operational; durable project knowledge belongs in Backlog docs and decisions.
- The canonical `Project UI Style Guide` is a user-owned Backlog guide discovered by exact title and created lazily by Scribe. Tela hands off approved design decisions and implementation references; project-wide revisions require explicit user approval, while provisional guidance and local exceptions remain clearly scoped.
- If Backlog writes are unavailable, Scribe reports that durable persistence is unavailable and returns the structured design handoff instead of creating an unmanaged substitute file.
- Generated repository docs should describe the target repository in its own terms. They should not mention Ghostbox commands such as `gb init` or `/map-repo` unless those commands are actual product concepts in that repository, as they are in this repo.
