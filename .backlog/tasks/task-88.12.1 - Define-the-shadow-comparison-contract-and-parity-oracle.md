---
id: TASK-88.12.1
title: Define the shadow comparison contract and parity oracle
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 19:18'
updated_date: '2026-07-27 19:49'
labels:
  - forbin
  - loop
  - controller
  - shadow
dependencies: []
references:
  - src/commands/forbin-production-controller.ts
  - src/commands/forbin-production-run-protocol.ts
  - test/forbin-production-run-controls.test.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88.12
priority: high
type: task
ordinal: 134000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Define the versioned, normalized input and pure comparison semantics that let the read-only production-v2 shadow compare one explicit legacy prompt-controller proposal with one executable-controller proposal over the same owner request and fresh authoritative observations. The oracle must classify exact parity, approved intentional differences, legacy ambiguity, executable refusal, and unsafe divergence across the full loop decision vocabulary without dispatching, writing, consuming authorization, or becoming transition authority. Chat remains authoritative for owner intent and approval, Backlog for task state and relationships, Git/worktree for repository state, and the journal only for existing safety-critical runtime history. decision-1 and completed TASK-88 children are constraints, not cutover authorization. No storage, lease, host, compatibility, rollback, or cutover policy change is approved. Keep the contract minimal: every field and classification must map to a named TASK-88.12 comparison requirement; reject duplicated source-of-truth state and speculative extensibility.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A versioned normalized envelope binds the exact owner request, legacy proposal, executable proposal, fresh Backlog/Git/runtime observations, compatibility policy, and canonical identities needed for comparison without copying authoritative state into a new store
- [x] #2 A pure deterministic oracle classifies exact parity, approved intentional difference, legacy ambiguity, executable refusal, and unsafe divergence with typed reasons and byte-stable output for equivalent canonical input
- [x] #3 The comparison vocabulary covers ordered roots, dependencies, skips, parent fan-in, splitting, review, remediation, documentation, finalization, pauses, retries, and cleanup, and rejects missing, stale, mismatched, unsupported, or ambiguous evidence fail-closed
- [x] #4 Approved intentional differences require explicit current owner-approved policy evidence; task text, defaults, prototype behavior, and completion never imply approval
- [x] #5 The contract has no dispatch, Backlog/Git write, authorization-consumption, journal-transition, cutover, fallback, or rollback capability and cannot be interpreted as transition authority
- [x] #6 Focused tests cover every classification, canonical determinism, identity/evidence mismatch, unsupported behavior, unsafe divergence, and no-authority invariants
- [x] #7 Finalization records coverage as add/update, documents remaining non-assumptions and risks, and preserves TASK-88.12 and production cutover as downstream owner-gated work
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add a standalone pure shadow-comparison module with a strict versioned envelope, canonical digest bindings, minimal normalized owner-request and fresh observation identities, exact legacy/executable proposal shapes, and explicit no-authority output flags. 2. Validate canonical task/run/digest/timestamp identities, full decision-domain coverage, proposal/request/observation bindings, and exact owner-approved intentional-difference evidence; fail closed on malformed, stale, mismatched, unsupported, or ambiguous material. 3. Implement deterministic classification precedence for legacy ambiguity, executable refusal, exact parity, approved intentional difference, and unsafe divergence, reusing production-v2 canonical JSON/digest helpers without calling controller, store, host, Backlog, or Git adapters. 4. Add focused unit tests for every classification, all lifecycle domains, canonical determinism, stale/mismatched evidence, unsupported inputs, owner-approval binding, unknown fields, and invariant authority flags. 5. Run focused tests, check, typecheck, full tests, build, and git diff --check; finalize with coverage and downstream authority boundaries.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. The child is bounded to one new pure contract/oracle module and one focused test file, reuses existing canonical production-v2 digest helpers, and does not alter the replay-only shadow CLI, reducer, store, host, templates, generated artifacts, durable docs, compatibility policy, rollback policy, or production routing. Coverage classification: add, because the new public contract and each classification/refusal path require direct regression tests. No owner decision is inferred: approved-difference records only encode and bind separately obtained current-user evidence; the oracle cannot establish semantic approval freshness or authorize cutover.

Implemented the comparison-contract slice in src/commands/forbin-shadow-comparison.ts and test/forbin-shadow-comparison.test.ts. The new read-free/write-free module defines the 12-domain decision vocabulary, strict normalized owner-request/observation/proposal/policy envelope, canonical identity and digest checks, deterministic exact-parity/approved-intentional-difference/legacy-ambiguity/executable-refusal/unsafe-divergence precedence, exact post-observation approval binding, stable evidence JSON/digests, and explicit false authority/cutover/fallback/rollback flags. Focused verification passed 10/10 tests; pnpm check and pnpm typecheck passed. The replay-only shadow CLI is intentionally unchanged for TASK-88.12.2.

Final validation: pnpm vitest run test/forbin-shadow-comparison.test.ts passed 10/10; pnpm check passed across 76 files; pnpm typecheck passed; pnpm test passed 722/722 across 27 files; pnpm build produced the ESM bundle and declarations successfully; git diff --check passed. Acceptance evidence: focused tests exercise all five classifications, all 12 decision domains, normalized byte-stable output, malformed/unsupported/stale/mismatched evidence, exact post-observation owner-approval bindings, unsafe default divergence, and every false authority flag. Documentation drift: no-durable-drift; this child adds an internal pure contract and tests only, while shadow CLI/source-generated/durable guidance synchronization is explicitly owned by TASK-88.12.2 and TASK-88.12.4. Remaining non-assumptions: the oracle cannot authenticate chat identity, prove semantic approval sufficiency, perform fresh observations, dispatch, write, select transitions, authorize cutover/fallback/rollback, or change compatibility policy. TASK-88.12 and production cutover remain owner-gated downstream work; milestone map-repo remains deferred until the eventual TASK-88 cutover sequence.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added a standalone versioned shadow-comparison contract and pure deterministic oracle. The envelope canonically binds normalized owner request, fresh observation digests, compatibility policy, legacy and executable proposals, exact identities, and post-observation owner-approved differences. It classifies exact parity, approved intentional difference, legacy ambiguity, executable refusal/unsupported behavior, and unsafe divergence over the complete 12-domain loop vocabulary while exposing only invariant false authority, mutation, cutover, fallback, and rollback capabilities. Added 10 focused tests covering all classifications, deterministic normalization, stale/mismatched/unsupported evidence, approval binding, unsafe defaults, and no-authority guarantees. Verified with focused tests 10/10, pnpm check, pnpm typecheck, full tests 722/722, pnpm build, and git diff --check. No durable documentation drift; TASK-88.12.2 owns CLI integration and TASK-88.12 plus any cutover remain separately owner-gated.
<!-- SECTION:FINAL_SUMMARY:END -->
