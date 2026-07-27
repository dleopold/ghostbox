---
id: TASK-88.12.4
title: Reconcile cutover evidence and conduct the owner review
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 19:19'
updated_date: '2026-07-27 22:01'
labels:
  - forbin
  - loop
  - controller
  - cutover
dependencies:
  - TASK-88.12.3
  - TASK-88.12.5
references:
  - src/features/forbin.ts
  - src/program.ts
  - README.md
  - AGENTS.md
  - test/init.test.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88.12
priority: high
type: task
ordinal: 137000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Reconcile the completed shadow-comparison and crash-matrix evidence, synchronize exact source/generated/public/durable guidance, run integrated verification, and conduct the required visible one-decision-at-a-time owner review of production cutover prerequisites. The review must separately decide evidence sufficiency, compatibility and rollback acceptability, and authorization to create a distinct cutover task; no answer, task completion, prior architecture text, or prototype default implies another answer. Chat owns these owner decisions, Backlog owns task status and plans, Git owns repository state, and journals remain non-cutover runtime evidence only. Do not perform cutover, change the default loop workflow, activate a second authority, migrate unresolved journals, enable prompt fallback, create runtime-to-chat rollback, or create the cutover task without explicit approval. Documentation changes must be exact and bounded; no new controller mechanism is justified unless the evidence identifies one named corrective requirement.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The final evidence reconciliation independently verifies every TASK-88.12 and applicable TASK-88 criterion against exact shadow, crash-matrix, test, source, generated-artifact, documentation, and repository-state evidence and preserves all unsupported guarantees and unresolved risks
- [ ] #2 Source templates, generated OpenCode artifacts, README, compact AGENTS guidance, doc-3, and doc-4 state the same authority, shadow comparison, recovery, compatibility, rollback, retention, and owner-gated cutover boundaries, with source/generated synchronization proven by tests
- [ ] #3 Integrated focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass from the reconciled state; any separately authorized live host/model evidence is identified as optional and distinct
- [ ] #4 A visible sequential owner review asks one unresolved decision at a time: first whether shadow and crash evidence satisfy cutover prerequisites, then whether compatibility and rollback policy remain acceptable, then whether to authorize creation of one separate cutover task
- [ ] #5 Each review decision presents minimal alternatives, tradeoffs, unsupported guarantees, and residual risks; exact current-user answers are recorded in TASK-88.12, and refusal or uncertainty pauses without inferred approval
- [ ] #6 No cutover, authority handoff, default-workflow change, journal migration, prompt fallback, rollback implementation, or cutover-task creation occurs unless and until its exact owner gate is explicitly approved
- [ ] #7 Finalization records documentation drift, recommends milestone-level map-repo only after the eventual TASK-88 cutover sequence, leaves TASK-88 open until cutover is separately resolved, and either finalizes TASK-88.12 with the review record or reports the exact bounded blocker/corrective task
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Reconcile TASK-88.12.1-.3 and applicable TASK-88 acceptance criteria against current source, generated artifacts, tests, repository state, decision-1, and the closed crash-matrix package; preserve caller-supplied evidence limitations and all unsupported guarantees. 2. Update only implementation-owned public/source-generated synchronization surfaces: extend README with the separate replay-only shadow versus read-only compare contract, recovery/retention/compatibility/rollback limits, and owner-review-only evidence status; strengthen test/init.test.ts assertions so canonical source templates, generated artifacts, command inventory, and README cannot drift. Retain the already synchronized source templates and generated .opencode artifacts unless objective mismatch is found. 3. Run focused comparison/integration/evidence/CLI/template tests and preliminary check/typecheck to establish the exact documentation generation and evidence baseline. 4. Classify durable-doc-drift plus managed-agents-drift and dispatch one fresh bounded Scribe handoff naming only AGENTS.md, doc-3, and doc-4, with exact established facts and no authority to decide cutover, compatibility, rollback, or owner questions; reread every changed output. 5. Run integrated focused matrix tests, pnpm check, pnpm typecheck, full pnpm test, pnpm build, and git diff --check from the reconciled state; record exact evidence, unsupported guarantees, repository-state limitations, and documentation drift in TASK-88.12.4. 6. Conduct the visible owner review strictly one decision at a time: first evidence sufficiency, then only if accepted compatibility/rollback acceptability, then only if accepted authorization to create one distinct cutover task. Present minimal alternatives/tradeoffs/risks and record each exact current-user answer on TASK-88.12 without inferring later decisions. 7. If all three decisions are affirmative, create only the separately authorized cutover task and finalize TASK-88.12/TASK-88.12.4 while leaving TASK-88 open; otherwise pause/finalize with the exact declined, uncertain, or corrective outcome. Defer milestone /map-repo until the eventual TASK-88 cutover sequence.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. The dependency chain TASK-88.12.1-.3 is Done and objective implementation/tests exist. Repository-wide inspection exceeded five files, so a read-only scout mapped exact bounded drift: source templates and generated .opencode artifacts are already synchronized; README lacks the additive compare/evidence limits; AGENTS.md, doc-3, and doc-4 still describe only replay-only shadow and stale TASK-88.11.3 evidence. decision-1 remains current and requires no change. Implementation ownership is update for README and test/init.test.ts because public/source-generated contract synchronization needs regression defense; retain for src/features/forbin.ts, src/features/forbin-policy.ts, .opencode/agent/forbin.md, and .opencode/skills/gb-forbin-loop/SKILL.md because they already agree; durable-doc-drift plus managed-agents-drift for exact Scribe updates to doc-3, doc-4, and AGENTS.md after preliminary verification; none for decision-1 because no architecture decision changes. No live host/model, reboot, power-loss, cross-machine, unsupported-platform, arbitrary external-application, compatibility-change, rollback-change, routing, cutover, prompt-fallback, journal-migration, or cutover-task action is authorized. The owner review remains blocked on implementation/document reconciliation and integrated verification, then will proceed visibly one question at a time.

