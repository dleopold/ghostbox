---
id: TASK-94.3.2
title: Run the cross-release campaign and decide Forbin retention
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-12 21:23'
updated_date: '2026-08-13 04:37'
labels:
  - forbin
  - loop
  - reliability
  - cutover
dependencies:
  - TASK-94.3.1
references:
  - src/commands/forbin-cutover-evidence.ts
  - test/opencode-production-worker-host.test.ts
  - test/forbin-production-controller.test.ts
  - test/forbin-production-run-protocol.test.ts
parent_task_id: TASK-94.3
priority: high
type: task
ordinal: 152000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
After TASK-94.3.1 proves the measuring system, run the full disposable live campaign across every published OpenCode release admitted by the existing production compatibility range. Acquire and verify exact release binaries only through a separately approved, reproducible process, then collect and reconcile campaign journals, OpenCode session evidence, Backlog state, Git state, and repository mutations. Apply TASK-94.3 thresholds exactly and issue one binary retain-or-retire recommendation. This task does not weaken thresholds, broaden compatibility, retry quarantined runs, use Jonah or another user repository, activate another controller, remove functionality, or publish changes without owner approval.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The approved release inventory identifies every published canonical OpenCode release in the existing supported range and records reproducible asset provenance, upstream and local digests, binary version, and health version before trials count
- [ ] #2 Every admitted release completes at least 100 normal live dispatches and at least 30 trials for each of the five required fault classes using only the verified TASK-94.3.1 campaign system
- [ ] #3 Reconciled evidence proves zero duplicate canonical user messages, message parts, assistant roots, worker executions, task-state writes, and repository mutations for every dispatch identity
- [ ] #4 All post-admission transport failures reconcile autonomously, and at least 99 percent of eligible injected transport failures reach a definitive outcome without owner action
- [ ] #5 Every dispatch, reconciliation, restart, timeout, optional idempotent resubmission, and terminal decision is reproducible from append-only journal and exact host evidence, with cleanup and evidence integrity verified
- [ ] #6 Any duplicate, unsafe or unprovable admission contract, or more than 1 percent unresolved eligible faults produces a retire recommendation; otherwise the result recommends retention without claiming broader compatibility
- [ ] #7 A retain result synchronizes the exact compatibility and workflow evidence needed to continue loop mode; a retire result proposes a bounded removal task set but performs no removal without owner approval
- [ ] #8 Normal repository verification passes; finalization reports documentation drift and recommends /map-repo after TASK-94 completes
<!-- AC:END -->
