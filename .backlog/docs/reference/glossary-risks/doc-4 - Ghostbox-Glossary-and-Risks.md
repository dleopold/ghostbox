---
id: doc-4
title: Ghostbox Glossary and Risks
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-26 15:48'
tags:
  - ghostbox
  - glossary
  - risks
  - safety
  - verification
  - forbin
  - icculus
  - delegation
  - shared-worktree
---
## Glossary

- gb: shipped CLI built from src/main.ts into dist/main.js.
- forbin: single-task-by-default Backlog execution orchestrator and sole serial controller in requested loop mode.
- Pre-queue boundary: trigger recognition, ordered-chain validation, entry authorization, and root-order normalization. It is non-recoverable: loop mode never retries interpretation, repairs malformed input, reorders explicit roots, or derives authority from ambiguity.
- Recovery disposition: exactly one outcome for every non-done loop transition: generation-keyed bounded automatic recovery, visible pause/resume, named-owner deferral, or terminal stop.
- Split-lifecycle evaluator: pure gb loop evaluate-split-lifecycle gate that reports a current action, relevant-state digest, write-authorization consumption, deterministic child provenance, and machine-readable issues; it has no Backlog I/O, semantic interpretation, approval, or write authority.
- Relevant-state digest: canonical digest of only the split parent, lineage, prerequisites, generated children, and downstream dependency barriers. It deliberately excludes unrelated active tasks; a changed digest is stale and fail-closed.
- Write-boundary consumption: materialization authorization is consumed only when the write boundary is crossed. Pre-write failures leave it available; partial, conflicting, and mismatched writes remain terminal and cannot be automatically retried.
- Canonical remediation or materialization bundle: private canonical bytes binding exact evaluator or lifecycle input, result, identity, authorization, and derived plan. A worker receives only its opaque digest-bound receipt and cannot reconstruct its semantics from prompt text.
- Receipt-only recovery: one unchanged no-write recovery may resend only the same retained receipt. It cannot create a replacement receipt, reconstruct bundle semantics, renew authorization, or cross the write boundary.
- Generation-keyed automatic recovery: side-effect-free or exactly bounded mechanical action tied to material input generation; unchanged input cannot repeat it or hide oscillation/no progress.
- documentation-required: the finalization transition entered only after passed review or a legitimate bypass and before finalize-task. It pauses the same task while fresh bounded durable documentation is updated.
- Unchanged finalization envelope: reviewed or bypassed finalization evidence that must still match after durable-output rereads before finalize-task can run.
- Durable run journal (TASK-88.1 prototype): versioned append-only canonical event record whose prefix must be byte-identical at every later revision; it supports typed identity-bound replay and restart inspection, not worker-selected transitions.
- Host effect boundary (TASK-88.1 prototype): the point at which the executable prototype has durably recorded an effect intent before OpenCode I/O. prompt_async and abort acknowledgements are observations, not transition authority, and are not proven idempotent.
- Outstanding-effect restart stop (TASK-88.1 prototype): fail-closed restart result for any effect without proven completion, including an abort. It prohibits automatic redispatch because the prior effect may have happened.
- Exact-version compatibility (TASK-88.1 prototype): the prototype accepts only the supported OpenCode 1.18.5 health/version contract and the gb-task-runner subagent role; mismatch or unknown host behavior blocks dispatch.
- No-steal lease (TASK-88.1 prototype): digest-bound exclusive private-store ownership that rejects concurrent controllers and does not automatically take over a stale lease.
- Session limitation: a fresh OpenCode session supplies role, repository, message, and lifecycle correlation; it is not a security or process-isolation boundary.
- Fresh run: a production invocation that creates a new run and journal, compiles current in-scope work from current Backlog state, and treats prior journals as reference-only continuous safety history rather than importing their graph.
- Named resume: explicit continuation of one recorded production run. It preserves its identity, roots, modes, contract version, and effect record, may refresh only pending untouched structure, and is never permission to replay or reinterpret completed, partial, or uncertain effects.
- Continuous safety history: prior run journals consulted before each relevant write boundary for unresolved or potentially overlapping task, Backlog, or Git effects. Proven unrelated history does not block; ambiguity or possible overlap stops the relevant work for reconciliation.
- Live-process ownership: production-exclusive repository control held only by the active foreground controller process and automatically released by operating-system process exit, crash, or termination. Sessions, workers, journals, and stale markers cannot retain it.
- Direct-child worker binding: every newly launched production role worker is a direct child of the active main Forbin session for navigation and inspection only. It inherits neither conversation context nor transition authority; after cross-session resume only new workers bind to the current parent.
- Production safety ledger: the owner-approved per-run versioned append-only durable file journal under untracked repository-root .gb/forbin/. It commits intent before external I/O, detects corrupt/incomplete/reordered records, and appends recovery dispositions without rewriting history. It is not TASK-88.1 production activation.

## Risk Register

### Shared Worktree And Controller Authority

Existing or concurrent changes can be mistaken for assigned task output, and broad ownership claims can authorize overwriting another change.

Mitigation: requested loops preserve unrelated changes; workers report exact changed paths; stop on concrete overlap or conflict. No controller or worker gains reset, stash, clean, revert, overwrite, commit, push, history-rewrite, or implicit-checkpoint authority.

### Recovery, Remediation, And Split Authority

Invisible retries, semantic reinterpretation, scope or acceptance-criterion changes, unclear handoffs, and partial or unknown writes can turn a safety stop into autonomous planning.

