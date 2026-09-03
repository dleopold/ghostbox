# Ghostbox

Personal TypeScript CLI for bootstrapping a standard agent-assisted coding workflow into repositories.

The shipped binary is `gb`. Install Ghostbox's reusable agents, commands, skills, permissions, and universal defaults once with `gb global-profile install`. Then use the approval-gated `/gb-setup` workflow to inspect and enroll a repository through `gb init`, which remains the only setup mutator. The `gb model` command manages repo-local OpenCode model overrides, and `gb reference` configures related repositories for cross-repository work.

## Requirements

- Node.js 20 or newer
- pnpm 9.15.9
- `backlog` on `PATH` when initializing the `backlog` target
- `agent-browser` on `PATH` only when a UI task passes the browser-use gate

Only selected required targets are preflighted. Migration targets such as `tools`, `frontend`, `icculus`, `forbin`, and `scribe` do not require external commands. CodeGraph is optional: if `codegraph` is on `PATH`, `gb init codegraph` initializes or syncs the repository index; otherwise Ghostbox reports that CodeGraph can be installed separately and continues. If `backlog` is missing for a selected target, `gb init` reports an actionable install-or-skip hint. Repositories with an existing `.backlog/` directory can still be read directly for context, but `.backlog` markdown must not be edited by hand.

## Usage

Check the current repository without changing files, configuration, indexes, or Backlog state:

```sh
gb start
gb start --agent
gb start --json
gb start --verbose
```

`gb start` checks the running CLI, Git-root state, managed global-profile compatibility (including Context7), and repository enrollment. Normal enrollment requires initialized Backlog state and no exact retired project-local Context7 entry awaiting migration. CodeGraph is optional and omitted from normal output unless an existing `.codegraph/` index creates an initialized expectation. The default output is one line when ready and at most three short action lines otherwise; `--agent` is silent when ready and prints the same bounded actions otherwise, `--json` emits the stable version-1 automation result, and `--verbose` prints bounded diagnostics. The probe exits zero only when ready and never installs, initializes, repairs, indexes, or writes state.

The globally installed primary icculus, Forbin, and Harpua agents run `gb start --agent` once at the start of a primary interaction, adding no readiness payload to the session when the repository is ready. Scribe, worker subagents, commands, and skills do not repeat it unless an explicit workflow requires fresh state.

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
- `tools`: removes only the exact retired Ghostbox project-local Context7 and browser MCP entries, removes only the complete recognizable project-local Build/Plan task policy now owned globally, and retires managed local runtime/model-router artifacts. Customized Context7 entries remain intentional project overrides. UI inspection uses the on-demand agent-browser CLI rather than a persistent MCP server.
- `frontend`: retires only legacy Ghostbox-managed repository copies of Tela and `gb-frontend-design`; unmanaged project overrides are preserved. The global profile supplies the shared `gb-ui` skill and `/interrogate-ui` command.
- `icculus`: retires only Ghostbox-managed repository copies of icculus and `/interrogate`.
- `forbin`: retires Ghostbox-managed repository copies of Forbin workflow artifacts, including obsolete multi-task execution artifacts, and removes the retired `.gb/forbin/` ignore rule while preserving unrelated ignore content, any existing `.gb/loop/` state and ignore rule, and unmanaged project overrides.
- `scribe`: retires only Ghostbox-managed repository copies of Scribe, `/map-repo`, and legacy Scribe artifacts while preserving unmanaged `/init` and other project overrides.

The current directory must be the Git repository root unless `--force` is passed. Force also authorizes selected migration targets to retire matching Ghostbox-managed local files even when their contents changed. It never authorizes removal of unmanaged or foreign-managed files, and structured `.opencode/opencode.json` migration keeps its normal signature and conflict checks.

## Global Ghostbox Profile

Install Ghostbox's reusable OpenCode workflow profile once at the user level:

```sh
gb global-profile install
gb global-profile diagnose --project-dir /path/to/repository
```

