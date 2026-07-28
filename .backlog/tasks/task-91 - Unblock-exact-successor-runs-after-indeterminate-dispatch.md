---
id: TASK-91
title: Unblock exact successor runs after indeterminate dispatch
status: Done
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
- [x] #1 A fresh version-1 execution request may carry exactly one owner-authorized digest-bound supersedes relationship while existing fresh envelopes remain valid
- [x] #2 The current user instruction must name the exact predecessor and journal digest; malformed, multiple, duplicate, self-referential, missing, stale, mismatched, or non-supersedes external relationships are refused before successor journal creation
- [x] #3 History overlap excludes only the predecessor exactly superseded by the active successor while retaining every unrelated, stale, ambiguous, or merely dependent footprint
- [x] #4 A successfully superseding successor can execute while the predecessor remains immutable and cleanup remains unavailable until successor terminal success
- [x] #5 Managed loop guidance and tests describe the explicit future-run-only supersession path without prompt fallback or automatic takeover
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Extend the strict v1 fresh request parser with optional exact supersedes relationships and pass them to the existing controller validation. 2. Bind overlap exclusion only to the active run persisted relationship and exact predecessor journal digest. 3. Add adapter, controller, overlap, managed-template, and regression coverage; run full verification.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented an optional strict v1 fresh-request `runRelationships` field limited to exactly one `supersedes` entry. Public execution requires the exact current user instruction marker `supersede <run-id> at journal digest <digest>` with boundary-checked matching values. Controller startup validates the complete inventory and current predecessor journal digest before creating the successor journal; active overlap evaluation excludes only that persisted exact matching predecessor.

Independent review found and remediation closed two authority issues (missing current-instruction binding and multiple-predecessor exclusion) plus one near-match issue (digest-prefix substring acceptance). Final re-review passed with no material findings. Durable doc-3/doc-4 synchronization is explicitly deferred to existing documentation owner TASK-79.5; README, AGENTS, source skill template, and managed loop skill are synchronized now.

Verification passed: focused successor/adapter/template coverage 21 tests; pnpm check; pnpm typecheck; pnpm test (783/783); pnpm build; git diff --check.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added the missing owner-authorized future-run-only successor route for quarantined production-v2 runs. A fresh v1 request can carry exactly one current digest-bound `supersedes` relationship only when the current user instruction names that predecessor and digest; stale or malformed evidence blocks before journal creation. The successor excludes only that predecessor from overlap checks, never retries or mutates it, and preserves existing terminal-success retention rules. Synchronized managed guidance, passed independent review, and verified all 783 tests, check, typecheck, build, and diff validation.
<!-- SECTION:FINAL_SUMMARY:END -->
