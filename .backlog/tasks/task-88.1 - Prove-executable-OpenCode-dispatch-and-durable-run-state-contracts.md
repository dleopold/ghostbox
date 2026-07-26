---
id: TASK-88.1
title: Prove executable OpenCode dispatch and durable run-state contracts
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 05:56'
updated_date: '2026-07-26 14:02'
labels:
  - forbin
  - loop
  - architecture
  - reliability
dependencies:
  - TASK-87
references:
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - src/commands/forbin-split-lifecycle.ts
  - src/commands/forbin-materialization-bundle.ts
  - src/commands/forbin-remediation.ts
  - src/commands/forbin-remediation-bundle.ts
  - src/commands/forbin-private-bundle-store.ts
  - src/program.ts
  - 'https://opencode.ai/docs/sdk/'
  - 'https://opencode.ai/docs/server/'
parent_task_id: TASK-88
priority: high
type: spike
ordinal: 112000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Establish the two foundations required before TASK-88 can be decomposed safely: a supported executable host boundary for exactly one fresh role-scoped OpenCode worker, and a versioned durable run-state design proven against current Forbin helpers. Produce executable prototypes and tests rather than a production cutover. Preserve TASK-87 bundle contracts, explicit user authority, serial execution, fail-closed unknown-write handling, and unrelated worktree changes. Do not implement the full queue, split, review, remediation, documentation, or finalization runtime in this spike; use the evidence to define their later dependency-ordered slices.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A compatibility-gated host adapter uses documented OpenCode server or SDK contracts to validate the installed host and requested role before launch, create exactly one fresh role-scoped session, correlate durable operation identity with session and message evidence, observe completion, request cancellation, and reconcile through supported reads after stream or client interruption
- [x] #2 The host proof records launch and acknowledgement boundaries explicitly and treats missing results, unproven cancellation, outstanding write-capable work, host mismatch, stale observations, and ambiguous recovery as fail-closed outcomes that cannot be automatically redispatched
- [x] #3 A versioned typed run, event, effect, and observation model captures immutable ordered roots and effective modes, generation and effect identity, active phase, authorization and write-boundary state, worker lifecycle, retry or no-progress accounting, pauses, cleanup, and terminal outcomes without giving worker output transition authority
- [x] #4 A deterministic reducer and canonical serializer prove that replaying the same accepted events yields byte-identical state and next effects, while duplicate, stale, out-of-order, mismatched, or schema-invalid observations fail closed
- [x] #5 An executable durable-store prototype proves schema validation, atomic persistence, single-controller lease rejection, restart inspection, and conservative handling of an outstanding or write-capable effect without inferring that no write occurred
- [x] #6 The proof maps existing split-lifecycle, materialization, TASK-87 remediation-bundle, recovery-policy, Backlog, and worktree observations into typed future runtime effects without replacing their supported contracts
- [x] #7 Focused tests cover successful launch and reconciliation, cancellation, compatibility and role rejection, deterministic replay, concurrent lease rejection, crash boundaries, stale or duplicate observations, and outstanding-effect restart behavior without requiring live network access in the default suite
- [x] #8 The final evidence identifies supported and unsupported host guarantees, pins an explicit compatibility policy, and proposes reviewable dependency-ordered TASK-88 follow-up subtasks without creating them automatically
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add a narrow OpenCode 1.18.5 host contract using injected Node fetch transport and exact runtime decoders for version or OpenAPI compatibility, agent discovery, fresh session creation, client-chosen message identity, asynchronous prompt submission, status and message reconciliation, and abort request evidence; treat HTTP acknowledgements as observations rather than transition authority, forbid automatic resubmission after uncertain dispatch, and make no SDK dependency or production cutover. 2. Define version-1 canonical run, event, effect, observation, and derived-state contracts plus a pure reducer/replay path. Persist immutable roots and modes, repository/role/session/message identities, phases, authorization and write-boundary state, budgets, pause/cleanup/terminal state, and deterministic next effects; reject unknown fields, versions, sequence gaps, duplicate or stale identities, illegal transitions, and snapshot/replay mismatch. 3. Add an independent private run-store prototype under a task-scoped temporary/default root with schema-validated canonical journal documents, atomic temp-write/fsync/rename/directory-fsync commits, exact revision checks, and exclusive private lease tokens. Do not auto-steal stale leases; restart inspection reports outstanding write-capable effects and stale ownership as blocked or indeterminate without redispatch. Leave TASK-87 bundle-store and helper contracts unchanged. 4. Map existing Backlog/worktree observation, split lifecycle, materialization bundle, remediation bundle, review/documentation/finalization, and recovery-policy boundaries into typed future effect descriptors only; do not implement queue advancement or invoke those effects. 5. Add focused reducer/replay, host-adapter, fake-server or injected-transport, store/concurrency, crash-boundary, stale/duplicate observation, cancellation-race, compatibility/role rejection, and outstanding-effect restart tests. Keep live OpenCode/provider exercise opt-in and isolated; default verification uses no external network or model call. 6. Verify focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check. Record exact supported and unsupported guarantees plus an evidence-based dependency-ordered TASK-88 decomposition proposal without creating more tasks.

