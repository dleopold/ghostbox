---
id: doc-4
title: Ghostbox Glossary and Risks
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-28 04:25'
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
- forbin: single-task-by-default Backlog execution orchestrator and Chat-facing intent/owner-decision transport. In requested loop mode, production-v2, through the sole foreground gb loop execute --input <exact-v1-json> route, is the sole serial loop-transition authority.
- Pre-queue boundary: trigger recognition, ordered-chain validation, entry authorization, and root-order normalization. It is non-recoverable: loop mode never retries interpretation, repairs malformed input, reorders explicit roots, or derives authority from ambiguity.
- Recovery disposition: exactly one outcome for every non-done loop transition: generation-keyed bounded automatic recovery, visible pause/resume, named-owner deferral, or terminal stop.
- Split-lifecycle evaluator: pure loop gate that reports a current action, relevant-state digest, write-authorization consumption, deterministic child provenance, and machine-readable issues; it has no Backlog I/O, semantic interpretation, approval, or write authority.
- Relevant-state digest: canonical digest of only the split parent, lineage, prerequisites, generated children, and downstream dependency barriers. It deliberately excludes unrelated active tasks; a changed digest is stale and fail-closed.
- Write-boundary consumption: materialization authorization is consumed only when the write boundary is crossed. Pre-write failures leave it available; partial, conflicting, and mismatched writes remain terminal and cannot be automatically retried.
- Canonical remediation or materialization bundle: private canonical bytes binding exact evaluator or lifecycle input, result, identity, authorization, and derived plan. A worker receives only its opaque digest-bound receipt and cannot reconstruct semantics from prompt text.
- Receipt-only recovery: one unchanged no-write recovery may resend only the same retained receipt. It cannot create a replacement receipt, reconstruct semantics, renew authorization, or cross the write boundary.
- Generation-keyed automatic recovery: side-effect-free or exactly bounded mechanical action tied to material input generation; unchanged input cannot repeat it or hide oscillation/no progress.
- documentation-required: finalization transition after passed review or legitimate bypass and before finalize-task; it pauses the same task while fresh bounded durable documentation is updated.
- Durable run journal, host effect boundary, outstanding-effect restart stop, bounded compatibility policy, and no-steal lease: TASK-88.1 prototype evidence only; TASK-88.12.5 supplies bounded compatibility evidence. The no-steal lease rule is prototype-only and does not govern production ownership. The owner-selected >=1.18.5 <1.19.0 range includes 1.18.7 but is necessary, never sufficient: fresh health/version, the gb-task-runner role, endpoint and response-shape, staged lifecycle, and durable-attestation checks must pass. No upstream SemVer or server-API guarantee is assumed; prior exact-policy evidence is stale, and real 1.18.7 model/server behavior is unproven without separately authorized live evidence. Intent is recorded before I/O, acknowledgements are uncertain, outstanding effects block restart, and prototype leases are never auto-stolen.
- Session limitation: a fresh OpenCode session supplies role, repository, message, and lifecycle correlation; it is not a security or process-isolation boundary.
- Production-v2 controller: the authority for future fresh and named-resume loop runs only through the single foreground gb loop execute --input <exact-v1-json> route. Its version-1 input explicitly carries a credential-free OpenCode base URL, exact current parent-session identity, and one typed request; missing or ambiguous identity blocks without ambient discovery. Prompt Forbin remains Chat-facing intent and owner-decision transport only, with no loop-transition, worker-dispatch, journal-import, fallback, takeover, or second-writer authority.
- Production-v2 shadow: a separate implemented replay-only inspection surface that reports proposal, blocked, or unsupported evidence with comparison not performed. It has no worker dispatch, journal/Backlog/Git mutation, authorization consumption, transition authority, or prompt-controller parity-comparison authority.
- Sealed-v1 comparison: gb loop runs compare --input <exact-v1-json> rereads authoritative Backlog, Git, runtime, and compatibility evidence twice, rejects changed or mismatched observations, and produces only an authority-free 12-domain semantic comparison. It emits no consumable effect or synthetic authorization, session, ownership, start, or resume evidence. Exit 0 proves only exact parity or one exactly bound owner-approved intentional difference; stale, ambiguous, divergent, unsupported, and refused outcomes exit 1. Its positive owner-review-may-be-requested recommendation is not readiness, approval, eligibility, activation, or authority.
- Read-only run evidence and exits: gb loop runs list, show, and validate provide versioned inspection, integrity, and recovery evidence; gb loop runs shadow <run-id> provides separate replay-only proposal, blocked, or unsupported evidence with comparison not performed. Exit 0 means list readable, show found, validation fully valid, preview eligible, cleanup proven, or shadow proposal respectively. Malformed, unavailable, invalid, ineligible, stale, blocked, unsupported, or refused outcomes exit 1; preview-delete and delete aliases are identical. None changes journal or controller state.
- Fresh cleanup preview: exact-repository, exact-run, inventory/reference-bound eligibility evidence. cleanup accepts only its fresh eligible preview, verifies ownership, and proves post-delete absence.
- Typed cross-run relationship: journal-native digest-bound depends-on or supersedes evidence with safe, bounded, non-self, unique persisted identities. depends-on retains its target; supersedes retains its predecessor unless its exact successor is terminal done and reconciled. An absent, active, failed, or otherwise non-qualifying successor retains the blocked predecessor; only an exact qualifying successor permits deletion if that predecessor is otherwise eligible. Neither relationship is inferred from task, path, or arbitrary JSON similarity.
- Fresh run: a production invocation that creates a new run and journal, compiles current in-scope work from current Backlog state, and treats prior journals as reference-only continuous safety history rather than importing their graph.
- Named resume: explicit continuation of one recorded production run. It preserves identity, roots, modes, contract version, and effect record, may refresh only pending untouched structure, and never permits replay or reinterpretation of completed, partial, or uncertain effects.
- Continuous safety history: prior journals consulted before relevant write boundaries for unresolved or potentially overlapping task, Backlog, or Git effects. Proven unrelated history does not block; ambiguity or possible overlap stops the relevant work for reconciliation.
- Live-process ownership: production-exclusive repository control, not a TASK-88.1 lease, held only by the active foreground controller process and released by operating-system exit, crash, or termination. Sessions, workers, journals, and stale markers cannot retain it.
- Production safety ledger: implemented private runtime control under untracked repository-root .gb/forbin/: append-only journals commit intent before external I/O, detect corrupt/incomplete/reordered records, and append recovery dispositions without rewriting history. It supports the limited future-run controller authority above. Recovery is fail-closed: no prompt fallback, takeover, journal import/merge, automatic resume, or runtime-journal-to-chat conversion is available. Compatibility is the owner-selected bounded policy, never an upstream guarantee or sufficiency claim; an owner-approved rollback applies only to future runs.

