---
id: TASK-91
title: Unblock exact successor runs after indeterminate dispatch
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-28 16:32'
updated_date: '2026-07-28 16:48'
labels: []
dependencies: []
references:
  - src/commands/forbin-production-execution.ts
  - src/commands/forbin-production-controller.ts
  - src/commands/forbin-execution-graph.ts
  - src/features/forbin.ts
modified_files:
  - src/commands/forbin-production-execution.ts
  - src/commands/forbin-production-controller.ts
  - src/features/forbin.ts
  - test/forbin-production-execution.test.ts
  - test/forbin-production-controller.test.ts
  - test/init.test.ts
priority: high
type: bug
ordinal: 141000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A production-v2 run with an indeterminate write-capable dispatch and unknown task path footprint permanently triggers history.manual-reconciliation for later runs. The internal controller models exact digest-bound supersedes relationships, but the public version-1 execution adapter cannot transport them and overlap evaluation still includes explicitly superseded predecessors. Add a fail-closed owner-authorized future-run-only successor path without retrying or mutating the predecessor.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A fresh version-1 execution request may carry exactly one owner-authorized digest-bound supersedes relationship while existing fresh envelopes remain valid
- [ ] #2 The current user instruction must name the exact predecessor and journal digest; malformed, multiple, duplicate, self-referential, missing, stale, mismatched, or non-supersedes external relationships are refused before successor journal creation
- [ ] #3 History overlap excludes only the predecessor exactly superseded by the active successor while retaining every unrelated, stale, ambiguous, or merely dependent footprint
- [ ] #4 A successfully superseding successor can execute while the predecessor remains immutable and cleanup remains unavailable until successor terminal success
- [ ] #5 Managed loop guidance and tests describe the explicit future-run-only supersession path without prompt fallback or automatic takeover
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Extend the strict v1 fresh request parser with optional exact supersedes relationships and pass them to the existing controller validation. 2. Bind overlap exclusion only to the active run persisted relationship and exact predecessor journal digest. 3. Add adapter, controller, overlap, managed-template, and regression coverage; run full verification.
<!-- SECTION:PLAN:END -->
