---
id: TASK-94
title: Make Forbin loop dispatch operationally reliable
status: To Do
assignee: []
created_date: '2026-08-12 18:03'
updated_date: '2026-08-14 01:06'
labels:
  - forbin
  - loop
  - reliability
  - opencode
dependencies: []
priority: high
type: enhancement
ordinal: 147000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Make one final evidence-gated attempt to turn production-v2 Forbin loop dispatch into an autonomous productivity path rather than an owner-operated recovery workflow. Prove the OpenCode admission boundary, replace the brittle fire-and-forget behavior with durable monitored execution, and run a live fault campaign before retaining the feature. Preserve the foreground serial controller, append-only journal, exact worker identity, and prohibition on blind redispatch. This initiative does not retry the quarantined Jonah run, weaken duplicate-write safety, introduce a daemon or second writer, or infer reliability from unit tests alone. If safe admission recovery cannot be proven or any duplicate execution occurs, the outcome is a clear retirement recommendation rather than another workaround.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 OpenCode worker admission, execution, terminal-result, and transport-failure states have an evidence-backed contract for every supported release
- [x] #2 Eligible connection loss is reconciled autonomously in the same run or after controller restart without duplicate worker or repository execution
- [x] #3 A write-capable resubmission is possible only when exact server-side idempotency or an authoritative negative-admission fence is proven; otherwise uncertain admission remains non-repeatable
- [x] #4 A live fault campaign demonstrates zero duplicate canonical messages, assistant roots, worker executions, and task mutations, with at least 99 percent of eligible injected transport failures resolved without owner action
- [x] #5 The initiative ends with an evidence-based retain-or-retire decision; any duplicate execution or unprovable safe admission contract fails the retention gate
- [x] #6 Final completion reports a one-line documentation-drift assessment and recommends /map-repo after the milestone
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Milestone reconciliation: TASK-94.1, TASK-94.2, and TASK-94.3 are Done. The owner-approved supported-release contract is exact OpenCode 1.18.18 only. TASK-94.1 proved caller message IDs are correlation rather than idempotency, synchronous /message does not eliminate acknowledgement ambiguity, and no authoritative negative-admission fence exists; therefore uncertain admission remains non-repeatable. TASK-94.2 implemented separate durable admission/execution deadlines, bounded same-foreground exact read-only reconciliation, and named-resume continuity of the original identity with zero redispatch. TASK-94.3 verified the exact 1.18.18 production path through 250/250 live trials: 100 normal plus 30 per five fault classes, 150/150 eligible faults definitive, zero duplicate canonical messages/parts/assistant roots/worker executions/task mutations/repository mutations, zero unresolved or infrastructure-invalid trials, and terminal append-only cleanup attestation. Independent replay remains valid retain with evaluation digest 7ab5e1cbd4d04946a882c85cdada3e2e544db0ebaab12bbaee8ccb34d47ed6f6. Exact-retention docs are synchronized, repository is clean, global profile/readiness are healthy, and no backward or forward compatibility claim is made.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Completed the evidence-gated Forbin dispatch reliability initiative for exact OpenCode 1.18.18. Live admission evidence proved same-ID redispatch unsafe and found no negative-admission fence; production-v2 now durably monitors one dispatch through exact read-only reconciliation and restart-safe named resume without replacement execution. The owner-authorized 250-trial campaign completed all quotas with 150/150 eligible faults definitive, zero duplicate messages, assistant roots, worker executions, task or repository mutations, zero unresolved/infrastructure-invalid trials, and terminal cleanup attestation. Independent evaluation digest 7ab5e1cbd4d04946a882c85cdada3e2e544db0ebaab12bbaee8ccb34d47ed6f6 supports retaining loop mode for exact 1.18.18 only. Child reviews and verification passed; repository and global profile are clean/ready. Documentation drift: durable workflow/risk docs, README, and AGENTS exact-retention guidance are synchronized. Recommend /map-repo now that TASK-94 is complete.
<!-- SECTION:FINAL_SUMMARY:END -->
