---
id: TASK-88.12
title: Prove controller shadow parity and prepare the cutover decision
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 16:04'
updated_date: '2026-07-27 23:12'
labels:
  - forbin
  - loop
  - controller
  - cutover
dependencies:
  - TASK-88.11
references:
  - src/features/forbin.ts
  - src/program.ts
  - test/init.test.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88
priority: high
type: task
ordinal: 123000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implement and run the final read-only shadow comparison and cross-component crash matrix needed for an owner production-cutover decision. Compare legacy prompt-controller decisions with executable-controller proposed transitions without dispatching workers, writing Backlog or Git, or creating a second transition authority. Validate the full fresh-run, named-resume, queue, split, review, remediation, documentation, finalization, inspection, and cleanup lifecycle against decision-1 and TASK-88 criteria. Produce a bounded evidence package that identifies parity, intentional differences, unsupported host or platform behavior, recovery outcomes, and remaining risks. This task does not perform cutover, change the default loop workflow, migrate unresolved journals, enable prompt fallback, or create a rollback path from runtime journals to chat. After evidence passes, conduct the required visible one-decision-at-a-time owner review; actual cutover remains a separately created owner-approved task.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Read-only shadow mode consumes the same normalized owner request and fresh authoritative observations as the legacy controller, records comparison evidence without dispatching or mutating task or repository state, and cannot become a second writer or transition authority.
- [ ] #2 An explicit comparison oracle classifies exact parity, approved intentional differences, legacy ambiguity, executable refusal, and unsafe divergence across ordered roots, dependencies, skips, parent fan-in, splitting, review, remediation, documentation, finalization, pauses, retries, and cleanup.
- [ ] #3 The cross-component matrix covers deterministic replay, repository ownership rejection and crash release, every intent and acknowledgement boundary, process and application restart, machine-reboot assumptions, host interruption, cancellation, complete and partial child creation, unknown writes, dirty unrelated changes, concrete overlap, corrupt history, no-progress, and orphaned private-bundle cleanup.
- [ ] #4 Full verification passes focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check, with any opt-in live host or model exercise separately authorized and reported.
- [ ] #5 The final evidence package maps every TASK-88 acceptance criterion to objective evidence, names unsupported guarantees and unresolved risks, confirms source and generated documentation synchronization, and recommends either owner cutover review or a bounded corrective task without weakening decision-1.
- [ ] #6 A visible sequential owner review decides whether shadow and crash evidence satisfy cutover prerequisites, whether compatibility and rollback policy remain acceptable, and whether to authorize creation of a separate cutover task; no approval is inferred from task completion.
- [ ] #7 Finalization records documentation drift, recommends milestone-level map-repo after the eventual TASK-88 cutover sequence rather than during this evidence task, and leaves TASK-88 open until cutover is separately resolved.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: needs-split. TASK-88.11 is Done and decision-1 keeps prompt Forbin authoritative, but TASK-88.12 spans four safety-critical surfaces: (1) a normalized legacy/executable comparison envelope and pure oracle with parity, approved intentional difference, legacy ambiguity, executable refusal, and unsafe divergence classifications; (2) read-only shadow CLI integration using fresh authoritative observations, with mutation/dispatch/authority invariants; (3) a consolidated cross-component crash/restart/recovery matrix and machine-readable TASK-88 evidence package; and (4) source/generated/durable guidance synchronization plus the required visible sequential owner cutover-prerequisite review. Current shadow is replay-only and explicitly emits comparison:not-performed. Combining these changes in one focused context risks creating a second transition authority and obscuring crash-boundary evidence. Proposed serial split: child A owns the normalized comparison contract/oracle and focused classification tests; child B owns read-only shadow integration, authoritative observation binding, CLI output, and no-write/no-dispatch tests; child C owns the full cross-component crash matrix, deterministic evidence aggregation, TASK-88 criterion mapping, unsupported guarantees, and residual-risk report; child D owns source/generated/doc synchronization, integrated verification, evidence reconciliation, and the visible one-decision-at-a-time owner review while preserving separate cutover-task authorization. Coverage classification: add/update, because each new oracle classification, observation-binding refusal, lifecycle boundary, recovery outcome, evidence digest, CLI contract, and managed-template synchronization path requires regression defense. No implementation files were edited and no checks were run; owner approval is required before creating or changing child tasks.

Owner approved the proposed serial split. Created TASK-88.12.1 for the normalized comparison contract and pure parity oracle; TASK-88.12.2 for authoritative read-only shadow integration and no-write/no-dispatch invariants (depends on TASK-88.12.1); TASK-88.12.3 for the consolidated cross-component crash/restart/recovery matrix and TASK-88 evidence package (depends on TASK-88.12.2); and TASK-88.12.4 for source/generated/durable guidance reconciliation, integrated verification, and the visible sequential owner review (depends on TASK-88.12.3). TASK-88.12 remains In Progress as the parent integration objective. No implementation files were edited and execution of a child requires a new explicit request.