Mitigation: each non-done transition has one explicit disposition; automatic action is generation-bound and cannot repeat unchanged input. Canonical receipt evaluation verifies private ownership, identity, digests, and derived evidence. Only the same retained receipt can recover once with unchanged no-write evidence. Split freshness uses the relevant-state digest; authorization is consumed only at the write boundary. Stale or missing evidence, ambiguity, owner decisions, partial/conflicting/mismatched or unknown writes, repeated/equivalent failures, no progress, regression, and exhausted budgets remain non-healable stops.

### OpenCode Host Effects, Restart, And Store Prototype

A host acknowledgement can be lost after an effect begins; treating prompt_async or abort as idempotent, assuming idle means completion, automatically taking a stale lease, accepting a version drift, or treating a session as isolation can duplicate or misattribute work.

Mitigation: TASK-88.1 records intent before I/O, requires exact OpenCode 1.18.5 health and role compatibility, uses one fresh parentless directory-bound session and caller-preallocated message identity, and reconciles with exact session/status/message reads. Missing acknowledgement, unproven cancellation, stale observation, mismatch, malformed result, or ambiguity blocks rather than redispatches. The private prototype atomically persists an append-only canonical journal and rejects concurrent or stale-lease takeover. Restart blocks every outstanding effect. The session remains non-security correlation only; live provider/model prompts, SSE ordering/replay, server-replacement persistence, production retention, and fencing guarantees remain unsupported.

### Production Recovery And Authority (TASK-88.2)

A fresh run could duplicate an unresolved prior effect, named resume could replay or reinterpret execution, a stale marker could become a lock, or a journal loss/corruption could either stop unrelated work unnecessarily or permit unsafe overlap. Broadening the foreground topology to long-lived or multi-writer operation would invalidate its safety assumptions.

Mitigation: a fresh run uses current Backlog-derived work while prior journals remain continuous relevant safety history; named resume preserves its recorded effect history and only refreshes untouched pending structure. Process restart is non-continuing. Ownership belongs solely to the live foreground process and releases on exit/crash/termination; release never erases uncertainty. Missing, corrupt, or incomplete history fails closed only for potentially overlapping work, while proven unrelated work may proceed. Manual recovery begins read-only and appends evidence-bound disposition without rewriting history. .gb/forbin/ is untracked private runtime state with one durable append-only journal per run; active, blocked, uncertain, and unresolved journals have no automatic deletion or time pruning.

### Non-Activated Production Branches

Treating an owner-approved minimum as approval for a daemon, controller-owned server, parallel/multiple writers, failover, distributed lease/fencing/heartbeat, automatic takeover/resume/pruning, prompt fallback, journal merge, remote recovery, telemetry, or duplicated authority would introduce unreviewed split-brain, retention, and recovery risks.

Mitigation: TASK-88.2 explicitly leaves these branches non-activated. Any implementation need for one returns to owner decision; this contract itself performs no implementation or cutover.

### Generation-Bound Documentation Authority

Stale documentation evidence can route obsolete work or permit a documentation change to masquerade as unchanged implementation evidence.

Mitigation: bind each classification and proposal to implementation state and verification, fresh task reread, dependency snapshot, and named-output documentation baseline. Only exact bounded updates of established facts retain passed implementation review; source, generated-artifact, test, acceptance-meaning, or verification changes require fresh review. Scribe changes only named outputs and cannot resolve owner decisions or resume implementation.

### Direct UI And Generated-Workflow Drift

Visible UI relevance, stored configuration, or generated artifacts can be mistaken for direct-check authority or source of truth.

Mitigation: direct UI checks remain explicit opt-in and block on incomplete approval or tooling. Source templates, generated workflows, tests, README, compact guidance, and durable docs must be deliberately synchronized; unmanaged generated files are never overwritten.

## Suggested Search Terms And Freshness

Search for remediation bundle, receipt-only recovery, split lifecycle evaluator, relevant-state digest, write-boundary consumption, child provenance, documentation generation, documentation-required, durable run journal, host effect boundary, outstanding-effect restart stop, OpenCode 1.18.5, exact-version compatibility, no-steal lease, stale lease, non-security session, prompt_async, abort uncertainty, gb-task-runner, minimal production control-plane, fresh run, named resume, continuous safety history, live-process ownership, direct-child worker, .gb/forbin, terminal journal deletion, and non-activated branches.

## Evidence

- Current loop contract: src/features/forbin.ts, src/features/forbin-policy.ts, src/features/permissions.ts, src/program.ts, and src/features/agents.ts.
- Remediation and split boundaries: src/commands/forbin-private-bundle-store.ts, src/commands/forbin-remediation-bundle.ts, src/commands/forbin-split-lifecycle.ts, and src/commands/forbin-materialization-bundle.ts.
- TASK-88.1 prototype evidence: src/commands/opencode-worker-host.ts, src/commands/forbin-run-protocol.ts, and src/commands/forbin-run-store.ts; test/opencode-worker-host.test.ts, test/forbin-host-boundary.test.ts, test/forbin-run-protocol.test.ts, and test/forbin-run-store.test.ts. Focused 33/33, check, typecheck, full 544/544, build, diff-check, exact non-model OpenCode 1.18.5 probe, and independent final review passed.
- TASK-88.2 owner-approved production contract (no implementation or cutover) and decision-1, Adopt the minimal production Forbin control-plane contract.
