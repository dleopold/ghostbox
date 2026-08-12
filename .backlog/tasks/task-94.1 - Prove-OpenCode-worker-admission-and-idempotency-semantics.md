---
id: TASK-94.1
title: Prove OpenCode worker admission and idempotency semantics
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-12 18:03'
updated_date: '2026-08-12 18:17'
labels:
  - forbin
  - loop
  - opencode
  - reliability
dependencies: []
references:
  - src/commands/opencode-production-worker-host.ts
  - test/opencode-production-worker-host.test.ts
  - 'https://opencode.ai/docs/server'
parent_task_id: TASK-94
priority: high
type: spike
ordinal: 148000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Characterize the real OpenCode worker-admission boundary before changing production-v2. Compare prompt_async and the synchronous message route using exact caller-supplied message identities, exact message reads, session status, terminal assistant evidence, dropped connections, delayed responses, controller interruption, and duplicate submissions against disposable live sessions. Determine whether any supported release provides atomic idempotent admission or an authoritative negative-admission fence. This task is evidence-only: it must not change production loop routing, retry the Jonah incident, mutate a user repository, broaden compatibility, or authorize redispatch.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The probe records exact supported OpenCode versions, endpoints, payload and response shapes, persistence order, status semantics, and authoritative versus non-authoritative evidence
- [ ] #2 Disposable live scenarios cover normal admission, disconnect before observed admission, disconnect after admission before response, delayed response, response reset, server interruption, exact-message reread, and duplicate same-message-ID submission
- [ ] #3 Results distinguish positive admission, running, terminal success, terminal error or abort, and genuinely ambiguous absence without treating idle status, empty messages, worktree state, or elapsed time as a negative admission proof
- [ ] #4 Duplicate-submission behavior is measured for canonical user messages, parts, assistant roots, worker executions, and repository mutations; any duplicate is a failed idempotency result
- [ ] #5 The final evidence states whether synchronous message dispatch should replace prompt_async and whether one same-ID resubmission can ever be safe; unproven behavior is reported as unsupported
- [ ] #6 No production authority or compatibility policy changes occur, and finalization includes a one-line documentation-drift assessment
<!-- AC:END -->