## Risk Register

### Shared Worktree And Controller Authority

Existing or concurrent changes can be mistaken for assigned task output, and broad ownership claims can authorize overwriting another change.

Mitigation: requested loops preserve unrelated changes; workers report exact changed paths; stop on concrete overlap or conflict. No controller or worker gains reset, stash, clean, revert, overwrite, commit, push, history-rewrite, or implicit-checkpoint authority.

### Recovery, Remediation, And Split Authority

Invisible retries, semantic reinterpretation, scope or acceptance-criterion changes, unclear handoffs, and partial or unknown writes can turn a safety stop into autonomous planning.

Mitigation: each non-done transition has one explicit disposition; automatic action is generation-bound and cannot repeat unchanged input. Canonical receipt evaluation verifies private ownership, identity, digests, and derived evidence. Only the same retained receipt can recover once with unchanged no-write evidence. Split freshness uses the relevant-state digest; authorization is consumed only at the write boundary. Stale or missing evidence, ambiguity, owner decisions, partial/conflicting/mismatched or unknown writes, repeated/equivalent failures, no progress, regression, and exhausted budgets remain non-healable stops.

### Host, Production-v2 Authority, Shadow, Comparison, And Retention

A host acknowledgement can be lost after an effect begins; treating an acknowledgement as idempotent, auto-stealing a stale prototype lease, treating bounded-range membership as compatibility sufficiency, or treating a session as isolation can duplicate or misattribute work. OpenCode supplies no assumed upstream SemVer or server-API compatibility guarantee: the owner-selected >=1.18.5 <1.19.0 range includes 1.18.7 but leaves residual semantic-drift risk, makes prior exact-policy evidence stale, and does not prove real 1.18.7 model/server behavior without separate live authorization. Treating the foreground production-v2 route as authorization for a daemon, fallback, takeover, or a broader controller surface would exceed the limited future-run cutover. Treating shadow or sealed comparison as a second transition authority can silently transfer or duplicate authority. Retention can erase safety history if a stale preview, foreign ownership, active/uncertain run, inferred reference, unresolved dependency, unsafe relationship identity, or incomplete supersession is accepted.

Mitigation: production-v2 accepts only gb loop execute --input <exact-v1-json> for future fresh or named-resume runs. Its input must carry the credential-free base URL and exact current parent-session identity; there is no ambient discovery. Dispatch requires bounded membership plus fresh health/version, gb-task-runner role, endpoint/response-shape, staged lifecycle, and durable-attestation checks; unavailable, stale, changed, mismatched, malformed, or unsupported evidence fails closed. Prompt Forbin has no loop-transition, worker-dispatch, journal-import, fallback, takeover, or second-writer authority. Shadow is replay-only and reports proposal, blocked, or unsupported evidence with comparison not performed. Compare accepts only one exact sealed v1 input, double-rereads authoritative evidence, and derives an authority-free 12-domain semantic comparison; it never emits authority, effects, or synthetic authorization/session/start/resume evidence. Only exact parity or one exactly bound owner-approved intentional difference exits 0; all malformed, stale, ambiguous, divergent, unsupported, or refused results exit 1. Its positive recommendation only permits an owner prerequisite review request and is not readiness. Cleanup is exact-run only: it consumes a fresh inventory/reference-bound preview, verifies ownership and absence, and refuses corrupt, stale, referenced, mismatched, active, unsuperseded blocked, uncertain, unreconciled, or ownership-conflicted journals. Only safe, bounded, non-self, unique persisted digest-bound relationships count: depends-on retains its target; supersedes releases an otherwise eligible blocked predecessor only after its exact successor is terminal done and reconciled, while absent, active, failed, or otherwise non-qualifying successors retain it and the qualifying successor retains predecessor identity/digest. There is no auto-pruning, relationship inference, prompt fallback, takeover, journal import/merge, cross-machine recovery, or runtime-journal-to-chat conversion. Any owner-approved rollback remains future-run-only.

