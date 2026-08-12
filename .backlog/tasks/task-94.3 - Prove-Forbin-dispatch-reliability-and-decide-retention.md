---
id: TASK-94.3
title: Prove Forbin dispatch reliability and decide retention
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-12 18:04'
updated_date: '2026-08-12 21:15'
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
- [ ] #1 Each supported OpenCode release completes at least 100 normal live dispatches and at least 30 trials each for connection loss before observed admission, after admission before response, delayed response, response reset, and controller restart during reconciliation
- [ ] #2 Campaign evidence proves zero duplicate canonical user messages, message parts, assistant roots, worker executions, task-state writes, and repository mutations for every dispatch identity
- [ ] #3 All post-admission transport failures reconcile autonomously, and at least 99 percent of all eligible injected transport failures reach a definitive outcome without owner action
- [ ] #4 Every dispatch, reconciliation, optional idempotent resubmission, restart, timeout, and terminal decision is reproducible from the append-only journal and exact host evidence
- [ ] #5 Any duplicate execution is an immediate failed gate; inability to prove safe admission or more than 1 percent unresolved eligible faults produces a retire recommendation rather than another production workaround
- [ ] #6 A passing result updates the compatibility and workflow evidence needed to retain loop mode; a failing result proposes a bounded removal task set but does not remove functionality without owner approval
- [ ] #7 Normal repository verification passes and finalization includes a one-line documentation-drift assessment followed by a recommendation to run /map-repo after TASK-94 completes
<!-- AC:END -->
