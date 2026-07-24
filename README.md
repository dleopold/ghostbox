# Ghostbox

Personal TypeScript CLI for bootstrapping a standard agent-assisted coding workflow into repositories.

The shipped binary is `gb`. Its main command, `gb init`, installs Backlog.md, the Context7 opencode MCP tool, the active-session model-router plugin, Ghostbox's planning, execution, frontend design, and repository-documentation agents, and optional CodeGraph indexing when CodeGraph is available. The `gb model` command manages repo-local opencode model defaults.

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
- `tools`: patches `.opencode/opencode.json` with the Context7 MCP entry plus standard task-routing permissions, safely removes only the exact legacy Ghostbox browser-MCP entry, and installs the managed `gb-model-router` opencode plugin. Direct UI checks use the opt-in agent-browser CLI skill rather than an MCP server.
- `frontend`: installs Tela, Ghostbox's product design and frontend craft agent, plus the reusable `gb-frontend-design` skill. Browser checks remain opt-in through `gb-ui-check`.
- `icculus`: installs the planning agent plus the `/interrogate` command for deeper planning interviews.
- `forbin`: installs the task-execution orchestrator, worker agents, special command-mediated workflows (`/forbin-loop`, `/curate-tests`, `/commit`, and `/commit-push`), and lazy skills for opt-in UI checks, parallel execution waves, and review remediation. The commit commands are isolated, self-contained terminal turns: their parent relays the git report and does not resume task work without a new explicit user request.
- `scribe`: installs Scribe plus `/map-repo`, the single repo-context refresh command; Scribe owns the lazily created canonical Project UI Style Guide lifecycle, and the target preserves `/init` for opencode's vanilla AGENTS.md setup.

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
- the Context7 opencode MCP tool; direct UI checks use the opt-in agent-browser CLI skill rather than an agent-browser MCP server.
- `gb model`, a full-screen model table TUI with scriptable `list`, `set`, `unset`, `set-variant`, `clear-variant`, `set-default`, and `set-small` subcommands for persistent `.opencode/opencode.json` defaults. The table shows effective model, variant, source, and repository override; `unset` (or `u` in the TUI) clears an agent's repository model and reasoning overrides. Agent variants are opaque, exact provider/model-specific values: when parseable `opencode models --verbose` metadata is available, the CLI validates them and the TUI offers its keys; otherwise persistence is explicitly marked unverified. The TUI loads picker choices from `opencode models` when available, merges them with repo-local values, and uses provider-first, filterable, scrolling pickers with Tab for custom entry.
- `gb-model-router`, an opencode plugin with temporary active-session model override tools; these overrides do not edit repo config and disappear when opencode exits.
- `tela`, a directly selectable product design and frontend craft agent, plus the `gb-frontend-design` skill. Repository model policy seeds Tela with Sol/high as the quality-first default while generated workflow templates remain provider-neutral; customize it with `gb model set tela <provider/model>`.
- `icculus`, a directly selectable planning-only agent that turns substantial work into Backlog.md tasks.
- `forbin`, a directly selectable execution orchestrator for existing Backlog.md tasks.
- `gb-scout`, `gb-librarian`, `gb-oracle`, `gb-builder`, and `gb-tester` worker agents for exploration, external documentation research, plan critique, implementation, and tests.
- `gb-ui-check`, the opt-in direct UI-check and debugging skill for agent-browser.
- `gb-parallel-waves`, a lazy skill holding the parallel implementation wave rules forbin loads only when a plan defines a parallel-safe execution wave.

### Direct UI Checks

`gb-ui-check` is a task-scoped, opt-in lifecycle: only an explicit current-user request or assigned task requirement may run it. Configuration discovery performs no `agent-browser` preflight. After approved configuration and task-specific inputs are present, the execution/resume lifecycle first performs non-mutating compatibility diagnostics. Supported tools satisfy `>=0.1.0 <1.0.0` and expose `--session`, `--namespace`, `snapshot`, `console`, `network`, `screenshot`, `trace`, and `close`; missing, unreadable, or incompatible tooling is `blocked` without installation, upgrade, repair, app launch, or browser launch.

