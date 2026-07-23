---
id: TASK-66.4
title: >-
  Synchronize managed artifacts, compact guidance, README, and durable
  workflow/risk documentation.
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-23 17:43'
updated_date: '2026-07-23 19:06'
labels: []
dependencies:
  - TASK-66.2
  - TASK-66.3
parent_task_id: TASK-66
ordinal: 84000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Manifest child ID: workflow-synchronization
Root task ID: TASK-66
Immediate parent task ID: TASK-66

Outcome: Synchronize managed artifacts, compact guidance, README, and durable workflow/risk documentation.
Parent acceptance-criterion mapping: 10
Scope exclusions: Do not alter approved remediation policy or add unrelated product behavior.
Verification expectation: Run managed-template installation, synchronization, and line-budget tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Satisfy parent acceptance criterion #10.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Synchronize compact policy guidance, README, and managed source templates with the finalized TASK-66 remediation lifecycle without changing approved semantics. 2. Regenerate the repository's managed Forbin controller, task-runner, reviewer, remediation skill, and compact AGENTS artifacts through the normal managed init path, preserving unmanaged content. 3. Update durable doc-3 workflow guidance and doc-4 glossary/risk guidance through documentation-only Backlog CLI ownership. 4. Run managed-install/synchronization/line-budget tests, focused remediation tests, check, typecheck, build, full tests, and diff hygiene; leave finalization pending independent review.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Synchronized canonical source, generated Forbin controller/task-runner/reviewer/remediation skill, compact AGENTS guidance, README, and durable doc-3/doc-4 through managed init and Scribe/Backlog CLI. One bounded remediation corrected review-bypass wording across all surfaces. Final verification passed: 369/369 tests, pnpm check, pnpm typecheck, pnpm build, git diff --check; final gb-reviewer verdict pass.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Synchronized the complete bounded-remediation workflow across canonical policy/source, exact permissions and CLI, managed controller/worker/reviewer/skill artifacts, compact AGENTS guidance, README, and durable doc-3/doc-4. Preserved managed-file safety and approved line budgets, and corrected bypass wording so required review, remediation re-review, and legitimate bypass finalization are distinct. Verified with 369 passing tests, check, typecheck, build, diff hygiene, and final independent review. Documentation drift: none identified for TASK-66.
<!-- SECTION:FINAL_SUMMARY:END -->