Owner review decision 1 — evidence sufficiency (2026-07-27): current user answered exactly A to the presented choice A — Sufficient: accept the explicitly listed unsupported guarantees and proceed only to the compatibility/rollback decision. This accepts the reconciled shadow/crash evidence as satisfying the evidence prerequisite; it does not approve compatibility, rollback, cutover-task creation, authority handoff, routing activation, or cutover.

Owner review decision 2 remains unresolved. In response to the exact-version compatibility policy, the current user stated exactly: I dont know if I like this. This is recorded as uncertainty, not rejection or approval. Compatibility and rollback acceptability, cutover-task creation, and cutover remain unapproved while alternatives are clarified.

Owner review decision 2 compatibility subdecision (2026-07-27): current user answered exactly B after clarification — bounded patch-version range with mandatory fail-closed compatibility probes. The intended starting policy is >=1.18.5 <1.19.0 so installed OpenCode 1.18.7 can be eligible only when required health/version, role, endpoint, response-shape, and lifecycle compatibility checks pass; malformed, changed, unavailable, or unsupported evidence blocks. This rejects capability-only acceptance and the current single-version allowlist as the cutover policy. OpenCode publishes no SemVer/API compatibility promise, so the bounded range retains residual semantic-drift risk. This answer identifies a bounded corrective compatibility requirement; it does not authorize implementation, weaken fail-closed behavior, approve rollback, authorize a cutover task, or authorize cutover.

Owner review decision 2 rollback subdecision (2026-07-27): current user accepted the recommendation, recorded as A — retain owner-only future-run rollback. Active, blocked, or uncertain production-v2 journals remain runtime-owned and must be reconciled under the journal/controller rules; they never convert into prompt-derived state. No automatic prompt fallback, takeover, journal import/merge, or authority switching is approved. This accepts rollback policy only; compatibility still requires the previously selected bounded-range corrective work, and cutover-task creation/cutover remain unapproved.

Corrective compatibility tracking: after explicit owner approval, created TASK-88.12.5, Adopt bounded OpenCode patch compatibility for production-v2. TASK-88.12.4 now depends on it and remains In Progress. Decision 3 — authorization to create a separate cutover task — is deferred until TASK-88.12.5 is Done and corrected compatibility evidence is freshly reconciled; no cutover task or cutover authority exists.

Owner review decision 3 — cutover-task creation (2026-07-27): current user answered exactly Yes to the explicit gate Should I record A — authorize creation of the separate cutover task now? This authorizes creation of exactly one distinct cutover task. It does not itself authorize authority handoff, production routing, journal migration, prompt fallback, rollback changes, execution of the created task, or cutover. The created task must preserve all reconciled evidence, compatibility, recovery, retention, and owner gates.

Owner review completed. Decision 1: A, reconciled evidence sufficient with unsupported guarantees retained. Decision 2: compatibility B, implemented and verified by Done TASK-88.12.5 as canonical >=1.18.5 <1.19.0 membership plus mandatory fail-closed checks; rollback A, owner-only future runs with no journal-to-prompt conversion. Decision 3: exact Yes authorizes creation only. Created TASK-88.13 as the one separate cutover task, dependent on TASK-88.12, with another fresh owner confirmation required immediately before authority handoff. No cutover action, routing change, authority transfer, fallback, migration, or live exercise occurred. TASK-88 remains open pending TASK-88.13. Milestone map-repo remains deferred until the eventual TASK-88 cutover sequence completes.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Completed the read-only production-v2 shadow parity and cutover-evidence program through five bounded children. Added the deterministic 12-domain comparison oracle, authoritative double-reread compare CLI, 30-scenario/38-boundary/20-effect crash matrix, policy-bound TASK-88 evidence package, and owner-selected canonical >=1.18.5 <1.19.0 compatibility with mandatory fail-closed checks and stale-policy rejection. Reconciled source/generated artifacts, README, AGENTS.md, doc-3, and doc-4. Verified focused 364/364, consolidated 423/423, full 742/742, check, typecheck, build, and diff-check from the final corrected state. Owner review accepted evidence sufficiency, bounded compatibility, and future-run-only rollback, then explicitly authorized creation only of TASK-88.13 as the separate cutover task. No authority handoff, routing change, fallback, journal migration, live exercise, or cutover occurred. Unsupported live/reboot/cross-machine guarantees remain; TASK-88 stays open and milestone map-repo is deferred until its eventual cutover sequence completes.
<!-- SECTION:FINAL_SUMMARY:END -->