Implementation-owned reconciliation slice complete: README now distinguishes replay-only shadow from the separate sealed-input compare surface, states double authoritative rereads, authority-free 12-domain output, exact 0/1 comparison outcomes, crash-package owner-review-only wording, unauthenticated digest limits, unsupported reboot/cross-machine/platform/live-server/external-app guarantees, exact-policy compatibility limits, and future-run-only owner rollback with no runtime-journal-to-chat conversion. test/init.test.ts now regression-checks those public facts alongside the canonical source/generated command and authority assertions. Existing source templates and generated .opencode artifacts were retained because reread showed exact synchronization. Preliminary verification passed focused shadow/comparison/evidence/controls/template selection 29/29, pnpm check across 80 files, and pnpm typecheck. This establishes exact durable-doc-drift plus managed-agents-drift for only AGENTS.md, doc-3, and doc-4; decision-1 remains unchanged.

Integrated reconciliation evidence before owner review: focused comparison/evidence/template selection passed 29/29; consolidated Forbin/host matrix passed 420/420 across 21 files; full pnpm test passed 739/739 across 29 files; pnpm check passed across 80 files; pnpm typecheck passed; pnpm build produced ESM plus declarations; git diff --check passed. Read-only gb loop runs list and validate each returned one version-1 JSON refusal with root.missing/blocked because .gb/forbin does not exist, consistent with the documented non-cutover state and proving no production-v2 journal inventory is present; this is repository-state evidence, not activation or a successful validation claim. TASK-88 independent criterion reconciliation: AC1 host launch/observe/cancel is covered by opencode production-host and controller cancellation suites, with live model/server behavior still unsupported; AC2 replay/state/effects by run-protocol and ledger suites; AC3 atomic ledger, ownership, corruption, and restart stops by ledger/store/controller/control suites; AC4 typed identity/order refusal by protocol, bundles, controller, and integration suites; AC5 ordered roots/dependencies/fan-in by execution-graph/controller; AC6 bounded split saga by manifest/split/materialization suites; AC7 review/remediation/documentation/finalization by remediation and controller suites; AC8 fresh Backlog/Git/overlap by graph/controller and comparison double-reread tests; AC9 no-write-only bounded recovery by recovery/protocol/controller suites; AC10 read-only shadow/comparison plus exact-policy compatibility/future-run-only rollback by comparison/integration/controls and synchronized guidance; AC11 crash matrix by 420 focused tests and the closed 30-scenario/38-boundary/20-effect package; AC12 source/generated/README/AGENTS/doc-3/doc-4 synchronization plus all project checks; AC13 remains the visible three-step owner review now beginning; AC14 remains decision-1's minimal Chat/Backlog/Git/journal authority contract; AC15 is preserved in TASK-88.12.1-.4 scope/gates and final review rejects new machinery. TASK-88.12 reconciliation: AC1-3 are objectively covered by comparison/integration/evidence source and tests; AC4 by the command results above; AC5 by the closed 15-criterion evidence package plus reconciled guidance; AC6 is pending the three exact owner answers; AC7 remains pending final review recording/finalization. Unsupported guarantees remain physical reboot/power loss, copied/restored and cross-machine recovery, unsupported platform/runtime behavior, live model or production server behavior, arbitrary external-application recovery, package self-authentication of test execution/source freshness, and owner identity/authenticity. Residual risks: compatibility is exact-policy rather than generalized; the package is caller-supplied-unverified while this task's separate commands provide current execution evidence; all work is uncommitted; absence of the production ledger root proves only no local production-v2 inventory, not global host state; and current chat can establish no loop transition is active in this session but cannot authenticate unrelated external sessions.

