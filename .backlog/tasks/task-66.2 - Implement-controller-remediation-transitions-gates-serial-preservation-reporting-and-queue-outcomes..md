---
id: TASK-66.2
title: >-
  Implement controller remediation transitions, gates, serial preservation,
  reporting, and queue outcomes.
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-23 17:43'
updated_date: '2026-07-23 18:26'
labels: []
dependencies:
  - TASK-66.1
parent_task_id: TASK-66
ordinal: 82000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Manifest child ID: controller-transitions
Root task ID: TASK-66
Immediate parent task ID: TASK-66

Outcome: Implement controller remediation transitions, gates, serial preservation, reporting, and queue outcomes.
Parent acceptance-criterion mapping: 3, 4, 6, 7, 8
Scope exclusions: Do not change remediation worker/reviewer role procedures or durable documentation.
Verification expectation: Run focused controller transition tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Satisfy parent acceptance criteria #3, #4, #6, #7, and #8.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Inspect the current controller template, result taxonomy, permissions, and evaluator contract inherited from TASK-66.1. 2. Add only controller-side review-ready, deterministic remediation-evaluation, fresh repair/re-review/finalization transitions, owner gates, bounded attempt reporting, and existing downstream outcomes while preserving serial execution, worktree, split, UI-check, and commit restrictions. 3. Add focused controller/template transition coverage without changing worker/reviewer role procedures or durable documentation. 4. Run focused tests, pnpm check, pnpm typecheck, pnpm build, and git diff --check; leave finalization pending independent review.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented controller remediation transitions and exact evaluator permission. Two bounded remediation cycles resolved semantic eligibility, canonical owner-domain classification, complete evaluator routing, approved fresh role admission, and review-ready core/taxonomy consistency. Verification passed: 17 focused evaluator/controller tests, pnpm check, pnpm typecheck, pnpm build, git diff --check; final gb-reviewer verdict pass. Generated and compact guidance synchronization remains owned by TASK-66.4.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added compact deterministic controller routing for review-ready, bounded remediation, ask approval, owner gates, fresh re-review/finalization, terminal skips, and repeated worktree/Backlog audits. Added exact evaluator permission and canonical review-ready taxonomy while preserving serial, split, UI-check, and commit restrictions. Verified with 17 focused tests, check, typecheck, build, diff check, and final independent review. Documentation/generated synchronization is intentionally deferred to TASK-66.4.
<!-- SECTION:FINAL_SUMMARY:END -->
