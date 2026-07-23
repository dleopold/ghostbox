---
id: TASK-66.3
title: >-
  Implement remediation/finalization role lifecycle, structured evidence, and
  the lazy remediation skill.
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-23 17:43'
updated_date: '2026-07-23 18:27'
labels: []
dependencies:
  - TASK-66.1
parent_task_id: TASK-66
ordinal: 83000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Manifest child ID: remediation-roles
Root task ID: TASK-66
Immediate parent task ID: TASK-66

Outcome: Implement remediation/finalization role lifecycle, structured evidence, and the lazy remediation skill.
Parent acceptance-criterion mapping: 5, 9
Scope exclusions: Do not change evaluator semantics, controller queue logic, or durable documentation.
Verification expectation: Run focused template and role-contract tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Satisfy parent acceptance criteria #5 and #9.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Inspect current task-runner, reviewer, managed-skill installation, and result-envelope templates against the approved TASK-66 lifecycle. 2. Add compact remediate-task and finalize-task role procedures plus structured reviewer/worker evidence fields, preserving task scope, criteria, dependencies, serial execution, and controller-owned decisions. 3. Add a lazily loaded managed gb-forbin-remediation skill containing detailed eligibility, owner-gate, progress, role, and result contracts; keep standing agent bodies within approved budgets and defer generated artifact/document synchronization to TASK-66.4. 4. Add focused role/skill/template coverage and run check, typecheck, build, and diff hygiene before independent review.
<!-- SECTION:PLAN:END -->
