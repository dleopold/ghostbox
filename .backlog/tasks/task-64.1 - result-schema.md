---
id: TASK-64.1
title: result-schema
status: In Progress
assignee: []
created_date: '2026-07-22 21:42'
updated_date: '2026-07-22 21:44'
labels: []
dependencies:
  - TASK-63
parent_task_id: TASK-64
ordinal: 67000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Manifest child ID: result-schema
Root task ID: TASK-64
Immediate parent task ID: TASK-64

Outcome:
Implement validated direct UI-check result envelopes that distinguish assertions, observations, terminal outcomes, evidence links, identities, approvals, and verified cleanup.

Mapped parent acceptance criteria: #3, #4, #5

Scope exclusions:
- Do not change managed workflow instructions or runner/loop finalization behavior.
- Do not implement broad regression coverage beyond focused contract tests.

Verification expectations:
- Run focused result-schema and validator tests including malformed envelopes, identity mismatch, contradictory states, evidence path validation, approval validation, and cleanup requirements.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Parent criterion #3
- [ ] #2 Parent criterion #4
- [ ] #3 Parent criterion #5
<!-- AC:END -->
