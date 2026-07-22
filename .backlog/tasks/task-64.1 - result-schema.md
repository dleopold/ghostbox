---
id: TASK-64.1
title: result-schema
status: In Progress
assignee: []
created_date: '2026-07-22 21:42'
updated_date: '2026-07-22 21:55'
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
- [x] #1 Parent criterion #3
- [x] #2 Parent criterion #4
- [x] #3 Parent criterion #5
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Define a versioned direct UI-check result envelope and typed validation result that preserve task/run identities, claims, approvals, evidence, and cleanup state. 2. Implement fail-closed validation for required fields, containment-safe evidence paths, outcome contradictions, identity agreement, approval provenance, passed-evidence sufficiency, and successful-finalization cleanup. 3. Add focused contract tests for valid and invalid result envelopes, then run the focused suite and static checks.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented a standalone v1 result-envelope schema and fail-closed validator with focused contract coverage. Test disposition: add, because this new public validation contract needs direct regressions for malformed input, identity/approval mismatch, contradictory outcomes, evidence paths, evidence sufficiency, and verified cleanup.

Validation passed: pnpm vitest run test/agent-browser-result.test.ts (15/15), pnpm check, pnpm typecheck, and git diff --check. The focused suite demonstrates all six distinct terminal outcomes plus malformed envelopes, identity and approval mismatch, contradictory passed states, unsafe evidence paths, missing evidence, and unverified cleanup rejection.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added a versioned direct UI-check result-envelope schema and fail-closed validator for distinct terminal outcomes, claims, evidence, identity-bound approvals, and verified cleanup. Verified with the 15-case focused contract suite, pnpm check, pnpm typecheck, and git diff --check.
<!-- SECTION:FINAL_SUMMARY:END -->
