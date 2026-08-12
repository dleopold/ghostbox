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
gb start --json
gb start --verbose
```

`gb start` checks the running CLI, Git-root state, managed global-profile compatibility, and repository enrollment. Normal enrollment requires initialized Backlog state plus Ghostbox's managed-equivalent Context7 repository entry. CodeGraph is optional and omitted from normal output unless an existing `.codegraph/` index creates an initialized expectation. The default output is one line when ready and at most three short action lines otherwise; `--json` emits the stable version-1 automation result, while `--verbose` prints bounded diagnostics. The probe exits zero only when ready and never installs, initializes, repairs, indexes, or writes state.

The globally installed primary Tela, icculus, and Forbin agents run this probe once at the start of a primary interaction. Scribe, worker subagents, commands, and skills do not repeat it unless an explicit workflow requires fresh state.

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
- `forbin`: adds the narrow `.gb/forbin/` ignore rule required for private production-v2 run journals and retires only Ghostbox-managed repository copies of the orchestrator, workers, commands, and lazy skills.
- `scribe`: retires only Ghostbox-managed repository copies of Scribe, `/map-repo`, and legacy Scribe artifacts while preserving unmanaged `/init` and other project overrides.

The current directory must be the Git repository root unless `--force` is passed. Force also authorizes selected migration targets to retire matching Ghostbox-managed local files even when their contents changed. It never authorizes removal of unmanaged or foreign-managed files, and structured `.opencode/opencode.json` migration keeps its normal signature and conflict checks.

## Global Ghostbox Profile

Install Ghostbox's reusable OpenCode workflow profile once at the user level:

```sh
gb global-profile install
gb global-profile diagnose --project-dir /path/to/repository
```

The profile defaults to `$XDG_CONFIG_HOME/opencode` when `XDG_CONFIG_HOME` is an absolute non-empty path, otherwise `~/.config/opencode`. `--config-dir <path>` selects another supported configuration root. Installation adds the complete managed Ghostbox agents, commands (including `/gb-setup`), skills, and `gb_loop_runtime` tool without selecting a default agent. It supplies the approved model and variant defaults only for those complete managed agents and appends deny rules for `gb-*` and `scribe` tasks to OpenCode's standard Build and Plan agents, so Ghostbox remains dormant in ordinary repositories until a Ghostbox agent or workflow is explicitly invoked.

Ownership is recorded in `.ghostbox/global-profile.json` under the selected global configuration root. The versioned manifest lists every managed artifact and its content hash, plus only the permission, model, variant, and container fields Ghostbox added. Pre-existing agent model choices remain unmanaged user overrides. Reinstalling an unchanged profile is idempotent; an upgrade may add newly managed artifacts and model defaults, but refuses changed or missing recorded files, changed owned policy, unmanaged same-name or singular/plural aliases, ambiguous permission ordering, invalid ownership metadata, and symbolic-link traversal. Unrelated global configuration and unmanaged files remain user-owned.

OpenCode deep-merges global configuration before repository configuration, with later project sources winning. Explicit model and variant values in repository `.opencode/opencode.json` therefore override the inherited Ghostbox defaults; removing only those local fields reveals the inherited values again. Same-name unmanaged repository workflow artifacts remain intentional project overrides, although directory loading order is source-derived rather than an upstream compatibility promise. Use `gb global-profile diagnose` to report overlapping configuration values and artifacts before migration. After installing the global profile, run `gb init` with the relevant targets in each repository: byte-identical Ghostbox-managed local workflow copies are retired normally, or pass `--force` to retire matching managed copies despite content drift. Unmanaged and foreign-managed files are preserved in either mode. The global profile excludes repository-specific Backlog data, CodeGraph state, `AGENTS.md` guidance, UI-check decisions, project model choices, and other project state.

Remove the profile with:

```sh
gb global-profile remove
```

Removal deletes only unchanged manifest-recorded artifacts and Ghostbox-owned configuration fields. It refuses changed artifacts or policy, incomplete ownership evidence, and comment-bearing configuration when comment-safe field removal cannot be guaranteed. Resolve the reported conflict rather than deleting the manifest by hand.

Restart OpenCode after every install, upgrade, or removal. Production-v2 loop execution additionally requires the credential-free `GB_OPENCODE_SERVER_URL` to be configured in the OpenCode server environment; configure it once and restart OpenCode so the managed runtime tool can obtain that URL and the active tool-context session without asking the user to transcribe either value.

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
- the repository Context7 OpenCode MCP entry; the global profile owns `gb_loop_runtime` and reusable direct UI-check guidance.
- `gb model`, a full-screen model table TUI with scriptable `list`, `set`, `unset`, `set-variant`, `clear-variant`, `set-default`, and `set-small` subcommands for persistent `.opencode/opencode.json` overrides. The table merges supported global, repository-root, `.opencode` JSON/JSONC, and project agent-frontmatter sources in their supported order and shows configured model, variant, provenance, and repository override. Optional paired `--server-url <url> --session <id>` arguments on the TUI and `list` perform bounded credential-free read-only requests to that explicit OpenCode server and report its observed session model separately; no server or session is discovered automatically. Observation requires healthy canonical OpenCode `>=1.18.5 <1.19.0`, exact session identity, and explicit provider/model fields. A session variant is reported only when the response contains it; unavailable, malformed, unsupported, redirected, or failed evidence remains visibly unavailable and never falls back to configured provenance. Native OpenCode session selection remains non-persistent and can differ from configured defaults without changing global or repository configuration. Because the CLI writes only the visible JSON override file, mutations fail clearly when later `.opencode/opencode.jsonc` or same-name agent frontmatter would shadow the targeted field. `unset` (or `u` in the TUI) clears an agent's repository model, variant, and reasoning overrides so inherited configured policy is visible again. Agent variants are opaque, exact provider/model-specific values: when parseable `opencode models --verbose` metadata is available, the CLI validates them and the TUI offers its keys; otherwise persistence is explicitly marked unverified. The TUI loads picker choices from `opencode models` when available, merges them with configured values, and uses provider-first, filterable, scrolling pickers with Tab for custom entry.
- `tela`, a directly selectable product design and frontend craft agent, plus the `gb-frontend-design` skill. The managed global profile supplies Tela's Sol/high quality-first default while generated workflow templates remain provider-neutral; customize it per repository with `gb model set tela <provider/model>`.
- `icculus`, a directly selectable planning-only agent that turns substantial work into Backlog.md tasks.
- `forbin`, a directly selectable execution orchestrator for existing Backlog.md tasks.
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
- The `forbin` init target preserves existing `.gitignore` content and idempotently adds only `.gb/forbin/`; Ghostbox does not claim unrelated `.gb` content.
- Production-v2 reads its stable credential-free OpenCode endpoint from `GB_OPENCODE_SERVER_URL` in the OpenCode server process and obtains the active parent session directly from OpenCode's custom-tool context. Configure the environment variable once, then restart OpenCode after installing or updating the managed tool; missing or unsafe runtime identity blocks loop execution without process or session-inventory discovery.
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

## Workflow Roles

- `icculus` plans substantial work and creates Backlog.md tasks without implementing code.
- Tela leads product design and frontend craft, follows the approved Project UI Style Guide, asks users to choose among comparable style tiles when top-level direction is unresolved, and uses browser tooling only through opt-in `gb-ui-check`.
- `/interrogate` asks icculus to work through a plan or Backlog task one decision at a time before implementation.
- `forbin` executes existing Backlog.md tasks and keeps task progress updated through the Backlog CLI.
- `/loop` enters production-v2 loop mode: primary `forbin` remains the visible Chat and owner-decision surface, then invokes exactly one foreground `gb loop execute --input '<exact-v1-json>'` process as the sole transition authority. The same mode opens from an unambiguous current-user instruction to execute named tasks in loop mode or a standalone ordered `TASK-1 -> TASK-2` chain. Every invocation calls the managed `gb_loop_runtime` tool, which binds OpenCode's active tool-context session ID to the credential-free server URL in `GB_OPENCODE_SERVER_URL`; users do not transcribe either value. Missing, malformed, or mismatched runtime-tool evidence pauses without process inspection, session-inventory selection, or prompt fallback. Mere mentions, examples, hypothetical or malformed chains, duplicate or self-linked IDs, unknown tasks, cycles, and dependency-incompatible order never start queue work. Every accepted entry normalizes exact ordered roots and review, split, and repair modes; the adapter derives canonical authorization/material digests, while the durable controller alone compiles the executable queue and applies transitions. Existing uncommitted changes remain allowed and unrelated changes are preserved without reset, stash, clean, revert, or implicit commits.
- Forbin presumes a task is `ready` and recommends splitting only after repository inspection shows that one focused execution would be materially unreliable and internal slices or focused delegation cannot address it. A qualifying proposal needs at least two cohesive, independently verifiable child outcomes with meaningful exclusive ownership of existing parent criteria and a concrete durable-phase, ownership/migration/write-effect, or independently substantial implementation-domain boundary. Multiple files, modules, subsystems, criteria, tests, generated artifacts, documentation updates, repetitive edits, or cleaner organization do not justify splitting by themselves; unclear intent is `blocked`, not splittable. Normal interactive execution honors an explicit preference to keep one task unless concrete qualifying evidence still requires subdivision, and it does not repeat a rejected unchanged proposal without new material evidence.
- Dynamic splitting defaults to `split=bounded`; alternatives are `split=ask` and `split=off`. Bounded automation permits at most 5 children per proposal, at most 12 generated tasks per invocation, and automatic depth 1. These are behavioral automation and approval thresholds rather than transactional enforcement guarantees. Each parent criterion has exactly one delegated child owner, at most two fresh deny-all revision workers per parent may correct bounded mechanical defects, and repeated equivalent failures stop.
- A successful worker or parent reconciliation is `review-ready`, not final: it stays In Progress and serially blocks downstream work through review when required, any eligible remediation and fresh re-review, or a legitimate review bypass, followed by a controller-authorized `finalize-task` handoff. Remediation defaults to `repair=bounded`; `repair=ask` requires approval and `repair=off` disables repair, with no unbounded mode. A mixed batch may repair only an evaluator-proven disjoint eligible subset; owner-gated findings remain paused and prevent finalization, while uncertain coupling blocks the whole batch. The controller loads the lazy `gb-forbin-remediation` skill only for detailed role contracts; it does not broaden queue or worker authority.
- `gb loop evaluate-remediation --input '<json>'` prefers the event-derived version-2 envelope. The controller supplies only chronological prior-review finding-key snapshots plus the current review; the helper validates the complete sequence, rejecting key reappearance after absence and reviews after an empty passed snapshot, then derives completed passes, immediately prior keys, transition-local resolutions, progress, novelty streak, and per-finding pass counts with normalized history and a stable digest. Version 1 remains compatible. Its cumulative-resolution defect is `controller-fixable` only when retained prior-review provenance proves every removed key belongs to an older review and its final snapshot matches the immediately prior keys; arbitrary, stale, or missing provenance is terminal. One exact correction then requires unchanged canonical review/state evidence, no write boundary, and unconsumed authorization. Owner decisions, unsafe scope, writes, repetition, and exhausted budgets remain terminal.
- Remediation workers never receive a copied evaluator envelope. For each runnable repair, `gb loop prepare-remediation-bundle --input '<json>'` binds the exact evaluator input/result, task and attempt identity, derived finding plan, and automatic or explicit approval evidence into canonical private bytes under `/tmp/opencode/ghostbox/forbin-handoffs/`; the prompt carries only its compact opaque receipt. The worker runs `gb loop evaluate-remediation-bundle --receipt '<json>'`, which verifies private ownership, identity, byte digest, and freshly reproduced evaluator evidence before returning the complete machine-consumed plan. Only the same receipt may be resent once after a proven no-write transport omission and unchanged state; prompt reconstruction, replacement bundles, stale identity, tampering, missing or unsafe bytes, crossed writes, and repeated failure remain terminal. After result and state acknowledgement, `gb loop cleanup-remediation-bundle --receipt '<json>'` removes only the exact verified bundle and cannot reopen authorization.
- Implementation review and final-phase documentation-proposal validation are separate stages. Before a worker or Scribe launch, the controller validates one complete, current, canonical handoff: the remediation/evaluator action as applicable, review or bypass record, immutable documentation proposal, generation evidence, and task/dependency snapshot. A documentation-only proposal correction preserves a passed implementation review only when source, generated artifacts, tests, acceptance meaning, and verification are unchanged. A fail-closed response caused solely by an omitted available transport record gets at most one visible fresh-worker redispatch only when typed `handoff.transport-omission` evidence carries matching omitted/canonical record IDs and digests, matching baseline/current task, dependency, repository, approval, and generation digests, a not-reached write boundary, no observed writes, and unconsumed authorization. That evidence may normalize either `handoff-assembly-no-write` or generic `blocked`; status wording and prose alone grant nothing. Missing records, repeated failure, unknown or crossed writes, changed state, stale approval, semantic or ownership uncertainty, and unsafe scope remain blocking or terminal.
- Documentation impact is classified as `source-generated-sync`, `durable-doc-drift`, `durable-decision-drift`, `managed-agents-drift`, or `no-durable-drift`. Source/generated sync (including templates, generated artifacts, README, and tests) remains implementation-owned. Exact durable drift established after implementation and verification triggers one bounded fresh Scribe subagent during finalization without another permission prompt. A finalization `AGENTS.md` update is limited to the exact factual change named in `requestedOutputs`, never whole-file reconciliation. The default no-drift outcome remains a one-line final note plus a milestone `/map-repo` suggestion.
- A loop worker returns `review-ready` with its current documentation classification and, for durable drift, an immutable bounded proposal containing exact classifications, outputs, evidence, the effective-generation binding, and the task/dependency snapshot. Classification binds the latest effective task generation — implementation state, task reread, dependency snapshot, and documentation baseline — never a controller identity, command spelling, or entry form; remediation or another material input change supersedes stale proposals as new evidence without mutating their audit record. Remediation refreshes that proposal before each re-review. Only after review passes or a legitimate bypass is established does the controller enter `documentation-required`, preserve the same task and dependencies, and re-read review, task, dependency, and approval state; a stale or contradictory proposal triggers at most one fresh read-only classification for the current generation rather than an immediate block, and unchanged inputs never cause repeated classification or oscillation. The controller automatically dispatches fresh Scribe while every proposal field remains exact. Scribe is documentation-only: it records established facts and decisions, changes only named outputs, curates for compact non-derivable value, and returns `documentation-completed` with reread evidence or `blocked`. Aggregate, cross-task, or milestone-level drift may defer only as a structured obligation owned by a named parent, root, or milestone, with sibling obligations for the same output deduplicated without losing provenance; parent or root finalization consumes, discharges, or routes every inherited obligation, while documentation required by acceptance criteria, a downstream task, an established prerequisite decision, or managed `AGENTS.md` correctness stays task-local and non-deferrable. Documentation reclassification and bounded documentation-only updates preserve a passed implementation review; any product, source, generated artifact, test, acceptance, or verification change invalidates the relevant review evidence. The controller re-reads the affected evidence before dispatching `finalize-task` with the unchanged finalization envelope. This transition never resumes implementation. Ambiguous or broadened scope, unresolved owner decisions, stale state, unavailable Scribe, unsafe evidence, or blocked handoffs do not continue and use ordinary downstream skips. Normal Forbin uses the same bounded permission-free finalization rule.
- `gb loop validate-manifest --input '<json>'` statelessly validates the structural and threshold portions of a version-1 Forbin split manifest and prints one JSON result. Every failure is also reported in `issues` with its machine code and exactly one split-lifecycle disposition: `controller-fixable`, `split-reviser-fixable`, `owner-required`, or `terminal`. Structural failures are revision-eligible only for duplicate criterion identifiers within one child, an otherwise complete dependency-safe child order containing the exact immediate parent once, or a dependency-invalid order for which the dependency graph plus children-declaration-order tie-break computes one scope-preserving acyclic `orderCorrection`. The parent-entry correction removes only that entry from `executionOrder` and preserves the valid parent fan-in in `resultingQueue`; cross-child ownership, unknown or incomplete order, duplicates, wrong lineage, cycles, and ambiguous dependency ordering remain terminal. Eligibility permits only a fresh deny-all revision attempt and never proves current state, safety, or authorization. The command reads no repository or Backlog state, does not authorize a split or revision, and cannot prove semantic scope, approval freshness, locking, replay protection, or race-free accounting. Structural-invalid input exits 1; an otherwise valid over-bound manifest exits 0 with `automaticEligible: false` for controller approval handling. `split=ask` is approval-only; `split=off` is disabled/ineligible and permits no split writes.
- `gb loop evaluate-split-lifecycle --input '<json>'` is the pure version-1 recovery/preflight gate. It digests only the split-relevant parent, lineage, prerequisites, generated children, and downstream dependency barriers, deliberately excluding unrelated active tasks. With unchanged relevant state and no writes, one deterministic controller transport or snapshot omission can be repaired once without consuming materialization authorization. Exact rejected manifests and validator issues can route only bounded mechanical repairs to a fresh split reviser; replacements receive full validation, while equivalent failures, no progress, ambiguity, scope expansion, stale relevant state, or exhausted attempts stop. A materialization attempt is consumed only by the first child-creation write. Partial, conflicting, or mismatched writes never retry. Deterministic per-child provenance supports exact inspection and continuation from a fully known materialized state without duplicate tasks; incomplete or mismatched provenance stops.
- Split materialization never recopies that large lifecycle envelope through a worker prompt. `gb loop prepare-materialization --input '<json>'` derives the manifest validator result, lifecycle result, authorization binding, and child provenance once, stores canonical private bytes only under the already-allowlisted `/tmp/opencode/ghostbox/forbin-handoffs/`, and returns a compact opaque receipt plus exact helper input/result digests. The worker receives only that receipt and runs `gb loop evaluate-materialization --receipt '<json>'`; the CLI verifies private regular-file ownership, canonical identity, byte digest, and freshly derived evidence before returning the exact materialization plan. An omitted receipt may be resent once unchanged without issuing a new bundle or consuming write/revision authority. Malformed, unavailable, symlinked, non-private, identity-mismatched, digest-mismatched, or derived-evidence-mismatched bundles stop before Backlog writes. After controller result and Backlog reread acknowledgement, `gb loop cleanup-materialization --receipt '<json>'` removes only the exact digest-verified owned artifact and cannot reopen authorization.
- In a valid split, each parent criterion has exactly one delegated child owner. Same-child deduplication and validator-computed canonical ordering share at most two fresh deny-all revision workers per parent; repeated equivalent failures and unchanged-input loops stop. Every non-done loop transition reports one disposition—bounded automatic recovery, visible pause/resume, named-owner deferral, or terminal stop—with cause, attempts, and downstream effects. Pure read-only deterministic helpers permit only one byte-identical retry without intervening state change.
- Normal Forbin remains one-task. Only an exact current-user instruction in the same conversation may authorize correction-plus-resume: it completes the corrective task, then submits one exact `named-resume` request through `gb loop execute`; prompt Forbin never reconstructs or resumes controller transitions. A later continuation always needs a new explicit invocation and a fresh `gb_loop_runtime` result for the active session.
- Production-v2 is authoritative for future fresh loop starts and named resumes through `gb loop execute`; there is no prompt transition path, hidden activation, fallback, automatic takeover, daemon, second writer, or journal-to-prompt conversion. `gb loop runs list`, `show <run-id>`, `validate`, `shadow`, and `compare` retain their inspection and authority-free evidence behavior; preview-bound cleanup remains the only explicit retention mutation. Active, unresolved, corrupt, stale, mismatched, referenced, unexpected-entry, or ownership-conflicted evidence is refused, and journals are never auto-pruned. Rollback is owner-only and future-run-only: an explicitly authorized fresh successor may carry exactly one digest-bound `supersedes` relationship obtained from read-only predecessor inspection, and the current user instruction must name that exact predecessor and digest. It never retries or mutates the predecessor and excludes only that exact current predecessor from overlap evaluation; malformed, stale, inferred, or broader relationships fail closed, and the predecessor remains retained unless the successor finishes terminal Done and reconciled. This source change does not claim commit, deployment, reboot, cross-machine behavior, retirement of already-loaded sessions, or live model/server semantics.
- `gb loop runs compare --input '<exact-v1-json>'` is a separate read-only shadow-comparison surface. It consumes one sealed normalized owner request and legacy proposal, rereads authoritative Backlog, Git/worktree, journal, compatibility, graph, and reducer evidence twice, and emits only an authority-free 12-domain semantic comparison; it cannot dispatch, write, acquire ownership, consume authorization, select a transition, activate routing, or create cutover approval. Exact parity or one exactly bound owner-approved intentional difference exits 0; legacy ambiguity, executable refusal, stale or mismatched evidence, unsupported behavior, and unsafe divergence exit 1. The deterministic crash/evidence package may conclude only `owner-review-may-be-requested`: its digests do not authenticate test execution, current source freshness, owner identity, approval, eligibility, or readiness. Physical reboot or power loss, copied/restored or cross-machine journals, unsupported platforms/runtimes, live model or production-server behavior, and arbitrary external-application recovery remain unproven. OpenCode production compatibility uses the owner-selected canonical `>=1.18.5 <1.19.0` range, including 1.18.7, but range membership is necessary rather than sufficient: strict fail-closed health/version, required-role, endpoint/response-shape, staged lifecycle, and durable-attestation checks remain mandatory, and no upstream SemVer or server-API compatibility guarantee is assumed. Real 1.18.7 model/server semantics remain unproven without a separately authorized live exercise; rollback remains owner-only for future runs, never converts unresolved runtime journals back into prompt state, and requires a separate owner decision alongside evidence sufficiency before any distinct cutover task may be authorized.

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

  Materialization authorization kinds are exactly `automatic`, `approved-and-run`, and `approved-create-and-stop`. During canonical bundle preparation, `automatic` requires a structurally valid result with `automaticEligible: true` and null approval fields. Either approved kind stores the complete approval evidence, exact approved manifest, and exact approved validator result and requires byte-for-byte semantic equality with the freshly derived manifest/result; neither permits `split=off`. The worker receives only the resulting opaque receipt. Authorization is consumed at the first child-creation write boundary, not by bundle preparation, receipt evaluation, cleanup, or another preflight.
- Scribe curates compact, high-density, non-derivable repo knowledge in Backlog.md docs and decisions without implementing code. It consolidates or prunes before adding material and omits facts easily recovered from code, configuration, tests, or generated output.
- `/map-repo` is Scribe's single repository context refresh: it reconciles durable non-derivable Backlog docs and may create or reconcile the complete `AGENTS.md` only when verified evidence warrants it. It preserves verified human guidance and exact foreign-managed sections, changes existing content only for evidenced stale, duplicate, contradictory, or misplaced guidance, and fails safely on unresolved ownership. `dry run` and `dry-run` report proposals without writing.
- `gb-scout`, `gb-librarian`, `gb-oracle`, `gb-builder`, and `gb-tester` are focused worker agents for exploration, documentation research, plan review, implementation, and tests.
- `gb-ui-check` is the canonical opt-in agent-browser contract for verification, evidence collection, and debugging. Normal Forbin and loop mode run it only when the current user request or assigned task explicitly requires browser/UI validation; visible web changes, apparent verification value, and persisted configuration never imply opt-in. It lazily discovers stable approved defaults from the exact-title `Direct UI Check Configuration` Backlog document only after that explicit request. Missing or incomplete configuration is proposed from safe evidence, interviewed visibly one decision at a time, and written only after explicit approval; normal Forbin owns that interview, while loop mode keeps it in the visible root Forbin controller and resumes with a fresh worker. A requested check still requires a passed expected outcome, outcome-linked evidence, and verified owned-resource cleanup.
- `/curate-tests` runs the existing `gb-tester` in a separate user-visible curation mode. It records a trustworthy baseline, inventories distinct regression defenses, and requires approval of an exact bounded change batch before editing tests or directly necessary fixtures; uncertain or destructive findings cannot ride on blanket approval.
- `gb-parallel-waves` is a lazy skill with forbin's parallel execution wave rules; it loads only when a parallel-safe wave is planned or proven from task structure.

## Repo Documentation

- `/map-repo` reconciles durable workflows, conventions, glossary, risks, and verification guidance in `.backlog/docs` through the Backlog CLI and may create or reconcile the complete `AGENTS.md` when verified evidence warrants it; it generates a re-derivable architecture/repo map only when explicitly requested.
- `AGENTS.md` stays operational; durable project knowledge belongs in Backlog docs and decisions.
- The canonical `Project UI Style Guide` is a user-owned Backlog guide discovered by exact title and created lazily by Scribe. Tela hands off approved design decisions and implementation references; project-wide revisions require explicit user approval, while provisional guidance and local exceptions remain clearly scoped.
- If Backlog writes are unavailable, Scribe reports that durable persistence is unavailable and returns the structured design handoff instead of creating an unmanaged substitute file.
- Generated repository docs should describe the target repository in its own terms. They should not mention Ghostbox commands such as `gb init` or `/map-repo` unless those commands are actual product concepts in that repository, as they are in this repo.
