---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-08-09 23:11'
tags:
  - ghostbox
  - workflows
  - conventions
  - verification
  - safety
  - generated-files
  - forbin
  - loop
  - icculus
  - delegation
  - shared-worktree
---
## Development Commands

Use pnpm with pnpm 9.15.9 and Node >=20. Normal verification: pnpm check, pnpm typecheck, and pnpm test. Run pnpm build for CLI, build, emitted-package, or default-init changes. Biome owns lint and formatting with tab indentation.

## Init Target Contract

After the reusable global profile is installed, gb init is repository enrollment and conservative migration, not installation of globally owned workflow artifacts. Defaults remain codegraph, backlog, tools, frontend, icculus, forbin, and scribe; target selection stays scoped and idempotent. tools retains the repository Context7 MCP entry while retiring the managed local runtime/model-router artifacts and only a complete recognizable local Build/Plan task-policy signature. For current-path workflow artifacts, frontend, icculus, forbin, and scribe first require byte-identical content to the current managed template, then retire that copy; a changed matching managed artifact fails before retirement and remains intact. Unmanaged, foreign-managed, and legacy artifacts remain project-owned or use their existing marker-based safe removal path. CodeGraph is optional; Backlog alone has external command preflight. User-facing init changes align target types, registry, defaults, Commander help, source behavior, tests, README, durable docs, and only the exact stale root AGENTS.md guidance.

## Global Profile Contract

The commands gb global-profile install, diagnose --project-dir <repository>, and remove manage a reusable user-level OpenCode workflow profile. Install does not select a default agent: Ghostbox remains dormant in ordinary repositories until a Ghostbox workflow or agent is explicitly invoked. The ownership record is .ghostbox/global-profile.json, whose versioned manifest binds managed artifact paths and hashes plus only configuration fields Ghostbox added. Unmanaged global configuration and files remain user-owned.

The managed global profile supplies the approved model and variant baseline for every complete globally installed agent. Its ownership record covers only model and variant fields it added; pre-existing user model choices remain unmanaged and are preserved through install, upgrade, diagnose, and removal. It never creates promptless or model-only agents. Supported global and project JSON/JSONC configuration sources merge with later project sources winning, so explicit repository choices override inherited global policy. gb model set, unset, and variant commands write only repository-visible overrides in .opencode/opencode.json; clearing an override exposes the inherited configured value.

CLI and TUI model output reports configured provenance, not proven runtime or session selection. Persistent global-profile and repository model-policy changes require an OpenCode restart before they can affect a running session; configured output is not runtime attestation.

Same-name unmanaged repository workflows are intentional project overrides; directory artifact loading is diagnostic-only source evidence, not an upstream compatibility guarantee. Migrate incrementally: install globally, diagnose each repository, then run gb init with relevant targets. Current-path local copies retire only when byte-identical to their managed templates; changed matching managed artifacts fail before retirement and remain intact. Excluded project state includes Backlog data, CodeGraph state, AGENTS.md guidance, UI-check decisions, explicit project model choices, and other repository-specific state.

Unchanged installation is idempotent. Upgrade and removal refuse changed, missing, unmanaged, ambiguous, invalid-ownership, or symlink-traversing artifacts; removal also refuses unsafe policy or configuration-field removal. Repository migration preserves unmanaged or foreign-managed local artifacts and declines unsafe partial policy removal. Resolve reported ownership conflicts rather than deleting the manifest. Restart OpenCode after install, upgrade, or removal. Production-v2 also requires credential-free GB_OPENCODE_SERVER_URL configured once in the OpenCode server environment, then an OpenCode restart so the globally managed runtime tool can supply it.

## Forbin Safety Contracts

Forbin is single-task by default. Prompt Forbin is only the Chat-facing intent and owner-decision transport. Requested loop mode is production-v2, exclusively through foreground gb loop execute --input <exact-v1-json>; it is the sole serial loop-transition authority. It accepts explicit loop authority only, preserves unrelated worktree changes, and has no reset, stash, clean, revert, overwrite, ownership-claim, or implicit-commit authority. Every non-done transition has exactly one disposition: generation-keyed bounded automatic recovery, visible pause/resume, named-owner deferral, or terminal stop. Automatic action is side-effect-free or exactly bounded and cannot repeat on unchanged material input.

