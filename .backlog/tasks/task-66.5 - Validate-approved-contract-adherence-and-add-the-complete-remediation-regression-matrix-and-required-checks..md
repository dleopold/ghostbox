---
id: TASK-66.5
title: >-
  Validate approved-contract adherence and add the complete remediation
  regression matrix and required checks.
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-23 17:43'
updated_date: '2026-07-23 19:11'
labels: []
dependencies:
  - TASK-66.1
  - TASK-66.2
  - TASK-66.3
  - TASK-66.4
parent_task_id: TASK-66
ordinal: 85000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Manifest child ID: remediation-regression
Root task ID: TASK-66
Immediate parent task ID: TASK-66

Outcome: Validate approved-contract adherence and add the complete remediation regression matrix and required checks.
Parent acceptance-criterion mapping: 1, 11
Scope exclusions: Do not modify acceptance criteria, dependencies, or remediation contract semantics.
Verification expectation: Run focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Satisfy parent acceptance criteria #1 and #11.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Audit the finalized TASK-66 contract and current remediation/template tests against every parent criterion #11 scenario and approval-evidence criterion #1 without changing semantics. 2. Add only missing behavior-focused evaluator, controller, role, lifecycle, worktree-attribution, status, queue-skip, and boundary regressions, including limit-minus-one/limit/limit-plus-one cases. 3. Verify source/generated/document synchronization and approved line budgets remain intact. 4. Run focused remediation/template/worktree suites, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check; finish with blocker-focused independent review before finalization.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Audited and completed the remediation regression matrix without changing production semantics. Added exhaustive owner-domain coverage, task/finding boundary checks at limit-1/limit/limit+1, and strengthened re-key/fresh-evidence/worktree-token lifecycle assertions. Verification passed: 244 focused tests, 386/386 full tests, pnpm check, pnpm typecheck, pnpm build, git diff --check; final gb-reviewer verdict pass. TASK-66 pre-edit approval chronology remains valid.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Validated TASK-66’s approved contract and completed the behavior-focused regression matrix across remediation modes, limits, progress, novelty, owner gates, lifecycle/finalization, worktree inheritance, queue outcomes, generated safety, and exact envelopes. Approval evidence remains intact and precedes implementation. Verified with 244 focused tests, 386 full tests, check, typecheck, build, diff hygiene, and final independent review. Documentation drift: none identified.
<!-- SECTION:FINAL_SUMMARY:END -->