Bounded Scribe handoff completed and primary reread verified exact outputs: AGENTS.md compact production-v2 guidance, doc-3 executable-controller/evidence sections, and doc-4 comparison glossary/risk/evidence sections. They consistently preserve prompt authority, replay-only shadow, sealed double-reread authority-free comparison, exact 0/1 outcomes, fail-closed recovery and retention, exact-policy compatibility, future-run-only rollback, owner-review-may-be-requested as non-readiness, and all unsupported guarantees. No owner answer, readiness, activation, compatibility approval, rollback approval, or cutover authorization was added. Documentation classifications fulfilled: source-generated-sync (README/test plus retained synchronized templates/generated artifacts), durable-doc-drift (doc-3/doc-4), managed-agents-drift (AGENTS.md), no durable-decision-drift (decision-1 retained).

Owner review decision 1 recorded on TASK-88.12: exact current-user answer A accepts evidence sufficiency with the disclosed unsupported guarantees and advances only to decision 2. No later decision is inferred.

Decision 2 paused without inferred approval: owner expressed uncertainty about coupling production-v2 execution to exact OpenCode 1.18.5 support. Research will present bounded compatibility alternatives before asking for a revised decision; rollback and cutover-task authorization remain unanswered.

Decision 2 compatibility subdecision recorded on TASK-88.12: exact answer B selects a bounded >=1.18.5 <1.19.0 policy with mandatory fail-closed compatibility probes, rather than current exact-version support or capability-only acceptance. This creates one named corrective requirement before cutover evidence can be considered reconciled under the selected policy. Rollback acceptability remains unanswered; no implementation or task creation is inferred.

Decision 2 rollback subdecision recorded: owner accepted A, retaining future-run-only owner rollback and no in-flight journal-to-prompt conversion. Decision 2 therefore yields one accepted rollback policy plus one changed compatibility policy that is not implemented or verified. The selected >=1.18.5 <1.19.0 compatibility range with fail-closed probes is the exact bounded corrective blocker; decision 3 cutover-task creation is premature until that correction and refreshed evidence complete.

Owner authorized creation of the bounded corrective task. Created TASK-88.12.5, Adopt bounded OpenCode patch compatibility for production-v2, as a sibling under TASK-88.12 with TASK-88.12.3 prerequisite; TASK-88.12.4 now explicitly depends on TASK-88.12.5. The corrective task owns >=1.18.5 <1.19.0 implementation, mandatory fail-closed probes, 1.18.5/1.18.7 deterministic coverage, stale-policy rejection, source/generated/durable synchronization, full verification, and residual-risk evidence. It prohibits live exercises without separate authorization and prohibits cutover. TASK-88.12.4 is blocked pending TASK-88.12.5 Done and fresh evidence reread; owner review decision 3 remains unasked and unapproved.
<!-- SECTION:NOTES:END -->