The controller has no implementation, Backlog-write, commit, or push authority. Hard stops include overlap, destructive or unsafe operations, failed verification, unsatisfied dependencies, owner decisions, ambiguous or expanded scope, incomplete required UI tooling, partial or mismatched Backlog writes, exhausted budgets, and unavailable ownership. Correction-plus-resume requires one named Done corrective task and one same-root-session continuation after fresh rereads of roots, dependency closure, statuses, relationships, approvals, and options; consumed authority never grants retry or restart.

Machine-bound remediation and materialization keep canonical private bytes and give workers only opaque receipts. Fresh receipt evaluation verifies ownership, identity, digests, and derived evidence; acknowledgement gates cleanup. One unchanged no-write recovery may resend only the same receipt. Prompt reconstruction, replacement bundles, stale or mismatched evidence, writes, owner decisions, or unsafe evidence remain terminal. The split-lifecycle evaluator is read-only and fail-closed on its relevant-state digest; materialization consumes authority only at its write boundary and never retries partial, conflicting, or mismatched writes.

## Production-v2 Authority, Identity, Inspection, and Retention

TASK-88.1 is prototype evidence, not production authority. Future fresh starts and named resumes are authoritative only through foreground gb loop execute --input <exact-v1-json>. Version-1 input carries a credential-free OpenCode base URL, exact current parent-session identity, and one typed fresh or named-resume request. The globally managed gb_loop_runtime tool derives those from GB_OPENCODE_SERVER_URL and the active OpenCode tool context. Prompts never ask a user to transcribe identity or infer it from processes, session inventories, prior runs, or model context. Missing, malformed, or mismatched runtime-tool evidence blocks without ambient discovery. Prompt Forbin has no loop-transition, worker-dispatch, journal-import, fallback, takeover, or second-writer authority.

The owner-selected OpenCode range >=1.18.5 <1.19.0, including 1.18.7, is necessary but insufficient. Dispatch also needs fresh health/version, gb-task-runner role, endpoint and response-shape validation, staged lifecycle checks, and durable attestation. Unavailable, stale, changed, mismatched, malformed, or unsupported evidence fails closed. No upstream SemVer or server-API compatibility guarantee is assumed; real 1.18.7 model/server behavior remains unproven without separately authorized live evidence. Intent precedes I/O; acknowledgement is uncertain; outstanding effects, cancellation, stale observation, host mismatch, ambiguity, or restart never permit automatic redispatch. The TASK-88.1 no-steal lease is prototype-only. Production ownership is live-process-only and releases on foreground-controller exit or crash; a session is correlation and lifecycle evidence, not a security or process boundary.

Production-v2 retains one private untracked append-only journal per run under .gb/forbin/. A foreground controller owns at most one repository and write-capable worker/effect at a time. A fresh run compiles current Backlog work; named resume preserves recorded identity, roots, modes, contract version, and effects. Prior journals are reference-only continuous safety history, never imported state. No prompt fallback, takeover, journal import/merge, automatic resume, or runtime-journal-to-chat conversion is available.

gb loop runs list, show, validate, and shadow <run-id> are read-only evidence surfaces. Shadow is replay-only and reports proposal, blocked, or unsupported evidence with comparison not performed; it has no dispatch, write, authorization, transition, or parity-comparison authority. gb loop runs compare --input <exact-v1-json> is a sealed-input, read-only comparison: it double-rereads authoritative evidence, requires byte-stable observations matching the input, and derives only an authority-free 12-domain proposal. It emits no effect or synthetic authorization, session, ownership, start, or resume evidence. Exit 0 is exact parity or one exactly bound owner-approved difference; all malformed, unavailable, invalid, ineligible, stale, blocked, ambiguous, divergent, unsupported, or refused outcomes exit 1. A positive owner-review-may-be-requested recommendation only permits asking for owner prerequisite review.

Retention is explicit and single-run only. preview-cleanup binds fresh validated inventory and exact repository/run identities; cleanup consumes only that preview, proves ownership and post-delete absence, and deletes only a terminal, reconciled, unreferenced journal. It refuses active, unsuperseded blocked, uncertain, corrupt, stale, referenced, identity-mismatched, or ownership-conflicted runs. Relationship identities are persisted, digest-bound, safe, bounded, non-self, and unique. Future-run supersession requires current owner authorization exactly naming supersede <run-id> at journal digest <digest> after read-only predecessor inspection. A v1 fresh request may carry exactly one matching runRelationships entry with relation supersedes. Missing, malformed, multiple, self, stale, mismatched, inferred, or non-supersedes evidence blocks before successor creation. The successor neither retries nor mutates the predecessor and excludes only that exact predecessor from overlap evaluation. It retains predecessor identity and digest; a predecessor remains retained unless its exact successor is terminal Done and reconciled. Relationships are never inferred from tasks, paths, or arbitrary JSON.