The profile defaults to `$XDG_CONFIG_HOME/opencode` when `XDG_CONFIG_HOME` is an absolute non-empty path, otherwise `~/.config/opencode`. `--config-dir <path>` selects another supported configuration root. Installation adds the complete managed Ghostbox agents, commands (including `/harpua` and `/gb-setup`), skills, and the global Context7 remote MCP entry without selecting a default agent. It supplies the approved model and variant defaults only for those complete managed agents and appends deny rules for `gb-*` and `scribe` tasks to OpenCode's standard Build and Plan agents, so Ghostbox remains dormant in ordinary repositories until a Ghostbox agent or workflow is explicitly invoked. Upgrades remove unchanged manifest-recorded artifacts retired by the current profile.

Link Context7 to an account from a local or remote machine with `npx ctx7 setup --opencode`, choose MCP, and select the global user configuration when prompted. Context7 completes browser authentication and writes an API-key authorization header to the global OpenCode configuration. Ghostbox preserves that authenticated entry as user-owned configuration and never copies it into a repository or its ownership manifest. Because API-key authentication is separate from OpenCode's OAuth token store, `opencode mcp auth list` may still report Context7 as not authenticated; use `opencode mcp list` to verify the configured server connection.

An upgrade from the retired charter-loop profile checks the current repository for `.gb/loop/state.json` before removing the old managed loop plugin and skill. A non-complete or unreadable charter blocks automatic cutover: finish it under the old promoted runtime and retry, explicitly acknowledge abandonment with `--retire-loop-state abandon`, or approve reconstruction under Harpua with `--retire-loop-state reconstruct`. For safe paired promotion, use `GHOSTBOX_RETIRE_LOOP_STATE=abandon pnpm local:install` or `GHOSTBOX_RETIRE_LOOP_STATE=reconstruct pnpm local:install`; both acknowledgements preserve and report the existing state file. Ghostbox never translates, moves, or deletes it automatically.

Ownership is recorded in `.ghostbox/global-profile.json` under the selected global configuration root. The versioned manifest lists every managed artifact and its content hash, plus only the MCP, permission, model, variant, and container fields Ghostbox added. An identical pre-existing global Context7 entry and pre-existing agent model choices remain unmanaged user configuration. Reinstalling an unchanged profile is idempotent; an upgrade may add newly managed configuration, artifacts, and model defaults, but refuses changed or missing recorded files, changed owned policy, conflicting Context7 configuration, unmanaged same-name or singular/plural aliases, ambiguous permission ordering, invalid ownership metadata, and symbolic-link traversal. Unrelated global configuration and unmanaged files remain user-owned.

OpenCode deep-merges global configuration before repository configuration, with later project sources winning. Explicit model, variant, and customized Context7 values in repository `.opencode/opencode.json` therefore override the inherited Ghostbox defaults; removing only those local values reveals the inherited values again. Same-name unmanaged repository workflow artifacts remain intentional project overrides, although directory loading order is source-derived rather than an upstream compatibility promise. Use `gb global-profile diagnose` to report overlapping configuration values and artifacts before migration. After installing the global profile, run `gb init` with the relevant targets in each repository: the `tools` target removes the exact retired project Context7 entry, and byte-identical Ghostbox-managed local workflow copies are retired normally. Pass `--force` to retire matching managed copies despite content drift. Unmanaged and foreign-managed files are preserved in either mode. The global profile excludes repository-specific Backlog data, CodeGraph state, `AGENTS.md` guidance, the Project UI Guide, machine-local agent-browser configuration, project model choices, and other project state.

Remove the profile with:

```sh
gb global-profile remove
```

Removal deletes only unchanged manifest-recorded artifacts and Ghostbox-owned configuration fields. It refuses changed artifacts or policy, incomplete ownership evidence, and comment-bearing configuration when comment-safe field removal cannot be guaranteed. Resolve the reported conflict rather than deleting the manifest by hand.

Restart OpenCode after every install, upgrade, or removal.

## Related Repository References

Give agents access to a related local Git repository without repeated external-directory read prompts:

```sh
gb reference add api ../api \
  --description "Associated backend API repository"
gb reference list
```

