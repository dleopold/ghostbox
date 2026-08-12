---
id: TASK-94.3.1
title: Build an auditable Forbin dispatch fault-campaign system
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-12 21:22'
updated_date: '2026-08-12 21:24'
labels:
  - forbin
  - loop
  - reliability
  - testing
dependencies: []
references:
  - src/commands/opencode-admission-probe.ts
  - src/commands/forbin-production-controller.ts
  - src/commands/forbin-production-run-protocol.ts
  - src/commands/forbin-run-store.ts
  - src/commands/opencode-production-worker-host.ts
  - test/opencode-admission-probe.test.ts
parent_task_id: TASK-94.3
priority: high
type: task
ordinal: 151000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Build and verify the measuring system needed by TASK-94.3 before collecting retention evidence. The system must run isolated disposable production-v2 dispatch trials against an explicitly supplied OpenCode binary, inject the five required transport and restart fault classes, and preserve enough append-only evidence to reproduce and evaluate every outcome. It must fail closed on incompatible release identity, malformed or incomplete evidence, cleanup uncertainty, and any duplicate identity or write. This task builds and validates the campaign system only; it does not acquire release binaries, run the full cross-release campaign, change compatibility policy, target a user repository, alter production routing, or decide retention.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A deterministic campaign contract defines normal dispatch and the five required fault classes, unique dispatch and trial identities, eligibility and terminal outcomes, fixed per-release quotas, and the 99 percent threshold without weakening TASK-94.3
- [ ] #2 The runner accepts only explicit OpenCode binary and evidence-root inputs, verifies binary digest plus reported and health versions against the existing compatibility policy, and uses isolated disposable repositories, configuration, credentials, sessions, and local provider effects
- [ ] #3 Each trial records append-only journal and exact host evidence sufficient to account for canonical user messages, message parts, assistant roots, worker executions, task-state writes, Git state, and repository mutations
- [ ] #4 Fault injection covers connection loss before observed admission, loss after admission before response, delayed response, response reset, and controller restart during reconciliation through the production-v2 dispatch path
- [ ] #5 The evaluator fails immediately on duplicate execution, rejects missing, malformed, stale, conflicting, overwritten, or cleanup-uncertain evidence, and reports quota, autonomous-reconciliation, definitive-outcome, and unresolved-fault totals per release
- [ ] #6 Focused tests prove evidence replay, interruption and restart behavior, duplicate detection, threshold boundaries, release identity rejection, append-only integrity, and safe cleanup; a bounded smoke campaign validates the harness without counting as TASK-94.3 retention evidence
- [ ] #7 Normal repository verification passes and source/generated workflow guidance remains synchronized where directly affected
<!-- AC:END -->