After approved task inputs are present, the lifecycle derives and reserves an isolated run scope from the task, canonical worktree, and run ID; keeps browser state, app ownership, evidence, and cleanup inside that scope; and never stops a reused or otherwise unowned app. It records a validated structured result with outcome-linked browser, diagnostic, approval, and cleanup evidence. Only `passed` with verified cleanup is finalizable as `done`; `partial`, `failed`, `blocked`, `unsafe`, and `application-safety-stop` remain distinct non-done outcomes. Use the exact-title `Direct UI Check Configuration` Backlog guide only after opt-in for stable defaults—it never authorizes a check.
- `/curate-tests`, a user-visible approval-gated mode of the existing `gb-tester` for whole-suite curation without implicit task creation, commits, or pushes.
- Scribe plus `/map-repo` for Backlog-native repository documentation and compact managed `AGENTS.md` project-guidance refreshes.

## Safety

- `gb init` is intended to be idempotent and conservative.
- Generated Markdown agent, command, and skill files include `ghostbox.managed` frontmatter; Ghostbox refuses to overwrite unmanaged user files. Legacy HTML managed markers remain accepted for upgrades, and the TypeScript model-router plugin still uses a comment marker.
- Frontend upgrades replace only a Ghostbox-managed `designer.md`, preserve unmanaged agent files, and migrate policy-only `agent.designer` model choices to `agent.tela` without overwriting existing Tela choices or unrelated configuration.
- `AGENTS.md` is patched with managed blocks while preserving surrounding user content.
- `.opencode/opencode.json` is patched as structured JSON; unrelated config is preserved, and conflicting Ghostbox MCP or task-routing entries are refused instead of overwritten.
- `gb model` changes persistent repo defaults in `.opencode/opencode.json`; restart opencode for running sessions to pick up those defaults, or use the temporary active-session plugin override tools.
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
pnpm dev -- init [targets...] [--force] [--backlog-auto-commit] [--update-model-policy]
pnpm dev -- model
pnpm dev -- model list
pnpm dev -- model unset <agent>
```

## Workflow Roles

- `icculus` plans substantial work and creates Backlog.md tasks without implementing code.
- Tela leads product design and frontend craft, follows the approved Project UI Style Guide, asks users to choose among comparable style tiles when top-level direction is unresolved, and uses browser tooling only through opt-in `gb-ui-check`.
- `/interrogate` asks icculus to work through a plan or Backlog task one decision at a time before implementation.
- `forbin` executes existing Backlog.md tasks and keeps task progress updated through the Backlog CLI.
- `/forbin-loop` runs dependency-aware serial task queues in fresh workers. Its read-only `gb loop evaluate-worktree` support command captures and fingerprints Git state twice, then returns a versioned action and compact accepted-state token. Stable initial dirtiness and disjoint unrelated changes are preserved without task ownership; drift during active work resumes that task in a fresh worker so verification covers the accepted state. Backlog-only worktree or linear commit movement requires semantic task, dependency, configuration, and approval rereads. Unowned `.opencode/**`, `AGENTS.md`, prior task-owned paths, overlap, conflicts, dirty submodules, unsupported topology, and unstable evidence fail closed through sensitive blocking or `worktree-attribution-review`. The helper classifies state and policy, not human/process causation or semantic relevance, and grants no commit, cleanup, reset, stash, or rewrite authority. Dynamic splitting defaults to `split=bounded`; alternatives are `split=ask` and `split=off` (there is no unbounded mode). Bounded automation permits at most 5 children per proposal, at most 12 generated tasks per invocation, and automatic depth 1, with no split-event cap. In v1, each parent criterion has exactly one delegated child owner; cross-child contributions remain expressed through outcomes, dependencies, verification, and parent reconciliation. Only meaning-preserving duplicate criterion identifiers within one child are revision-eligible, with at most two fresh deny-all revision workers per parent. Cross-child multiply mappings, ordering defects without a canonical order, terminal validator errors, policy overages, semantic ambiguity, stale state, unsafe scope, repeated equivalent failures, and no progress stop without writes. These are behavioral automation and approval thresholds rather than transactional enforcement guarantees: over-bound or deeper valid manifests require exact proposal-specific approval. The visible controller stays implementation- and Backlog-write-free, validates scope, criteria, dependencies, lineage, queue state, and worktree certainty; a fresh worker creates and re-reads only the approved children; and a fresh parent worker reconciles the original acceptance criteria before downstream tasks can run. Partial creation, audited foreign drift, failed child verification, or failed reconciliation stops the queue and preserves downstream skips.
- Worktree calls are phase-free: `gb loop initialize-worktree` establishes one initial token, and every later `gb loop evaluate-worktree` call requires that token.
- A successful worker or parent reconciliation is `review-ready`, not final: it stays In Progress and serially blocks downstream work through review when required, any eligible remediation and fresh re-review, or a legitimate review bypass, followed by a controller-authorized `finalize-task` handoff. Remediation defaults to `repair=bounded`; `repair=ask` requires approval and `repair=off` disables repair, with no unbounded mode. Owner-gated or uncertain findings are not auto-repaired. The controller loads the lazy `gb-forbin-remediation` skill only for detailed role contracts; it does not broaden queue or worker authority.
- Documentation impact is classified as `source-generated-sync`, `durable-doc-drift`, `durable-decision-drift`, `managed-agents-drift`, or `no-durable-drift`. Source/generated sync (including templates, generated artifacts, README, and tests) remains implementation-owned. Exact durable drift established after implementation and verification triggers one bounded fresh Scribe subagent during finalization without another permission prompt. The default no-drift outcome remains a one-line final note plus a milestone `/map-repo` suggestion.
- A loop worker returns `review-ready` with its current documentation classification and, for durable drift, an immutable bounded proposal containing exact classifications, outputs, evidence, source/generated worktree state, the task/dependency snapshot, and accepted token. Remediation refreshes that proposal before re-review. Only after review passes or a legitimate bypass is established does the controller enter `documentation-required`, preserve the same task and dependencies, re-read review/task/dependency/worktree state, and automatically dispatch fresh Scribe while every proposal field remains exact. Scribe is documentation-only: it records established facts and decisions, changes only named outputs, curates for compact non-derivable value, and returns `documentation-completed` with reread evidence or `blocked`. The controller semantically re-reads and re-evaluates the worktree before `finalize-task`; the post-Scribe finalization envelope preserves task, review/bypass, and audit evidence byte-for-byte and replaces only the worktree field with the fresh accepted token. This transition never resumes implementation. Ambiguous or broadened scope, unresolved owner decisions, stale state, unavailable Scribe, unsafe evidence, or blocked handoffs do not continue and use ordinary downstream skips. Normal Forbin uses the same bounded permission-free finalization rule.
- `gb loop validate-manifest --input '<json>'` statelessly validates the structural and threshold portions of a version-1 Forbin split manifest and prints one JSON result. Structural failures are revision-eligible only for duplicate criterion identifiers within the same child; cross-child ownership and ordering defects are terminal because v1 supplies no explicit owner or canonical ordering signal. Eligibility permits only a fresh deny-all revision attempt and never proves current state, safety, or authorization. The command reads no repository or Backlog state, does not authorize a split or revision, and cannot prove semantic scope, approval freshness, worktree certainty, locking, replay protection, or race-free accounting. Structural-invalid input exits 1; an otherwise valid over-bound manifest exits 0 with `automaticEligible: false` for controller approval handling. `split=ask` is approval-only; `split=off` is disabled/ineligible and permits no split writes.
- Normal Forbin remains one-task. Only an exact current-user instruction in the same conversation may authorize correction-plus-resume: it displays and structurally validates a version-1 envelope for one corrective task (`requiredResult: "done"`), the exact ordered original roots, and explicit effective `reviewMode`, `splitMode`, and `repairMode`; establishes an authorization-time worktree token; normally finalizes the correction; validates declared correction effects; then makes one fresh `gb-forbin-loop` dispatch with the final accepted token as `handoffWorktreeBaseline.acceptedStateToken`. This exact dispatch is the only secondary controller entry; ordinary entry remains `/forbin-loop`. Fresh entry must evaluate from that token rather than tokenless startup, then revalidate and independently compare the exact envelope/current-conversation evidence and reread roots, dependency closure, statuses, parent/child relationships, approvals, and semantic state before reconstructing the queue. Missing baseline, changed worktree/dependencies, wrong or stale identity, unsupported or noneligible evidence blocks with existing downstream skips. The first fresh-controller invocation consumes authorization regardless of outcome and reports the bound identity, handoff, revalidation, continuation/pause, and skip results; this is prompt-enforced only—there is no run ID, persisted consumption, implicit retry, or replay-prevention claim.

  The canonical split-manifest v1 envelope has this exact shape (all keys and nesting shown are required):

  ```json
  {
    "version": 1,
    "splitMode": "bounded",
    "lineage": {
      "rootTaskId": "TASK-42",
      "immediateParentTaskId": "TASK-42"
    },
    "splitDepth": 1,
    "invocationGeneratedTaskUsage": 0,
    "rationale": "Independent, criterion-complete implementation slices.",
    "parentCriteria": ["1", "2"],
    "children": [
      {
        "id": "schema",
        "outcome": "Implement the manifest schema.",
        "criteria": ["1"],
        "scopeExclusions": ["No unrelated workflow changes."],
        "verification": ["Run focused schema tests."],
        "dependsOn": [],
        "inheritedPrerequisites": ["TASK-40"]
      },
      {
        "id": "docs",
        "outcome": "Document the validated workflow.",
        "criteria": ["2"],
        "scopeExclusions": ["Do not change the schema."],
        "verification": ["Run generated-template tests."],
        "dependsOn": ["schema"],
        "inheritedPrerequisites": ["TASK-40"]
      }
    ],
    "executionOrder": ["schema", "docs"],
    "resultingQueue": ["schema", "docs", "TASK-42"]
  }
  ```

  Materialization authorization kinds are exactly `automatic`, `approved-and-run`, and `approved-create-and-stop`. Before any materialization, `automatic` requires a structurally valid revalidation result with `automaticEligible: true`. Either approved kind requires the complete approved authorization envelope—the exact approved manifest envelope and its exact approved validator policy result—plus structural validity, byte-for-byte equality with the approved envelope, and exact equality of projected usage and policy failures with that approved result; neither permits `split=off`.
- Scribe curates compact, high-density, non-derivable repo knowledge in Backlog.md docs and decisions without implementing code. It consolidates or prunes before adding material and omits facts easily recovered from code, configuration, tests, or generated output.
- `/map-repo` is Scribe's single repository context refresh: it reconciles durable non-derivable Backlog docs and updates only the compact managed project block in `AGENTS.md` when evidence warrants a change. `dry run` and `dry-run` report proposals without writing.
- `gb-scout`, `gb-librarian`, `gb-oracle`, `gb-builder`, and `gb-tester` are focused worker agents for exploration, documentation research, plan review, implementation, and tests.
- `gb-ui-check` is the canonical opt-in agent-browser contract for verification, evidence collection, and debugging. Normal Forbin and `/forbin-loop` run it only when the current user request or assigned task explicitly requires browser/UI validation; visible web changes, apparent verification value, and persisted configuration never imply opt-in. It lazily discovers stable approved defaults from the exact-title `Direct UI Check Configuration` Backlog document only after that explicit request. Missing or incomplete configuration is proposed from safe evidence, interviewed visibly one decision at a time, and written only after explicit approval; normal Forbin owns that interview, while `/forbin-loop` keeps it in the visible controller and resumes with a fresh worker. A requested check still requires a passed expected outcome, outcome-linked evidence, and verified owned-resource cleanup.
- `/curate-tests` runs the existing `gb-tester` in a separate user-visible curation mode. It records a trustworthy baseline, inventories distinct regression defenses, and requires approval of an exact bounded change batch before editing tests or directly necessary fixtures; uncertain or destructive findings cannot ride on blanket approval.
- `gb-parallel-waves` is a lazy skill with forbin's parallel execution wave rules; it loads only when a parallel-safe wave is planned or proven from task structure.

## Repo Documentation

- `/map-repo` reconciles durable workflows, conventions, glossary, risks, and verification guidance in `.backlog/docs` through the Backlog CLI and refreshes only the managed project block in `AGENTS.md` when needed; it generates a re-derivable architecture/repo map only when explicitly requested.
- `AGENTS.md` stays operational; durable project knowledge belongs in Backlog docs and decisions.
- The canonical `Project UI Style Guide` is a user-owned Backlog guide discovered by exact title and created lazily by Scribe. Tela hands off approved design decisions and implementation references; project-wide revisions require explicit user approval, while provisional guidance and local exceptions remain clearly scoped.
- If Backlog writes are unavailable, Scribe reports that durable persistence is unavailable and returns the structured design handoff instead of creating an unmanaged substitute file.
- Generated repository docs should describe the target repository in its own terms. They should not mention Ghostbox commands such as `gb init` or `/map-repo` unless those commands are actual product concepts in that repository, as they are in this repo.
