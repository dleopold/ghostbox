---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-26 15:47'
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

Use pnpm with pnpm 9.15.9 and Node >=20. Normal verification is pnpm check, pnpm typecheck, and pnpm test. Run pnpm build for CLI, build, emitted-package, or default-init changes. Biome owns lint and formatting with tab indentation.

## Init Target Contract

User-facing init changes align target types, registry, defaults, Commander help, source templates, regenerated .opencode artifacts, test/init.test.ts, README, durable docs, and root AGENTS.md guidance. Default targets are codegraph, backlog, tools, frontend, icculus, forbin, and scribe. CodeGraph is optional. Backlog is the only selected target with external command preflight. Generated workflows are sourced in src/features, retain managed ownership metadata, and do not overwrite unmanaged files.

## Forbin Safety Contracts

Forbin is single-task by default. In requested loop mode, primary Forbin is the sole serial controller. Loop mode accepts only an explicit /loop invocation, an unambiguous instruction to execute named tasks in loop mode, or a standalone ordered valid task-ID chain. It preserves unrelated worktree changes without reset, stash, clean, revert, overwrite, ownership claims, or implicit commits; workers report exact changed paths. The controller has no implementation, Backlog-write, commit, or push authority.

Every non-done transition has one disposition: generation-keyed bounded automatic recovery; visible pause/resume; named-owner deferral; or terminal stop. Automatic work is side-effect-free or exactly bounded, cannot repeat on unchanged material input, and exposes cause, attempts, and downstream effects. Retained hard stops include concrete worktree overlap, destructive or unsafe operations, failed required verification, unsatisfied dependencies, unresolved owner decisions, ambiguous or expanded scope, incompatible required UI tooling, partial or mismatched Backlog writes, exhausted budgets, and unavailable ownership.

Implementation review and final-phase documentation-proposal validation are distinct lifecycle stages. Before every worker or Scribe dispatch, validate a complete current canonical handoff containing the applicable review or bypass result, immutable documentation proposal, generation evidence, and task/dependency snapshot. Omitted, malformed, mismatched, stale, or broadened records fail before launch or authorization consumption. A documentation-only correction preserves passed implementation review only when source, generated artifacts, tests, acceptance meaning, and verification are unchanged.

Machine-bound remediation and materialization retain exact canonical private bytes and give workers only opaque receipts. Receipt evaluation freshly verifies ownership, identity, digests, and derived evidence; cleanup is acknowledgement-gated. One unchanged no-write recovery may resend only the same retained receipt. Prompt reconstruction, replacement bundles, missing, malformed, non-private, stale, mismatched, tampered, write-crossed, semantic, owner, or unsafe evidence remains terminal.

The split-lifecycle evaluator is a pure read-only gate. Its relevant-state digest includes only the parent, lineage, prerequisites, generated children, and downstream dependency barriers; changed relevant state is fail-closed. Materialization consumes authorization only at its write boundary; partial, conflicting, or mismatched writes are never retried. Deterministic child provenance allows inspection of only an exact known generated-child set, never duplicate creation. Eligible split revision remains narrowly limited to meaning-preserving same-child duplicate criterion-ID deduplication or uniquely determined dependency-safe canonical order; scope, lineage, ownership, and acceptance meaning cannot change.

Correction-plus-resume is a narrow same-conversation authorization for one named corrective task and one same-root-session continuation of an unchanged, ordered original queue with effective modes. The correction must be Done and reread; before continuation reread roots, dependency closure, statuses, relationships, approvals, and options. The first loop transition consumes authorization regardless of outcome and does not create retry or restart authority.

## Executable Controller Foundation (TASK-88.1)

TASK-88.1 establishes executable prototypes only; it does not wire a production controller or cut over authority. The visible prompt controller remains authoritative until a later, separately reviewed one-authority cutover.

The host prototype supports exactly OpenCode 1.18.5 after a non-model health gate and verification of the single gb-task-runner subagent role. It creates one fresh parentless, directory-bound role session, preallocates the message identity, captures prompt_async and abort acknowledgements, and reconciles only through exact session, status, and message reads. prompt_async and abort are uncertain non-idempotent effect boundaries: lost or unproven acknowledgement, cancellation, stale observation, host mismatch, or ambiguous recovery must not redispatch automatically. Restart blocks every outstanding effect rather than inferring no write occurred.

The run protocol and private store prototypes provide typed identity-bound run/effect/observation records, deterministic replay, an append-only canonical journal, atomic persistence, and an exclusive no-steal lease. A session is correlation and lifecycle evidence, not a security or process boundary. Stale leases are deliberately not auto-stolen. The Linux /proc-anchored store is not yet a production retention or fencing policy.

## Approved Production Control-Plane Boundary (TASK-88.2)

The owner-approved production contract is recorded in decision-1. It supersedes only production-choice implications of TASK-88.1; TASK-88.1 remains prototype evidence and no controller, cutover, or implementation is activated.

