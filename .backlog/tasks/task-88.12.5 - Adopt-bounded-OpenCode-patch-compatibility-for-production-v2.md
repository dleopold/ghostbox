---
id: TASK-88.12.5
title: Adopt bounded OpenCode patch compatibility for production-v2
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 22:00'
updated_date: '2026-07-27 22:33'
labels:
  - forbin
  - loop
  - controller
  - compatibility
dependencies:
  - TASK-88.12.3
references:
  - src/commands/opencode-production-worker-host.ts
  - src/commands/opencode-worker-host.ts
  - src/commands/forbin-shadow-integration.ts
  - src/commands/forbin-cutover-evidence.ts
  - test/opencode-production-worker-host.test.ts
  - test/forbin-shadow-integration.test.ts
  - test/forbin-cutover-evidence.test.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88.12
priority: high
type: task
ordinal: 138000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implement and verify the owner-selected production-v2 compatibility correction discovered during TASK-88.12.4 review: replace the current single tested-version gate with the bounded OpenCode release policy >=1.18.5 <1.19.0, including installed release 1.18.7, while retaining mandatory fail-closed compatibility evidence. OpenCode publishes no SemVer/API compatibility promise, so range membership is necessary but never sufficient: required health/version, gb-task-runner role, endpoint/response-shape, lifecycle, and durable-attestation checks must still pass, and any malformed, unavailable, stale, mismatched, or unsupported evidence blocks before worker dispatch. Preserve decision-1 authority, non-cutover routing, exact journal recovery, retention, and owner-only future-run rollback. Do not activate production-v2, weaken uncertainty handling, add capability-only acceptance, perform a live model/server exercise without separate current-user authorization, create a cutover task, or infer cutover approval. After implementation, refresh comparison/crash evidence and return TASK-88.12.4 to the remaining visible cutover-task-creation decision.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The production host compatibility policy accepts OpenCode releases >=1.18.5 and <1.19.0 only when every required compatibility check passes, including deterministic acceptance coverage for 1.18.5 and 1.18.7 and rejection coverage below the lower bound, at 1.19.0 or above, and for malformed versions
- [x] #2 Range membership alone grants nothing: fresh non-mutating health/version, required gb-task-runner role, endpoint and response-shape, lifecycle-contract, and durable-attestation evidence is validated before dispatch, with unavailable, stale, changed, mismatched, or unsupported evidence failing closed
- [x] #3 Compatibility results remain identity- and generation-bound, cannot dispatch, select transitions, consume authorization, write Backlog/Git/journals, approve rollback, or authorize cutover, and preserve outstanding-effect and uncertain-acknowledgement recovery stops
- [x] #4 Read-only shadow comparison and the cutover evidence package bind the revised compatibility policy exactly, reject stale prior-policy evidence, and retain all unsupported live host/model, platform, reboot, cross-machine, and semantic-drift guarantees
- [x] #5 Source templates, generated OpenCode artifacts, README, compact AGENTS guidance, doc-3, and doc-4 consistently describe the bounded range as a fail-closed owner-selected policy rather than an upstream compatibility guarantee
- [x] #6 Focused compatibility, host, controller, shadow, crash-evidence, and synchronization tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass; any separately authorized live OpenCode 1.18.7 exercise is reported as optional distinct evidence
- [x] #7 Finalization records the corrected compatibility evidence and residual semantic-drift risk, preserves future-run-only rollback, performs no cutover action, and returns TASK-88.12.4 to the still-unanswered separate cutover-task-creation owner decision
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add one pure shared OpenCode production compatibility policy module with a canonical immutable descriptor for >=1.18.5 <1.19.0, a stable policy digest, and a strict canonical numeric major.minor.patch parser/evaluator that rejects whitespace, prefixes, prerelease/build metadata, missing/extra segments, leading-zero ambiguity, and unsafe components. 2. Replace duplicate exact-version checks in both legacy and production worker hosts with the shared evaluator while preserving all existing health, role, endpoint/shape, session parent/child, message, abort, uncertainty, and at-most-once checks. Bind the policy descriptor/digest into compatibility evidence and the production attestation so prior exact-policy evidence becomes stale and fails before session creation or dispatch without migration. 3. Add focused policy and host regression coverage for accepted 1.18.5/1.18.7, rejected lower/1.19+/malformed versions, missing or changed role/health/shapes, altered policy attestation, stale digest, and zero prompt_async/session creation on pre-dispatch incompatibility; parameterize deterministic lifecycle coverage where bounded. 4. Add the same descriptor/digest to authority-free shadow compatibility evidence and the cutover catalog identity/result so sealed prior-policy observations and catalog digests fail closed. Preserve comparison-policy meaning, schema/protocol versions, all false authority fields, caller-supplied evidence limits, and unsupported live/model/platform/reboot/cross-machine guarantees. 5. Synchronize exact owner-selected wording in source templates, generated Forbin artifacts, README, and init assertions: range membership is necessary but insufficient, OpenCode provides no relied-upon SemVer/API guarantee, strict staged checks remain mandatory, and live 1.18.7 semantics remain unproven without separate authorization. 6. Run focused policy/host/controller/shadow/evidence/synchronization tests and preliminary check/typecheck; then route established durable-doc-drift and managed-agents-drift through one bounded Scribe handoff for AGENTS.md, doc-3, and doc-4 and reread all outputs. 7. Run the consolidated crash/host matrix, pnpm check, pnpm typecheck, full pnpm test, pnpm build, and git diff --check; finalize with corrected evidence, explicit semantic-drift limitations, future-run-only rollback unchanged, no cutover action, and TASK-88.12.4 still awaiting decision 3.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready after read-only scout and high-risk Oracle critique. Although compatibility crosses host, evidence, and documentation surfaces, it is one atomic policy correction; splitting would temporarily permit host/evidence drift. AC2 is interpreted consistently with AC6 as deterministic strict contract/probe validation plus existing staged runtime checks before prompt_async, not proof of real OpenCode 1.18.7 behavior. Real live/model/server semantics remain unsupported absent separate current-user authorization. Coverage classification: add/update for one pure parser/policy suite, both host adapters and tests, production attestation stale-policy defense, shadow/cutover policy binding, and synchronization assertions; retain protocol/journal schema versions, lifecycle/uncertainty logic, controller routing, rollback, decision-1, storage, and authority boundaries. Prior exact-policy attestations intentionally become stale and stop; no migration or journal rewrite is allowed. No live exercise is requested or planned.

