---
id: TASK-88.12.4
title: Reconcile cutover evidence and conduct the owner review
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 19:19'
updated_date: '2026-07-27 21:08'
labels:
  - forbin
  - loop
  - controller
  - cutover
dependencies:
  - TASK-88.12.3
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
<!-- SECTION:NOTES:END -->
