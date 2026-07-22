---
id: TASK-62.2
title: Implement browser diagnostics and preflight cleanup
status: In Progress
assignee: []
created_date: '2026-07-22 16:18'
updated_date: '2026-07-22 17:21'
labels: []
dependencies:
  - TASK-62.1
parent_task_id: TASK-62
ordinal: 56000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Root task: TASK-62. Immediate parent task: TASK-62. Outcome: Implement pre-target browser and sandbox diagnostics with safe failure cleanup and approval classifications. Scope exclusions: Do not change identity derivation or reservation paths. Do not start a target application. Verification: Run focused diagnostic, sandbox-failure, stale-state, and cleanup tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Mapped parent criteria #2 and #5: implement pre-target browser and sandbox diagnostics with testable classifications plus safe failed or unsafe preflight cleanup.
- [ ] #2 Verification expectation: Run focused diagnostic, sandbox-failure, stale-state, and cleanup tests.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Extend the existing agent-browser preflight module with deterministic pre-target command/sandbox diagnostic inputs and explicit compatible, incompatible, blocked-generic, and unsafe-safety-sensitive approval classifications. 2. Ensure failed or unsafe diagnostic paths expose only scoped cleanup actions without deriving identities, reserving paths, or starting a target application. 3. Add focused regression tests for diagnostic command failures, sandbox failures, stale state, cleanup, and classification; run focused verification.
<!-- SECTION:PLAN:END -->