Implemented the compatibility/evidence slice. Added pure src/commands/opencode-production-compatibility.ts with immutable version-1 policy identity, stable digest, strict canonical release parser, and owner-selected >=1.18.5 <1.19.0 bounds without a SemVer sufficiency claim. Both host adapters now use the shared evaluator; compatibility evidence and production attestations include the exact policy identity/digest, so prior exact-policy digests fail stale without migration. Existing role, endpoint/shape, session parent/child, message, abort, uncertainty, and at-most-once checks are retained. Shadow compatibility snapshots and the cutover catalog/package now bind the same policy; live 1.18.7 semantics and upstream compatibility guarantees remain explicit residual risks. Added direct parser/policy tests, 1.18.5/1.18.7 deterministic lifecycle coverage, below/upper/malformed rejection, prior-policy stale-attestation defense, and evidence assertions. Source templates, regenerated Forbin artifacts, README, and init assertions now state range-membership-insufficient fail-closed semantics. No live OpenCode/model/server exercise ran. Preliminary relevant suites passed except a one-line managed-template budget regression; after two failure rounds Oracle required compact same-line guidance rather than raising budgets or blurring Markdown boundaries. Corrected source and regenerated safely with pnpm dev init forbin; forbin template suite now passes 54/54 and pnpm check passes across 82 files. The two earlier pnpm dev -- init forms failed before writes because their separator was forwarded; no partial generated write occurred.

Final objective verification: focused policy/host/controller/protocol/shadow/evidence/init suites passed 364/364 across 10 files; consolidated Forbin/host crash matrix passed 423/423 across 22 files; full pnpm test passed 742/742 across 30 files; pnpm check passed across 82 files; pnpm typecheck passed; pnpm build produced ESM and declarations; git diff --check passed. Bounded Scribe handoff updated only AGENTS.md, doc-3, and doc-4; primary reread confirmed exact synchronization with source/generated/README facts. Acceptance evidence: canonical parser accepts 1.18.5 and 1.18.7 and rejects lower, 1.19.0+, noncanonical, malformed, prerelease/build, leading-zero, and unsafe-component forms; both adapters require health/version and exact role evidence; production tests stage strict parent/child lifecycle on both accepted versions and preserve endpoint/response/message/abort refusal coverage; attestation identity includes the policy and rejects old exact-policy digests as host.compatibility-stale before child I/O; shadow observations and cutover catalog/package include the policy descriptor/digest and stale sealed/catalog identities fail closed; every mutation/authority/cutover/rollback flag remains false. Documentation impact fulfilled as source-generated-sync, durable-doc-drift, and managed-agents-drift; no durable-decision-drift because decision-1 and future-run-only rollback remain unchanged. No live OpenCode/model/server exercise, cutover, routing, fallback, journal migration, authority handoff, or cutover-task creation occurred. Residual risk: OpenCode offers no relied-upon SemVer/server-API guarantee, deterministic fake/disposable-host evidence cannot prove real 1.18.7 semantics, and range membership remains necessary but insufficient. TASK-88.12.4 remains In Progress and its final cutover-task-creation decision remains unanswered until this task is finalized Done and freshly reread.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Replaced duplicate exact-1.18.5 host gates with one immutable, digest-bound OpenCode production compatibility policy for canonical >=1.18.5 <1.19.0 releases. Both legacy and production adapters accept deterministically tested 1.18.5/1.18.7 only alongside mandatory health/version, role, endpoint/shape, staged lifecycle, and attestation checks; old exact-policy attestations fail stale before child I/O. Shadow observations and the crash/cutover catalog bind the same policy without gaining authority. Added strict parser, boundary/malformed, 1.18.7 lifecycle, stale-policy, no-authority, and synchronization regressions. Synchronized source/generated Forbin artifacts, README, AGENTS.md, doc-3, and doc-4 while preserving decision-1 and future-run-only rollback. Verified focused 364/364, consolidated matrix 423/423, full suite 742/742, check, typecheck, build, and diff-check. No live exercise or cutover action occurred; real 1.18.7 semantics remain unproven because upstream provides no relied-upon SemVer/server-API guarantee. TASK-88.12.4 remains ready for a fresh reread and its still-unanswered cutover-task-creation decision.
<!-- SECTION:FINAL_SUMMARY:END -->
