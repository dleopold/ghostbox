---
id: TASK-94.3
title: Prove Forbin dispatch reliability and decide retention
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-12 18:04'
updated_date: '2026-08-14 00:43'
labels:
  - forbin
  - loop
  - reliability
  - cutover
dependencies:
  - TASK-94.2
references:
  - test/opencode-production-worker-host.test.ts
  - test/forbin-production-controller.test.ts
  - test/forbin-production-run-protocol.test.ts
  - src/commands/forbin-cutover-evidence.ts
parent_task_id: TASK-94
priority: high
type: task
ordinal: 150000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Validate the revised production-v2 dispatch path under live disposable fault injection before recommending continued use. Run a repeatable campaign on every supported OpenCode release, reconcile journal, OpenCode session, Backlog, Git, and repository mutation evidence, and produce a binary retain-or-retire recommendation. This task does not silently broaden compatibility, run against Jonah or another user repository, weaken thresholds to obtain a pass, or activate an alternative prompt controller. Failure of the admission contract, any duplicate execution, or excessive unresolved faults requires a retirement recommendation and a separately approved removal plan.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Each supported OpenCode release completes at least 100 normal live dispatches and at least 30 trials each for connection loss before observed admission, after admission before response, delayed response, response reset, and controller restart during reconciliation
- [x] #2 Campaign evidence proves zero duplicate canonical user messages, message parts, assistant roots, worker executions, task-state writes, and repository mutations for every dispatch identity
- [x] #3 All post-admission transport failures reconcile autonomously, and at least 99 percent of all eligible injected transport failures reach a definitive outcome without owner action
- [x] #4 Every dispatch, reconciliation, optional idempotent resubmission, restart, timeout, and terminal decision is reproducible from the append-only journal and exact host evidence
- [x] #5 Any duplicate execution is an immediate failed gate; inability to prove safe admission or more than 1 percent unresolved eligible faults produces a retire recommendation rather than another production workaround
- [x] #6 A passing result updates the compatibility and workflow evidence needed to retain loop mode; a failing result proposes a bounded removal task set but does not remove functionality without owner approval
- [x] #7 Normal repository verification passes and finalization includes a one-line documentation-drift assessment followed by a recommendation to run /map-repo after TASK-94 completes
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: needs-split after repository and release-contract inspection. The supported range currently contains 13 published releases (1.18.5 through 1.18.17), making the required campaign 3,250 disposable live dispatches. Existing code provides only the TASK-94.1 admission probe; no campaign schema, append-only trial ledger, quota/duplicate evaluator, release inventory, or retain/retire evaluator exists. A durable serial boundary is required: first implement and verify the reusable campaign/evidence system, then acquire exact release binaries under separate approval and execute/reconcile the full campaign. Internal slices are materially unreliable because any defect found after campaign launch invalidates expensive cross-release evidence and mixes harness correctness with the retention decision. Proposed split: (1) build and verify the fault-campaign harness, append-only evidence, release/identity checks, duplicate and threshold evaluator; (2) run the approved 13-release campaign, reconcile all host/repository evidence, verify normally, synchronize bounded documentation, and issue the binary recommendation. No implementation, downloads, package-runner commands, or live campaign were started.

Owner approved the explained split. Created TASK-94.3.1 to build and verify the campaign measuring system and TASK-94.3.2, dependent on TASK-94.3.1, to acquire approved exact binaries, run the full campaign, reconcile evidence, and issue the retain-or-retire recommendation. Parent execution pauses at needs-split; no child implementation began.

Parent reconciliation: both approved subtasks TASK-94.3.1 and TASK-94.3.2 are Done. The owner superseded the original multi-release assumption with an exact OpenCode 1.18.18-only compatibility policy, so parent criterion 1 now quantifies over the sole supported release. The verified harness and owner-authorized retention campaign completed 100 normal plus 30 trials for each of five required faults (250/250), with 150/150 eligible injected faults definitive, zero duplicate canonical messages/parts/assistant roots/worker executions/task-state writes/repository mutations, zero unresolved or infrastructure-invalid trials, terminal append-only cleanup attestation, and independent valid retain evaluation digest 7ab5e1cbd4d04946a882c85cdada3e2e544db0ebaab12bbaee8ccb34d47ed6f6. Exact-1.18.18 compatibility/workflow docs are synchronized; no backward or forward compatibility claim is made. Repository is clean, committed at 974684a, and gb start reports ready after global-profile reinstall. Child final verification passed check, typecheck, build, diff-check, and 885 full-suite tests with one scale-only skip under suppression of unrelated Node 24 DEP0190 warning contamination.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Reconciled the completed campaign-system and retention-decision subtasks. The owner-approved policy supports exact OpenCode 1.18.18 only; its campaign completed 250/250 trials (100 normal and 30 per five faults), 150/150 eligible faults reached definitive outcomes, and append-only replay proved zero duplicates, unresolved or infrastructure-invalid trials with terminal cleanup attestation. Independent evaluation digest 7ab5e1cbd4d04946a882c85cdada3e2e544db0ebaab12bbaee8ccb34d47ed6f6 recommends retaining loop mode for exact 1.18.18 without broader compatibility claims. Child verification and final review passed, current durable guidance is synchronized, repository changes are committed at 974684a, and readiness is healthy. Documentation drift: exact-retention evidence is synchronized in doc-3, doc-4, AGENTS.md, and README; recommend /map-repo after TASK-94 completes.
<!-- SECTION:FINAL_SUMMARY:END -->
