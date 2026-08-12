---
id: TASK-94
title: Make Forbin loop dispatch operationally reliable
status: To Do
assignee: []
created_date: '2026-08-12 18:03'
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
- [ ] #1 OpenCode worker admission, execution, terminal-result, and transport-failure states have an evidence-backed contract for every supported release
- [ ] #2 Eligible connection loss is reconciled autonomously in the same run or after controller restart without duplicate worker or repository execution
- [ ] #3 A write-capable resubmission is possible only when exact server-side idempotency or an authoritative negative-admission fence is proven; otherwise uncertain admission remains non-repeatable
- [ ] #4 A live fault campaign demonstrates zero duplicate canonical messages, assistant roots, worker executions, and task mutations, with at least 99 percent of eligible injected transport failures resolved without owner action
- [ ] #5 The initiative ends with an evidence-based retain-or-retire decision; any duplicate execution or unprovable safe admission contract fails the retention gate
- [ ] #6 Final completion reports a one-line documentation-drift assessment and recommends /map-repo after the milestone
<!-- AC:END -->
