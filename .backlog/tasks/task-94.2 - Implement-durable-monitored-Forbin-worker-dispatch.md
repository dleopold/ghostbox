---
id: TASK-94.2
title: Implement durable monitored Forbin worker dispatch
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-12 18:03'
updated_date: '2026-08-12 20:04'
labels:
  - forbin
  - loop
  - opencode
  - reliability
dependencies:
  - TASK-94.1
references:
  - src/commands/opencode-production-worker-host.ts
  - src/commands/forbin-production-controller.ts
  - src/commands/forbin-production-run-protocol.ts
  - src/commands/forbin-production-execution.ts
  - src/commands/forbin-run-store.ts
parent_task_id: TASK-94
priority: high
type: bug
ordinal: 149000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Replace production-v2's immediate indeterminate stop with an evidence-backed monitored worker lifecycle derived from TASK-94.1. The controller must durably distinguish submission not yet observed, admitted, running, terminal result, terminal error or abort, and genuinely ambiguous transport outcome; continue bounded read-only reconciliation in the foreground; and resume the exact lifecycle after controller restart. Use the proven OpenCode route and exact message identity. A write-capable same-ID resubmission is in scope only if TASK-94.1 proves atomic server-side idempotency or an authoritative negative-admission fence; otherwise preserve non-repeatability and expose the unsupported branch clearly.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Normal dispatch no longer depends on a universal 10-second request timeout that converts healthy worker execution into an indeterminate stop; admission and worker-execution deadlines are separate and bounded
- [ ] #2 The journal and run inspection expose bounded readable cause and lifecycle evidence for timeout, network failure, oversized response, unexpected status or body, admission observed, worker running, terminal result, and unresolved ambiguity without storing response bodies, credentials, or unbounded errors
- [ ] #3 After lost transport acknowledgement, the same foreground run performs bounded read-only exact-session and exact-message reconciliation before returning; post-admission loss continues to terminal evidence without owner action
- [ ] #4 Controller restart and named resume continue the original dispatch identity through read-only reconciliation and never create a replacement worker or reconstructed handoff
- [ ] #5 If and only if TASK-94.1 proves a safe admission contract, one journaled same-ID resubmission may occur with the original payload digest and a one-attempt budget; no generic HTTP retry or second dispatch identity is reachable
- [ ] #6 Focused host, protocol, controller, execution, store, inspection, and compatibility tests cover fault timing races, delayed first requests, running workers, malformed terminal results, restart replay, exhausted budgets, and zero duplicate dispatch
- [ ] #7 Normal verification passes, build output and managed workflow guidance remain synchronized where affected, and finalization includes a one-line documentation-drift assessment
<!-- AC:END -->
