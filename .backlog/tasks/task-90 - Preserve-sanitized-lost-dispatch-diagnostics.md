---
id: TASK-90
title: Preserve sanitized lost-dispatch diagnostics
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-28 15:27'
labels: []
dependencies: []
references:
  - src/commands/opencode-production-worker-host.ts
  - test/opencode-production-worker-host.test.ts
modified_files:
  - src/commands/opencode-production-worker-host.ts
  - test/opencode-production-worker-host.test.ts
priority: high
type: bug
ordinal: 140000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Production-v2 currently collapses timeout, network, unexpected HTTP status, and unexpected response-body failures from OpenCode prompt_async into indistinguishable lost-acknowledgement evidence. Preserve a bounded sanitized cause while retaining indeterminate authorization, exact-message reconciliation, and the prohibition on automatic redispatch.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Indeterminate worker dispatch observations distinguish timeout, network failure, oversized response, unexpected status, and unexpected body without retaining response bodies, credentials, or unbounded error text
- [ ] #2 Every lost-acknowledgement classification remains write-boundary unknown and cannot trigger automatic redispatch
- [ ] #3 An exact 204 empty response remains dispatch-accepted
- [ ] #4 Focused tests cover each sanitized classification and non-repeatability
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add a closed sanitized dispatch-failure classification at the OpenCode production host boundary. 2. Preserve the classification in indeterminate observation evidence without changing reducer or retry semantics. 3. Add focused host tests and run relevant verification.
<!-- SECTION:PLAN:END -->