The command must run from the current repository's Git root, and the target must be a different Git repository. It writes the named OpenCode reference and its permission rules to `.opencode/opencode.json`. The reference path is stored relative to that configuration file, while the machine-local permission glob uses a `~/.../**` path when possible or an absolute path otherwise.

Reads in the configured repository are allowed for the built-in and Ghostbox agents. File edits in that repository remain approval-gated for Build, General, Forbin, Scribe, `gb-builder`, and `gb-tester`; Bash remains governed by each role's existing policy because OpenCode Bash is not a filesystem sandbox. Icculus can create or edit a Backlog task in the related repository only after its normal planning approval, by running the direct Backlog command with that repository as the Bash `workdir`.

Remove a reference and the exact generated path rules with:

```sh
gb reference remove api
```

Adding, repairing, or removing a reference changes persistent OpenCode configuration. Restart OpenCode afterward. Ghostbox records generated-rule ownership in `.opencode/.ghostbox-reference-state.json` so removal preserves pre-existing matching rules, shared access for remaining aliases, and user-added agent settings. The command preserves unrelated configuration and refuses aliases or later `.opencode/opencode.jsonc` or same-name agent frontmatter permission policies that would be shadowed.

## Backlog Initialization

For a new Backlog project, Ghostbox runs:

```sh
backlog init <project-name> --defaults --integration-mode cli --agent-instructions none --backlog-dir .backlog --config-location folder
```

When `.backlog/` already exists, Ghostbox treats the repository as an existing Backlog project and omits the fixed directory/config flags:

```sh
backlog init <project-name> --defaults --integration-mode cli --agent-instructions none
```

For a fresh Backlog project, Ghostbox enables automatic Backlog commits by running `backlog config set autoCommit true` after successful initialization. Pass `--no-backlog-auto-commit` to initialize a fresh project with automatic commits disabled; Ghostbox then runs `backlog config set autoCommit false` instead.

When `.backlog/` already exists, ordinary and repeated initialization preserves its current `autoCommit` value and performs no auto-commit configuration write. The retired `--backlog-auto-commit` spelling remains accepted as a hidden compatibility alias for the fresh-project default, but only `--no-backlog-auto-commit` is shown as a user control. Initialization does not seed or refresh repository model policy; use `gb model` for explicit project overrides. Ghostbox does not add operational Backlog, Forbin, or Scribe guidance to `AGENTS.md`; selected legacy targets remove only their exact retired Ghostbox-managed blocks and unwrap the former project block while preserving its repo-native content.

## Installed Workflow

The global profile supplies the reusable Ghostbox workflow. `gb init` initializes only selected repository state:

