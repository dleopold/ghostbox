---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-28 04:24'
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

Forbin is single-task by default. Prompt Forbin remains the Chat-facing intent and owner-decision transport. In requested loop mode, production-v2, through the sole foreground gb loop execute --input <exact-v1-json> route, is the sole serial loop-transition authority. It accepts only explicit loop authority and preserves unrelated worktree changes without reset, stash, clean, revert, overwrite, ownership claims, or implicit commits. Every non-done transition has one disposition: generation-keyed bounded automatic recovery, visible pause/resume, named-owner deferral, or terminal stop. Automatic work is side-effect-free or exactly bounded and cannot repeat on unchanged material input.

The controller has no implementation, Backlog-write, commit, or push authority. Retained hard stops include worktree overlap, destructive or unsafe operations, failed verification, unsatisfied dependencies, owner decisions, ambiguous or expanded scope, incomplete required UI tooling, partial or mismatched Backlog writes, exhausted budgets, and unavailable ownership. Correction-plus-resume is one named Done corrective task followed by one same-root-session continuation after fresh roots, dependency closure, statuses, relationships, approvals, and option rereads; first transition consumption never grants retry or restart authority.

Machine-bound remediation and materialization retain canonical private bytes and give workers only opaque receipts. Fresh receipt evaluation verifies ownership, identity, digests, and derived evidence; acknowledgement gates cleanup. One unchanged no-write recovery may resend only the same receipt. Prompt reconstruction, replacement bundles, stale or mismatched evidence, writes, owner decisions, or unsafe evidence remain terminal. The split-lifecycle evaluator is read-only and fail-closed on its relevant-state digest; materialization consumes authority only at its write boundary and never retries partial, conflicting, or mismatched writes.

## Executable Controller: Production-v2 Authority and Read-only Inspection

TASK-88.1 is prototype evidence: it established host, typed-journal, and replay boundaries but did not itself wire production authority. For future fresh starts and named resumes, production-v2 is authoritative only through the single foreground gb loop execute --input <exact-v1-json> route. The version-1 input carries a credential-free OpenCode base URL, exact current parent-session identity, and one typed fresh or named-resume request; missing or ambiguous runtime identity blocks without ambient discovery. Prompt Forbin remains the Chat-facing intent and owner-decision transport, not a loop-transition, worker-dispatch, journal-import, fallback, takeover, or second-writer authority. Ordinary single-task Forbin is unchanged.

The prototype and production hosts use the owner-selected OpenCode range >=1.18.5 <1.19.0, including 1.18.7, as a necessary but insufficient eligibility condition. Every dispatch still requires fresh health/version, the gb-task-runner role, endpoint and response-shape validation, staged lifecycle checks, and durable-attestation evidence; unavailable, stale, changed, mismatched, malformed, or unsupported evidence fails closed. No upstream SemVer or server-API compatibility guarantee is assumed. Earlier exact-1.18.5 policy evidence is stale, and real 1.18.7 model/server behavior remains unproven without separately authorized live evidence. Effect intent is recorded before I/O, exact session, status, and message reads reconcile it, and prompt_async and abort remain uncertain non-idempotent boundaries. Lost acknowledgement, cancellation, stale observation, host mismatch, ambiguity, or restart never permits automatic redispatch. The TASK-88.1 prototype append-only store uses an exclusive no-steal lease; its lease rule does not govern production ownership. Production repository ownership is live-process-only and releases when the foreground controller exits or crashes. A session is correlation and lifecycle evidence, not a security or process boundary.

Production-v2 retains one private untracked append-only journal per run under .gb/forbin/. A foreground controller can own one repository and one write-capable worker/effect at a time; process exit releases ownership but never resolves uncertainty. A fresh run compiles current Backlog work; a named resume preserves its recorded identity, roots, modes, contract version, and effects. Prior journals are continuous safety history for relevant writes, never imported state. Recovery remains fail-closed: no prompt fallback, takeover, journal import or merge, automatic resume, or runtime-journal-to-chat conversion is available.

gb loop runs list, show, and validate, plus gb loop runs shadow <run-id>, are read-only evidence surfaces. Shadow is replay-only: it reports proposal, blocked, or unsupported evidence with comparison not performed and has no dispatch, write, authorization-consumption, transition, or prompt-controller parity-comparison authority. gb loop runs compare --input <exact-v1-json> is a separate sealed-input, read-only comparison surface. It rereads authoritative Backlog, Git, runtime, and compatibility evidence twice, requires byte-stable observations matching the sealed input, and derives only an authority-free 12-domain semantic proposal. Compare never emits a consumable effect or synthetic authorization, session, ownership, start, or resume event. Exit 0 means exact parity or one exactly bound owner-approved intentional difference; malformed, unavailable, invalid, ineligible, stale, blocked, ambiguous, divergent, unsupported, or otherwise refused outcomes exit 1. A successful comparison is neither transition authority nor activation, readiness, compatibility approval, rollback approval, or authorization. owner-review-may-be-requested only permits requesting the owner prerequisite review; it is not readiness.