Non-activated branches include controller-managed/per-run servers, daemons/schedulers, multiple controllers or parallel writers, distributed leases/heartbeats/fencing/failover, automatic takeover/resume/pruning/session deletion, prompt fallback, journal import/merge, remote backup/cross-machine recovery, dashboards/telemetry, and duplicated chat/Backlog/Git state. Any need for one is an owner decision.

## Documentation Handoffs

Documentation impact is source-generated-sync, durable-doc-drift, durable-decision-drift, managed-agents-drift, or no-durable-drift. Every final-phase proposal binds implementation state and verification, fresh task reread, dependency snapshot, documentation baseline, classification, and exact outputs. Only exact bounded updates of established facts retain passed implementation review; Scribe cannot resolve owner decisions or resume implementation. Re-read affected outputs before finalization.

## Other Workflow Constraints

Scribe curates compact non-derivable durable context. Direct UI checks are explicit opt-in only; missing or incompatible tooling blocks without repair. map-repo is the sole durable-context refresh. Repo maps and architecture docs are explicit-request-only. The global profile supplies inherited model and variant defaults only for complete managed agents; repository-visible overrides remain in .opencode/opencode.json. Model CLI/TUI provenance is configured-source reporting rather than runtime proof, and any persistent model-policy change requires an OpenCode restart.

## Suggested Search Terms And Freshness

Search repository enrollment, byte-identical migration, current-path managed artifact, global profile, global-profile manifest, model-policy ownership, inherited global model defaults, global/project precedence, configured model provenance, runtime attestation, repository model override, model restart behavior, Context7, GB_OPENCODE_SERVER_URL, managed runtime identity, future-run supersedes, bounded recovery disposition, remediation receipt, split lifecycle evaluator, relevant-state digest, write-boundary consumption, production-v2 controller, gb loop execute, credential-free base URL, parent-session identity, sealed-v1 comparison, preview-cleanup, bounded OpenCode compatibility, semantic-drift risk, and reconciled supersedes.

## Evidence

- Repository enrollment: TASK-80.1; src/lib/managed-template.ts, src/commands/init.ts, src/features/tools.ts, src/features/frontend.ts, src/features/icculus.ts, src/features/forbin.ts, src/features/scribe.ts, README.md, and test/init.test.ts. Current-path managed artifacts retire only when byte-identical to current templates; changed matching managed artifacts fail before retirement and remain intact. Init passed 208/208; tools runtime plus global profile passed 39/39; full suite passed 802/802 with NODE_OPTIONS=--no-deprecation; pnpm check, typecheck, build, and diff-check passed.
- Model-policy ownership and provenance: TASK-80.2; src/commands/global-profile.ts owns only model and variant fields it adds for complete managed agents and preserves unmanaged choices. src/commands/model.ts merges supported global and project JSON/JSONC sources while writing only .opencode/opencode.json. CLI/TUI report configured provenance, not runtime/session attestation, and require restart after persistent changes. pnpm check, pnpm typecheck, pnpm build, init 199/199, global-profile 30/30, and full suite 796/796 passed.
- Current loop and production evidence: source templates in src/features/forbin.ts, src/features/forbin-policy.ts, and src/features/permissions.ts; controller sources in src/program.ts, src/commands/opencode-production-compatibility.ts, src/commands/opencode-worker-host.ts, src/commands/opencode-production-worker-host.ts, src/commands/forbin-production-controller.ts, src/commands/forbin-run-protocol.ts, src/commands/forbin-run-store.ts, src/commands/forbin-shadow-comparison.ts, src/commands/forbin-shadow-integration.ts, and src/commands/forbin-cutover-evidence.ts; global-profile coverage in src/commands/global-profile.ts and test/global-profile.test.ts. Relevant focused suites, forbin templates 54/54, pnpm check, pnpm typecheck, pnpm build, full pnpm test 754/754, and git diff --check passed. No live OpenCode/model/server exercise ran.
- Owner-approved boundary: decision-1, Adopt the minimal production Forbin control-plane contract, remains accepted and unchanged.