- Optional CodeGraph repository indexing support when the `codegraph` CLI is installed; CodeGraph's own opencode installation supplies any CodeGraph-specific agent guidance.
- Backlog.md repository state used by the globally installed workflow. Routine context searches separate durable docs and decisions from active tasks and exclude Done tasks; completed tasks remain cold history available only by exact reference or explicit historical/recovery work. When the Backlog CLI is unavailable, fallback reads use `.backlog/docs/` and `.backlog/decisions/` plus only exact in-scope active task files.
- the migration of exact retired project-local Context7 configuration; the global profile owns Context7 and the reusable `gb-ui` workflow.
- `gb model`, a full-screen model table TUI with scriptable `list`, `set`, `unset`, `set-variant`, `clear-variant`, `set-default`, and `set-small` subcommands for persistent `.opencode/opencode.json` overrides. The table merges supported global, repository-root, `.opencode` JSON/JSONC, and project agent-frontmatter sources in their supported order and shows configured model, variant, provenance, and repository override. Optional paired `--server-url <url> --session <id>` arguments on the TUI and `list` perform bounded credential-free read-only requests to that explicit healthy OpenCode server and report its observed session model separately; no server or session is discovered automatically. A session variant is reported only when the response contains it; unavailable, malformed, redirected, or failed evidence remains visibly unavailable and never falls back to configured provenance. Native OpenCode session selection remains non-persistent and can differ from configured defaults without changing global or repository configuration. Because the CLI writes only the visible JSON override file, mutations fail clearly when later `.opencode/opencode.jsonc` or same-name agent frontmatter would shadow the targeted field. `unset` (or `u` in the TUI) clears an agent's repository model, variant, and reasoning overrides so inherited configured policy is visible again. Agent variants are opaque, exact provider/model-specific values: when parseable `opencode models --verbose` metadata is available, the CLI validates them and the TUI offers its keys; otherwise persistence is explicitly marked unverified.
- `gb-ui`, a framework-neutral skill for project UI conventions, design craft, testing, and demand-driven browser inspection, plus `/interrogate-ui` for one-decision-at-a-time UI planning through icculus.
- `icculus`, a directly selectable planning-only agent that turns substantial work into Backlog.md tasks.
- `harpua`, the directly selectable autonomous orchestrator for an explicit ordered list of existing Backlog.md tasks, plus `/harpua <TASK-IDs-in-order>` as its lightweight entry point. Harpua preflights the complete list before mutation, seeds OpenCode's session-local checklist in that exact order, and keeps task execution serial while parallelizing proven-independent builder slices inside the active task. Backlog owns durable task scope, recovery-focused checkpoints, the lightweight ordered workflow receipt, review state, and final summaries; Git owns repository state and commits. A plain current-user `continue` reconciles the current session before dispatch, while replacement-session recovery rebuilds the exact remaining order only from a unique receipt and reconciled Git evidence. Harpua delegates substantive edits, verifies integrated checks, and requires fresh `gb-reviewer` review across authority, type/source-of-truth, and simplification concerns. One reviewer is the default; independent vector-specific reviewers may run in parallel only for large or high-risk changes. Harpua synthesizes findings, routes accepted fixes to the responsible worker, re-reviews changed implementation, and sends any required implementation commit through `gb-committer` without pushing. Ambiguity stops before mutation, Backlog automatic commits remain separate workflow records, and no retired loop runtime participates.
- `forbin`, the directly selectable interactive executor for one existing Backlog.md task. It delegates substantive code changes, may handle small approved adjacent fixes and rare trivial direct work outside a task, and routes multi-task or loop-style requests to Harpua.
- For task execution, the default is no durable write. Forbin and Harpua may invoke Scribe at most once after implementation, verification, and review or remediation are complete, and only when the user requests it, an acceptance criterion names the exact durable surface, or a current accepted decision requires synchronization. Successful tasks then move to Backlog completed storage; archive remains for obsolete unfinished work.
- `/gb-setup`, the approval-gated environment and repository-enrollment workflow backed only by read-only `gb start` inspection and the existing mutating `gb init` command.
- `gb-scout`, `gb-librarian`, `gb-oracle`, `gb-builder`, `gb-tester`, `gb-reviewer`, and `gb-committer` worker agents for exploration, external documentation research, plan critique, implementation, tests, independent review, and no-push implementation commits.
- Agent-browser remains an optional external CLI loaded only after a task passes the `gb-ui` browser gate; Ghostbox does not install a browser MCP server or custom browser runtime.
- `gb reference`, which grants configured agents read access to named related repositories and keeps file edits there approval-gated.

### UI Workflow

Every UI task may load `gb-ui` and consult the exact-title, user-owned `Project UI Guide`. The guide records approved component and package standards, visual direction, interaction and state patterns, responsive and accessibility requirements, local launch configuration, test tools, opt-in visual baselines, code references, exceptions, and linked accepted decisions. Code remains authoritative for APIs and executable behavior. Scribe creates or updates the guide only after approval; legacy exact-title `Project UI Style Guide` and `Direct UI Check Configuration` documents are migration inputs, never silently rewritten.

Browser capability is available but demand-driven. UI relevance alone never justifies app launch or interaction. Forbin may request one bounded check only for an explicit requirement, defect reproduction, or a concrete interaction, responsive, focus, accessibility, or runtime-state uncertainty that code and automated tests cannot resolve. Harpua never operates the browser directly and delegates a bounded check only for the active task under the same gate. Builders and testers do not expand their assignment into browser work. Routine copy, icon, token, package-standard, and small established-style changes normally use code and automated checks only.

