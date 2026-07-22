---
id: TASK-62.1
title: Implement deterministic agent-browser compatibility and preflight contract
status: In Progress
assignee: []
created_date: '2026-07-22 16:18'
updated_date: '2026-07-22 16:38'
labels: []
dependencies: []
parent_task_id: TASK-62
ordinal: 55000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Root task: TASK-62. Immediate parent task: TASK-62. Outcome: Implement the deterministic agent-browser compatibility and machine-readable preflight contract. Scope exclusions: Do not launch a browser or target application. Do not implement filesystem reservations. Verification: Run focused compatibility and result-schema tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Mapped parent criteria #1 and #6: implement the deterministic agent-browser compatibility and machine-readable preflight contract with testable compatibility enforcement and versioned machine-readable preflight output.
- [ ] #2 Verification expectation: Run focused compatibility and result-schema tests.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Inspect the existing direct UI-check workflow and CLI wiring to locate the smallest compatibility/preflight boundary.\n2. Implement deterministic agent-browser compatibility validation and a versioned machine-readable preflight result without launching a browser/app or reserving filesystem paths.\n3. Add focused compatibility/result-schema tests and run the scoped verification commands.
<!-- SECTION:PLAN:END -->