Each other run operation emits one versioned machine-readable result. Exit 0 means list readable, show found, validation fully valid, preview eligible, cleanup proven, or shadow proposal respectively; malformed, unavailable, invalid, ineligible, stale, blocked, unsupported, or refused outcomes exit 1. The preview-delete and delete compatibility aliases have identical semantics and exits. The bounded compatibility policy grants no authority, readiness, or cutover eligibility; any owner-approved rollback applies only to future runs and never converts a runtime journal into prompt state.

Retention is explicit and single-run only. preview-cleanup binds a complete fresh validated inventory and exact repository/run identities. cleanup consumes only that fresh eligible preview, proves ownership and post-delete absence, and deletes only a terminal, reconciled, unreferenced journal. It refuses active, unsuperseded blocked, uncertain, corrupt, stale, referenced, identity-mismatched, or ownership-conflicted runs. Typed digest-bound relationship identities are persisted, safe, bounded, non-self, and unique. depends-on retains its target. supersedes retains its predecessor until the exact successor is terminal done and reconciled; absent, active, failed, or otherwise non-qualifying successors retain the blocked predecessor. Only then may an otherwise eligible predecessor be deleted while the successor retains predecessor identity and digest. Relationships are never inferred from tasks, paths, or arbitrary JSON.

Non-activated branches are controller-managed/per-run servers, daemons or schedulers, multiple controllers or parallel writers, distributed leases/heartbeats/fencing/failover, automatic takeover/resume/pruning/session deletion, prompt fallback, journal import/merge, remote backup/cross-machine recovery, dashboards/telemetry, and duplicated chat/Backlog/Git state. Any need for one returns to an owner decision.

## Documentation Handoffs

Documentation impact is source-generated-sync, durable-doc-drift, durable-decision-drift, managed-agents-drift, or no-durable-drift. Every final-phase proposal binds implementation state and verification, fresh task reread, dependency snapshot, documentation baseline, classification, and exact outputs. Only exact bounded updates of established facts retain passed implementation review; Scribe cannot resolve owner decisions or resume implementation. Re-read affected outputs before finalization.

## Other Workflow Constraints

Scribe curates compact non-derivable durable context. Direct UI checks are explicit opt-in only; missing or incompatible tooling blocks without repair. map-repo is the sole durable-context refresh. Repo maps and architecture docs are explicit-request-only. Model defaults live in .opencode/opencode.json; persistent changes require an OpenCode restart.

## Suggested Search Terms And Freshness

Search for bounded recovery disposition, canonical handoff custody, remediation receipt, split lifecycle evaluator, relevant-state digest, write-boundary consumption, documentation-required, TASK-88.1 prototype, production-v2 controller, gb loop execute, credential-free base URL, parent-session identity, sealed-v1 comparison, authority-free 12-domain comparison, owner-review-may-be-requested, preview-cleanup, 0/1 exits, bounded OpenCode compatibility, necessary-not-sufficient compatibility, stale policy attestation, semantic-drift risk, future-run-only rollback, safe relationship identity, reconciled supersedes, and .gb/forbin.

## Evidence

- Current loop contract: src/features/forbin.ts, src/features/forbin-policy.ts, src/features/permissions.ts, src/program.ts, and src/features/agents.ts.
- Prototype and bounded host compatibility evidence: src/commands/opencode-production-compatibility.ts, src/commands/opencode-worker-host.ts, src/commands/opencode-production-worker-host.ts, src/commands/forbin-run-protocol.ts, and src/commands/forbin-run-store.ts; test/opencode-production-compatibility.test.ts, test/opencode-worker-host.test.ts, test/opencode-production-worker-host.test.ts, test/forbin-host-boundary.test.ts, test/forbin-run-protocol.test.ts, and test/forbin-run-store.test.ts. Deterministic coverage includes 1.18.5 and 1.18.7; stale exact-policy evidence is rejected. Relevant functional suites, forbin templates (54/54), pnpm check across 82 files, and pnpm typecheck passed. No live OpenCode/model/server exercise ran; those results do not establish real 1.18.7 semantics.
- Production-v2 cutover route, retained read-only shadow/comparison, and retention controls: TASK-88.13; src/program.ts, src/commands/forbin-production-controller.ts, src/commands/forbin-shadow-comparison.ts, src/commands/forbin-shadow-integration.ts, src/commands/forbin-cutover-evidence.ts, src/commands/forbin-run-store.ts, src/features/forbin.ts, src/features/forbin-policy.ts, .opencode/agent/forbin.md, .opencode/command/loop.md, and .opencode/skills/gb-forbin-loop/SKILL.md; test/forbin-production-controller.test.ts, test/forbin-production-run-controls.test.ts, test/forbin-shadow-comparison.test.ts, test/forbin-shadow-integration.test.ts, test/forbin-cutover-evidence.test.ts, and test/init.test.ts. Focused verification passed 276/276; pnpm check, pnpm typecheck, pnpm build, full pnpm test 754/754, and git diff --check passed. No workspace production journal or live model/session execution was created.
- Owner-approved boundary: decision-1, Adopt the minimal production Forbin control-plane contract, remains accepted and unchanged.