When the gate passes, the agent loads agent-browser's version-matched core instructions, uses a worktree-scoped session without a personal or persistent profile, exercises only the approved local path, stores disposable evidence under `.artifacts/ui/`, and closes only its owned session and app process. Installation, repair, `--no-sandbox`, credentials, production or external services, real or shared data, uploads, downloads, payments, and external messages require explicit approval. Machine-specific browser executable selection belongs in `~/.agent-browser/config.json`, not the Project UI Guide. On Ubuntu hosts where downloaded Chrome is blocked by AppArmor, prefer sandboxed system Chrome through `"executablePath": "/opt/google/chrome/chrome"`; never disable AppArmor or configure a global `--no-sandbox` fallback.
- `/curate-tests`, a user-visible approval-gated mode of the existing `gb-tester` for whole-suite curation without implicit task creation, commits, or pushes.
- Scribe plus `/map-repo` for Backlog-native repository documentation and explicit evidence-bound reconciliation of portable, repo-native `AGENTS.md` guidance.

## Safety

- `gb init` is intended to be idempotent and conservative. `--force` is an explicit destructive opt-in for matching Ghostbox-managed local artifacts as well as a Git-root bypass.
- Globally installed Markdown agent, command, and skill files include `ghostbox.managed` frontmatter. Repository migration removes only matching Ghostbox-managed copies; unmanaged and foreign-managed files remain project overrides. Legacy HTML managed markers remain accepted for migration.
- Current managed workflow copies must be byte-identical in normal migration; changed managed files fail before any current file in that target is retired. With `--force`, selected targets retire matching Ghostbox-managed files regardless of content while preserving unmanaged and foreign-managed files.
- `gb init` does not create `AGENTS.md` solely for Ghostbox operational guidance. It removes only exact retired Ghostbox operational blocks from existing files and preserves unrelated human, foreign-managed, and Backlog-provided content.
- `.opencode/opencode.json` is patched as structured JSON; unrelated config is preserved, and conflicting Ghostbox MCP or task-routing entries are refused instead of overwritten.
- The `forbin` init target preserves existing `.gitignore` content while removing only the retired `.gb/forbin/` rule. It neither adds nor removes `.gb/loop/`; existing loop state and its ignore rule remain untouched. The same target reclaims the empty `gb-forbin-loop` and `gb-forbin-remediation` skill directories left by the decision-1 teardown, but only when nothing else remains inside them.
- `gb model` changes only persistent repository overrides in `.opencode/opencode.json`; restart OpenCode before relying on changed configuration for new work. Configured provenance is never runtime/session attestation. Optional explicit session observation is read-only, sends no credentials, follows no redirects, and neither mutates nor supplies a Ghostbox session override.
- Ghostbox does not install a managed `/init` command. The Scribe target removes only retired managed Ghostbox `/init` artifacts and preserves unmanaged `/init` files so opencode's vanilla AGENTS.md setup remains available.
- Ghostbox does not prepopulate or manage a generic project UI file. Scribe creates the user-owned `Project UI Guide` Backlog document only after reusable UI guidance is approved.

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
pnpm dev init --help
pnpm dev init [targets...] [--force] [--no-backlog-auto-commit]
pnpm dev start [--json|--verbose]
pnpm dev model
pnpm dev model list
pnpm dev model list --server-url http://127.0.0.1:4096 --session <session-id>
pnpm dev model unset <agent>
pnpm dev reference add api ../api --description "Associated backend API repository"
pnpm dev reference list
```

The operational `gb` executable is a promoted stable snapshot paired with the installed global profile. Ordinary `pnpm build` runs and the post-commit hook update only `dist/`, so in-progress template changes do not make `gb start` block this repository or other Ghostbox projects. A source-level `pnpm dev start` compares the in-progress templates with the promoted profile and may intentionally report it as stale.

Explicitly promote a verified development build and its matching global profile with:

```sh
pnpm local:install
```

Promotion preflights the existing executable link, builds and stages a snapshot under the ignored `.local-bin/` directory, installs the profile with that exact staged CLI, and then atomically redirects `~/.local/bin/gb` (or `$GHOSTBOX_BIN_DIR/gb`) to the snapshot. The former direct `dist/main.js` link is accepted for one-time migration; unrelated links and regular files are refused unless the existing explicit force-link override is used. `pnpm local:link` is retained as a safe alias for the same paired promotion. Restart OpenCode after promotion. Do not run a source-level global-profile install independently when other projects depend on the promoted pair.

## Workflow Roles

- `icculus` plans substantial work and creates Backlog.md tasks without implementing code; with an explicit configured repository reference, it may create or edit a task there after approval by using that repository as the Bash `workdir`.
- `gb-ui` gives every UI-capable agent the same project conventions, design craft, testing distinctions, and browser gate without requiring a separate design agent.
- `/interrogate` asks icculus to work through a plan or Backlog task one decision at a time; `/interrogate-ui` applies the same method to UI standards and design direction, then routes approved durable guidance to Scribe.
- `forbin` executes one existing Backlog.md task, delegates bounded implementation when useful, keeps active task progress current, and moves successfully finalized tasks to completed storage. Optional review defaults to one `gb-reviewer`; Forbin verifies and synthesizes findings, routes accepted fixes through existing ownership, and obtains fresh review after review-driven implementation changes. Small approved adjacent fixes remain separate from task evidence.
- Scribe defaults to no write and evaluates Project Frame, Domain Model, Architecture, and Decisions as core documentation lenses, with operational, verification, risk, glossary, and UI guidance added only when warranted. It preserves conceptual boundaries, relationships, constraints, and rationale rather than generated inventories, and excludes task narration, checkpoints, review logs, command output, test counts, and final summaries.
- `/map-repo` is Scribe's single repository context refresh: it reconciles durable non-derivable Backlog docs and may create or reconcile the complete `AGENTS.md` only when verified evidence warrants it. It preserves verified human guidance and exact foreign-managed sections, changes existing content only for evidenced stale, duplicate, contradictory, or misplaced guidance, and fails safely on unresolved ownership. `dry run` and `dry-run` report proposals without writing.
- `gb-scout`, `gb-librarian`, `gb-oracle`, `gb-builder`, and `gb-tester` are focused worker agents for exploration, documentation research, plan review, implementation, and tests.
- `gb-ui` keeps automated regression tests, direct browser observations, and opt-in screenshot baselines distinct. Browser evidence is requested only for a named browser-only risk and never merely for general thoroughness.
- `/curate-tests` runs the existing `gb-tester` in a separate user-visible curation mode. It records a trustworthy baseline, inventories distinct regression defenses, and requires approval of an exact bounded change batch before editing tests or directly necessary fixtures; uncertain or destructive findings cannot ride on blanket approval.

## Repo Documentation

- `/map-repo` evaluates each documentation lens, reconciles durable Backlog context, and may create or reconcile the complete `AGENTS.md` when verified evidence warrants it. For existing documentation, its dry run reports a source-to-destination migration matrix with preserve, update, consolidate, split, convert-to-decision, or omit actions; repository-native sources remain untouched and are retired separately only after migrated outputs are verified. Conceptual Architecture is first-class, while generated repository inventories remain explicit-request-only.
- `AGENTS.md` stays operational; durable project knowledge belongs in Backlog docs and decisions.
- The canonical `Project UI Guide` is a user-owned Backlog guide discovered by exact title and created lazily by Scribe after approval. It combines reusable implementation standards, visual direction, development configuration, and verification policy; task-local choices and incidental deviations stay in code and task history.
- If Backlog writes are unavailable, Scribe reports that durable persistence is unavailable and returns the structured design handoff instead of creating an unmanaged substitute file.
- Generated repository docs should describe the target repository in its own terms. They should not mention Ghostbox commands such as `gb init` or `/map-repo` unless those commands are actual product concepts in that repository, as they are in this repo.