### Non-Activated Production Branches

Treating the limited future-run production route as approval for a daemon, controller-owned server, parallel/multiple writers, failover, distributed lease/fencing/heartbeat, automatic takeover/resume/pruning, prompt fallback, journal merge, remote recovery, telemetry, or duplicated authority would introduce unreviewed split-brain, retention, and recovery risks.

Mitigation: these branches remain non-activated. Any implementation need for one returns to owner decision; current production authority does not imply one.

### Generation-Bound Documentation Authority

Stale documentation evidence can route obsolete work or permit a documentation change to masquerade as unchanged implementation evidence.

Mitigation: bind each classification and proposal to implementation state and verification, fresh task reread, dependency snapshot, and named-output documentation baseline. Only exact bounded updates of established facts retain passed implementation review; source, generated-artifact, test, acceptance-meaning, or verification changes require fresh review. Scribe changes only named outputs and cannot resolve owner decisions or resume implementation.

### Direct UI And Generated-Workflow Drift

Visible UI relevance, stored configuration, or generated artifacts can be mistaken for direct-check authority or source of truth.

Mitigation: direct UI checks remain explicit opt-in and block on incomplete approval or tooling. Source templates, generated workflows, tests, README, compact guidance, and durable docs must be deliberately synchronized; unmanaged generated files are never overwritten.

## Suggested Search Terms And Freshness

Search for remediation bundle, receipt-only recovery, split lifecycle evaluator, relevant-state digest, write-boundary consumption, documentation-required, TASK-88.1 prototype, production-v2 controller, gb loop execute, credential-free base URL, parent-session identity, production-v2 shadow, sealed-v1 comparison, authority-free 12-domain comparison, owner-review-may-be-requested, 0/1 exits, bounded OpenCode compatibility, necessary-not-sufficient compatibility, stale policy attestation, semantic-drift risk, future-run-only rollback, safe relationship identity, terminal reconciled successor, and .gb/forbin.

## Evidence

- Current loop contract: src/features/forbin.ts, src/features/forbin-policy.ts, src/features/permissions.ts, src/program.ts, and src/features/agents.ts.
- TASK-88.1 prototype and TASK-88.12.5 bounded compatibility evidence: src/commands/opencode-production-compatibility.ts, src/commands/opencode-worker-host.ts, src/commands/opencode-production-worker-host.ts, src/commands/forbin-run-protocol.ts, and src/commands/forbin-run-store.ts; test/opencode-production-compatibility.test.ts, test/opencode-worker-host.test.ts, test/opencode-production-worker-host.test.ts, test/forbin-host-boundary.test.ts, test/forbin-run-protocol.test.ts, and test/forbin-run-store.test.ts. Deterministic coverage includes 1.18.5 and 1.18.7, and prior exact-policy attestations fail stale. Relevant functional suites, forbin templates (54/54), pnpm check across 82 files, and pnpm typecheck passed. No live OpenCode/model/server exercise ran; real 1.18.7 model/server semantics remain unproven.
- Production-v2 cutover route, retained read-only shadow/comparison, crash-evidence, and retention controls: TASK-88.13; src/program.ts, src/commands/forbin-production-controller.ts, src/commands/forbin-shadow-comparison.ts, src/commands/forbin-shadow-integration.ts, src/commands/forbin-cutover-evidence.ts, src/commands/forbin-run-store.ts, src/features/forbin.ts, src/features/forbin-policy.ts, .opencode/agent/forbin.md, .opencode/command/loop.md, and .opencode/skills/gb-forbin-loop/SKILL.md; test/forbin-production-controller.test.ts, test/forbin-production-run-controls.test.ts, test/forbin-shadow-comparison.test.ts, test/forbin-shadow-integration.test.ts, test/forbin-cutover-evidence.test.ts, and test/init.test.ts. Focused verification passed 276/276; pnpm check, pnpm typecheck, pnpm build, full pnpm test 754/754, and git diff --check passed. No workspace production journal or live model/session execution was created.
- Owner-approved boundary: decision-1, Adopt the minimal production Forbin control-plane contract, remains accepted and unchanged.