7. Review remediation: enforce append-only journal prefixes, one-shot abort intent and restart blocking for every outstanding effect, effect-specific identity validation before blocked observations, strict malformed assistant-error refusal, incrementally bounded HTTP response reads, and a typed recovery-policy boundary mapping; add focused regressions, rerun full verification, then obtain fresh independent re-review.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Slice 1: added a strict version-1 run/event/effect/observation protocol with canonical hashing, contiguous digest-chained replay, pure deterministic next-effect derivation, absorbing/fail-closed transitions, pre-persisted write-capable dispatch intent, indeterminate-dispatch reconciliation without redispatch, and typed future helper boundaries that do not execute queue phases. Coverage classification: add, because the new durable public contract requires direct regression defense. Verified focused protocol tests 6/6, pnpm typecheck, and pnpm check.

Slice 2: added an exact OpenCode 1.18.5 worker-host contract over injected HTTP transport. It validates health/version and one subagent-capable role, creates one fresh parentless directory-bound session, submits one caller-chosen message identity through prompt_async, treats lost dispatch/abort acknowledgements as indeterminate with no automatic repeat, and reconciles through exact session/status/message reads where idle alone is never completion. Added a bounded redirect-refusing Node fetch transport and local HTTP contract coverage. Coverage classification: add. Verified host/protocol tests 14/14, pnpm typecheck, and pnpm check.

Slice 3: added an independent private run-store prototype with exact canonical journal documents, fresh replay and derived-state validation, atomic temp-write/file-fsync/rename/directory-fsync commits, revision conflict checks, symlink-free private roots, digest-bound exclusive lease receipts, and no automatic stale-lease takeover. Restart inspection distinguishes held leases and outstanding write-capable effects; both remain blocked rather than inferred safe. A subprocess crash after durable rename proves the new generation is inspectable while the orphaned lease remains blocking. TASK-87 bundle files were unchanged. Coverage classification: add. Verified all TASK-88.1 focused tests 21/21, pnpm typecheck, and pnpm check.

Slice 4: integrated reducer-derived effects with host evidence through exact repository, role, session, message, run, generation, effect, and payload-digest bindings. Dispatch effects now preallocate their message identity before persistence. Added one end-to-end executable proof that commits every intent before host I/O, loses the prompt acknowledgement, performs no redispatch, reconciles the exact completed message, and leaves an inspectable journal. Strengthened abort authorization/evidence, duplicate observation rejection, contradictory compatibility/session/terminal evidence refusal, and lease-root binding after read-only tester findings; fresh tester recheck found no remaining must-fix issue. Coverage classification: add/update. Focused verification passes 26/26 with pnpm typecheck and pnpm check.

Full implementation validation passes: TASK-88.1 focused tests 26/26, pnpm check, pnpm typecheck, pnpm test 537/537, pnpm build, and git diff --check. A live non-mutating OpenCode 1.18.5 --pure compatibility gate confirmed health version 1.18.5 and exactly one gb-task-runner agent in subagent mode; no live provider/model prompt was issued. Independent implementation review and the opt-in live provider lifecycle decision remain pending before finalization.

Independent review requested changes with six owned must-fix findings: append-only history was not enforced; abort intent could repeat and outstanding abort was not restart-blocking; blocked observations bypassed worker identity checks; malformed assistant.error could become completion; response sizing buffered before enforcement; and the existing recovery-policy boundary lacked a typed mapping. No owner-decision domain or scope expansion is required. TASK-88.1 remains In Progress for bounded remediation and re-review.

