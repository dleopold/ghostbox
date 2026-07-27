---
id: TASK-88.10.3
title: Enforce remediation invalidation and fresh re-review
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 03:42'
updated_date: '2026-07-27 05:51'
labels:
  - forbin
  - loop
  - controller
  - review
  - remediation
dependencies:
  - TASK-88.10.2
references:
  - src/commands/forbin-production-run-protocol.ts
  - src/commands/forbin-production-controller.ts
  - src/commands/forbin-run-store.ts
  - src/commands/opencode-production-worker-host.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88.10
priority: high
type: enhancement
ordinal: 129000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Complete the review/remediation controller saga by invalidating prior review evidence whenever successful remediation changes implementation meaning and requiring a fresh independent re-review before documentation or finalization. Integrate fail-closed dispositions, exact cleanup ordering, fresh reviewer identity, serial worker custody, and end-to-end crash/restart behavior across the production controller. Preserve Backlog task authority, Git repository authority, chat owner decisions, and the no-cutover boundary.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A successful remediation with changed implementation meaning invalidates all prior review authorization and cannot progress until a newly bound independent review pass succeeds
- [ ] #2 Meaning-preserving and meaning-changing outcomes are distinguished by exact runtime evidence; ambiguous or stale evidence fails closed rather than preserving review
- [ ] #3 Fresh re-review uses a new reviewer lifecycle and exact post-remediation repository and implementation evidence, with no reviewer or remediation worker transition authority
- [ ] #4 No-progress, equivalent repeated failure, regression, stale relevant state, exhausted budgets, owner uncertainty, unknown writes, malformed results, and partial cleanup produce explicit bounded pause or terminal dispositions
- [ ] #5 Cleanup acknowledgement precedes re-review or terminal progression and binds the exact remediation receipt and authoritative absence reread
- [ ] #6 End-to-end controller tests cover clean review, findings, bounded repair, invalidation, fresh re-review, reviewer/remediator failure, budgets, no-progress, regression, owner pause, stale state, every effect boundary, restart, and cleanup
- [ ] #7 Required project checks pass and finalization records one-line documentation drift while deferring map-repo until TASK-88
<!-- AC:END -->
