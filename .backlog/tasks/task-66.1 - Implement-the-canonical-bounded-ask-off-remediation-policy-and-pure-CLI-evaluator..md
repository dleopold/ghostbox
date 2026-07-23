---
id: TASK-66.1
title: >-
  Implement the canonical bounded/ask/off remediation policy and pure CLI
  evaluator.
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-23 17:43'
updated_date: '2026-07-23 17:45'
labels: []
dependencies: []
parent_task_id: TASK-66
ordinal: 81000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Manifest child ID: remediation-policy
Root task ID: TASK-66
Immediate parent task ID: TASK-66

Outcome: Implement the canonical bounded/ask/off remediation policy and pure CLI evaluator.
Parent acceptance-criterion mapping: 2
Scope exclusions: Do not alter controller, worker, reviewer, generated-template, or documentation behavior.
Verification expectation: Run focused evaluator and CLI tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Satisfy parent acceptance criterion #2.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Define the bounded/ask/off remediation policy, versioned evaluator envelope, deterministic action and warning rules in the canonical policy source. 2. Add the loop evaluator command and program registration without changing controller/template behavior. 3. Add focused unit and CLI coverage, then run focused verification.
<!-- SECTION:PLAN:END -->