Review remediation completed across all six findings. Run-store commits now require every revision to strictly append the byte-identical prior event prefix. Abort authorization is one-shot, abort intent is persisted, and restart inspection blocks every outstanding effect while retaining a stricter write-capable classification. Effect-specific identity/write-boundary checks now precede blocked routing. Host reconciliation rejects malformed present assistant errors, response reads enforce the byte limit incrementally, and the typed future-effect map includes the existing recovery-policy boundary. Added altered/removed/forked history, accepted/indeterminate repeat-abort, abort-crash inspection, blocked identity, malformed error, chunked oversize, and recovery mapping regressions. Focused verification passes 33/33 with pnpm typecheck and pnpm check.

Final review passed with no findings after strict OpenCode 1.18.5 assistant-error union decoding; every prior review key is resolved. Supported guarantees: exact 1.18.5 health and role gate, one fresh parentless directory-bound role session, caller-preallocated message identity, prompt_async and abort acknowledgement capture, exact session/status/message reconciliation, typed run/effect/observation binding, deterministic replay, strict append-only atomic journals, one-controller private leases, and fail-closed restart inspection. Unsupported guarantees retained explicitly: a session is not a security/process boundary; prompt_async and abort are not proven idempotent; abort acknowledgement is not termination; SSE ordering/replay and server-replacement persistence are not guaranteed; stale leases are not auto-stolen; the Linux /proc-anchored prototype is not yet a production retention/fencing policy; no live provider/model prompt was run. Proposed dependency-ordered TASK-88 follow-up slices, not created: (1) productionize the run protocol/store with operator inspection, fencing or explicit stale-lease recovery, retention, and full typed phase contracts [parent AC #2-#4,#9]; (2) add the runtime-owned host effect executor and real disposable OpenCode lifecycle contract harness [#1,#4]; (3) add fresh Backlog/Git observation and deterministic ordered-root/dependency/parent-fan-in queue compilation [#5,#8]; (4) integrate bounded split revision/materialization as a journaled saga reusing current helpers [#6,#9]; (5) integrate review, TASK-87 remediation receipts, documentation routing, and finalization phases [#7,#8]; (6) add read-only legacy shadow comparison, one-authority cutover, compatibility, and no-journal-downgrade rollback policy [#10]; (7) complete the crash/concurrency/dirty-worktree/end-to-end matrix and synchronize source templates, generated artifacts, README, compact guidance, and durable context [#11,#12]. Each slice depends on the prior foundation; split and finalization integration remain separate review boundaries.

Final documentation gate completed: the single bounded fresh Scribe handoff updated and primary Forbin reread doc-3 and doc-4 only. They now record the executable-controller foundation as prototype-only, preserve visible prompt-controller authority until cutover, and capture exact 1.18.5 compatibility, intent-before-I/O, outstanding-effect restart stops, append-only journal/no-steal lease rules, non-security session scope, unsupported live-provider/SSE/server-replacement/fencing guarantees, and source/test evidence. Post-documentation git diff --check passed. Documentation drift: no remaining durable drift; source/generated/README/AGENTS remain intentionally unchanged because there is no production wiring or cutover. Recommend milestone-level /map-repo after the full TASK-88 controller sequence, not after this foundation spike.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Proved the executable Forbin foundation without production cutover: an exact OpenCode 1.18.5 role/session/message host boundary with non-idempotent dispatch/abort reconciliation; a strict typed event/effect/observation protocol with deterministic byte-identical replay; and a private atomic append-only journal with exclusive no-steal leases and fail-closed restart inspection. Added 33 focused regressions including one end-to-end lost-acknowledgement lifecycle and subprocess crash injection, resolved all independent review findings, and passed final review. Verified pnpm check, pnpm typecheck, full tests 544/544, pnpm build, git diff --check, and a live non-model health/role probe. Synchronized doc-3/doc-4 and recorded seven dependency-ordered TASK-88 follow-up slices without creating them. No live provider prompt or production controller wiring was performed. Documentation drift: none remains; recommend milestone-level /map-repo after TASK-88 completes.
<!-- SECTION:FINAL_SUMMARY:END -->