Authority remains deliberately narrow: chat owns owner intent, approval, clarification, pauses, and recovery decisions; Backlog owns task scope, plans, criteria, relationships, progress, and status; Git/worktree owns repository state. The controller may own only active-run sequencing, effects, authorization consumption, worker lifecycle, retries, pauses, cleanup, and outcomes, without duplicating the other authorities. Prompt Forbin remains authoritative until required shadow/crash/restart evidence and host compatibility pass, no legacy loop is active, and the owner explicitly approves cutover. Owner-only rollback affects future runs; unresolved journals never become prompt-derived state.

A default loop starts a fresh run/journal and compiles current in-scope work from current Backlog state. A named resume continues one run with its recorded identity, roots, modes, contract version, and effects; it refreshes only pending untouched structure and never replays or reinterprets completed, partial, or uncertain effects. Process restart does no work automatically. Prior journals are continuous reference-only safety history: before a relevant write, unresolved or ambiguous overlap blocks that work, while proven unrelated history does not block a new run.

The production topology is an explicitly invoked foreground gb process using a compatibility-gated, externally owned OpenCode server. One live controller process owns one repository and one write-capable worker/effect proceeds at a time; process exit, crash, termination, or loss of the launching Forbin invocation releases ownership. Sessions, workers, journals, and stale markers never retain it. Each new role-scoped worker is a direct child of the active main Forbin session for visibility only; it receives only its bounded handoff, not parent chat context or transition authority. After cross-session resume, only newly created workers attach to the new active parent.

Production runtime history is private, untracked repository-root .gb/forbin/ state: one versioned append-only durable file journal per run, intent committed before external I/O, corruption detection, and append-only recovery dispositions. It has no persisted graph, second index, database, or service. Active, blocked, uncertain, or unresolved journals are never automatically deleted or time-pruned. An operator may delete only fully terminal, reconciled, unreferenced runs through an explicit previewed command; read-only inspection must expose identity, roots/modes, phase/disposition, outstanding effects or overlap blockers, worker/parent identities, and integrity/recovery evidence.

Non-activated branches are controller-managed/per-run servers, a daemon or scheduler, multiple controllers or parallel writers, distributed leases/heartbeats/fencing/failover, automatic takeover/resume/pruning/session deletion, prompt fallback, journal import/merge, remote backup/cross-machine resume, dashboards/telemetry, and duplicated chat/Backlog/Git state. Any need for one returns to owner decision.

## Documentation Handoffs

Documentation impact is source-generated-sync, durable-doc-drift, durable-decision-drift, managed-agents-drift, or no-durable-drift. Each classification and final-phase documentation-required proposal binds implementation state and focused verification, a fresh task reread, a dependency snapshot, and the documentation baseline for every named output. Material changes supersede prior evidence without mutating its audit record.

Only aggregate, cross-task, or milestone drift may defer through a structured obligation naming exact outputs, classifications, evidence, origin, and a validated parent, root, or milestone owner. Acceptance-criterion documentation, downstream-needed guidance, established prerequisite decisions, and execution-critical AGENTS.md corrections remain task-local and non-deferrable. After passed review or a legitimate bypass, one exact bounded Scribe handoff may change only named durable outputs; it cannot resolve owner decisions or resume implementation. Re-read affected outputs before finalization.

## Other Workflow Constraints

Scribe curates compact, high-density, non-derivable durable context and cites rather than duplicates code-owned detail. Direct UI checks are explicit opt-in only; missing or incompatible tooling blocks without repair. map-repo is the sole durable-context refresh. Repo maps and architecture docs are explicit-request-only. Model defaults live in .opencode/opencode.json; persistent changes require an OpenCode restart before affecting running sessions.

## Suggested Search Terms And Freshness

Search for concrete overlapping edit, changed paths, bounded recovery disposition, canonical handoff custody, remediation bundle, remediation receipt, split lifecycle evaluator, relevant-state digest, write-boundary consumption, child provenance, split-manifest revision, documentation generation, documentation-required, review preservation, executable controller foundation, OpenCode 1.18.5, gb-task-runner, prompt_async, outstanding-effect restart stop, canonical run journal, no-steal lease, visible prompt controller, minimal production control-plane, fresh graph, named resume, continuous safety history, direct-child worker, process ownership, and .gb/forbin.

## Evidence

- Current loop contract: src/features/forbin.ts, src/features/forbin-policy.ts, src/features/permissions.ts, src/program.ts, and src/features/agents.ts.
- Remediation and split boundaries: src/commands/forbin-private-bundle-store.ts, src/commands/forbin-remediation-bundle.ts, src/commands/forbin-split-lifecycle.ts, and src/commands/forbin-materialization-bundle.ts, with their focused tests.
- Executable-controller proof (prototype only): src/commands/opencode-worker-host.ts, src/commands/forbin-run-protocol.ts, and src/commands/forbin-run-store.ts; test/opencode-worker-host.test.ts, test/forbin-host-boundary.test.ts, test/forbin-run-protocol.test.ts, and test/forbin-run-store.test.ts. TASK-88.1 records focused 33/33, check, typecheck, full 544/544, build, diff-check, exact non-model host probe, and passed final review.
- Production contract (not an implementation or cutover): TASK-88.2 final owner-approved contract and decision-1, Adopt the minimal production Forbin control-plane contract.
- Published contract: README.md, AGENTS.md, and regenerated .opencode agent templates.
