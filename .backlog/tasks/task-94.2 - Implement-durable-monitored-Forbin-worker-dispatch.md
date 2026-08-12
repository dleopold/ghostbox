---
id: TASK-94.2
title: Implement durable monitored Forbin worker dispatch
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-12 18:03'
updated_date: '2026-08-12 21:02'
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
- [x] #1 Normal dispatch no longer depends on a universal 10-second request timeout that converts healthy worker execution into an indeterminate stop; admission and worker-execution deadlines are separate and bounded
- [x] #2 The journal and run inspection expose bounded readable cause and lifecycle evidence for timeout, network failure, oversized response, unexpected status or body, admission observed, worker running, terminal result, and unresolved ambiguity without storing response bodies, credentials, or unbounded errors
- [x] #3 After lost transport acknowledgement, the same foreground run performs bounded read-only exact-session and exact-message reconciliation before returning; post-admission loss continues to terminal evidence without owner action
- [x] #4 Controller restart and named resume continue the original dispatch identity through read-only reconciliation and never create a replacement worker or reconstructed handoff
- [x] #5 If and only if TASK-94.1 proves a safe admission contract, one journaled same-ID resubmission may occur with the original payload digest and a one-attempt budget; no generic HTTP retry or second dispatch identity is reachable
- [x] #6 Focused host, protocol, controller, execution, store, inspection, and compatibility tests cover fault timing races, delayed first requests, running workers, malformed terminal results, restart replay, exhausted budgets, and zero duplicate dispatch
- [x] #7 Normal verification passes, build output and managed workflow guidance remain synchronized where affected, and finalization includes a one-line documentation-drift assessment
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Task-size preflight: ready. The change spans the production host, protocol, controller, store inspection, execution wiring, and focused tests, but it is one cohesive durable worker-lifecycle outcome with one serial write boundary and can be implemented reliably as sequential internal slices; splitting would create unsafe partially defined replay semantics.

1. Extend the production-v2 protocol with optional exact dispatch-monitor policy and bounded lifecycle evidence carried by existing effect/observation events, plus derived worker lifecycle state. Preserve replay of legacy journals and make zero redispatch a reducer invariant.
2. Split OpenCode transport bounds by dispatch acknowledgement and read-only evidence requests. Enrich dispatch failures with bounded causes and reconcile through exact session, exact user message, status, message list, and exact assistant evidence without storing bodies, credentials, or unbounded errors.
3. Change the controller to persist absolute admission/execution deadlines before dispatch, monitor accepted or lost-ack dispatches in the same foreground run through repeated read-only reconcile effects, and resume the original dispatch identity after restart. Exhausted deadlines/budgets stop unresolved and never authorize another POST.
4. Expose original dispatch identity, deadlines, sample counts, latest classification/cause, terminal evidence, and unresolved stop reason in run inspection. Keep the current OpenCode compatibility range and attestation digest stable.
5. Add focused host, protocol, controller, execution, ledger/inspection, controls, and compatibility regressions for timing races, delayed admission, running/terminal/malformed results, restart replay, budget/deadline exhaustion, bounded evidence, and exactly one dispatch.
6. Run focused suites after each slice, then pnpm check, pnpm typecheck, full tests, pnpm build, and git diff --check. Obtain independent review before finalization and synchronize only directly affected managed guidance and durable documentation.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Slice 1 implementation and independent review: added optional intent-bound worker monitor policy, bounded lifecycle/read evidence, split dispatch/evidence transport timeout classes, exact user and exact assistant reads, same-foreground read-only polling, derived inspection state, and zero-redispatch continuity. Focused host/protocol/controller/execution/ledger/controls suites passed 172/172 before review. Independent review returned four must-fix findings: retain prior admission across transient reads; terminal evidence must outrank budget/deadline stops; dispatch evidence must not consume a reconcile sample; and add deadline/budget/restart/exact-assistant boundary coverage. Bounded remediation is in progress; no scope expansion or redispatch is authorized.

Bounded remediation closed all review findings: durable prior-admission state now selects the execution deadline after transient reads; terminal evidence outranks deadline and sample limits; dispatch acknowledgement does not consume read-only sample budget; admission-, execution-, budget-, exact-user, exact-assistant, assistant-mismatch, restart, and one-dispatch tests were added. Fresh independent re-review passed with no findings. Final verification passed: focused host/protocol/controller/execution/ledger/controls suites 177/177, pnpm check, pnpm typecheck, full suite 848/848 with NODE_OPTIONS=--no-deprecation, pnpm build, and git diff --check. Coverage classification: add, because deadline races, exact-message topology, restart identity, and zero-redispatch invariants require deterministic regression defense. Managed source workflow guidance remains semantically current and unchanged.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented durable monitored production-v2 worker dispatch derived from TASK-94.1. The original dispatch intent now persists absolute admission and execution deadlines plus a bounded read-only sample policy before one prompt_async POST. Accepted or lost acknowledgements proceed in the same foreground run through exact session, exact user, status, message-list, and exact assistant reconciliation; named resume preserves the original dispatch identity and cannot redispatch. Journal replay and run inspection expose bounded lifecycle classifications, causes, deadlines, samples, terminal evidence, and stop reasons without response bodies or credentials. Independent review findings were remediated and fresh re-review passed. Verified focused suites 177/177, pnpm check, pnpm typecheck, full suite 848/848 with NODE_OPTIONS=--no-deprecation, pnpm build, and git diff --check. Documentation drift: durable-doc-drift resolved in doc-3/doc-4; managed source guidance remains current and unchanged.
<!-- SECTION:FINAL_SUMMARY:END -->
