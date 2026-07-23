---
id: TASK-66.1
title: >-
  Implement the canonical bounded/ask/off remediation policy and pure CLI
  evaluator.
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-23 17:43'
updated_date: '2026-07-23 18:01'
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
- [x] #1 Satisfy parent acceptance criterion #2.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Define the bounded/ask/off remediation policy, versioned evaluator envelope, deterministic action and warning rules in the canonical policy source. 2. Add the loop evaluator command and program registration without changing controller/template behavior. 3. Add focused unit and CLI coverage, then run focused verification.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented canonical repair=bounded|ask|off policy and versioned pure evaluate-remediation CLI evaluator with finite 12-pass and four-pass-per-finding limits, pass-five and novelty warnings, owner gates, and deterministic terminal actions. Added focused evaluator/CLI coverage (add: new public policy contract). Validation passed: pnpm vitest run test/forbin-manifest.test.ts test/forbin-remediation.test.ts (47 tests); pnpm check; pnpm typecheck; pnpm build; git diff --check. Public CLI/policy safety change requires controller-owned auto review; child remains In Progress pending review/finalize lifecycle.

Correction pass resolved reviewer findings REM-NULL-MODE and REM-PROGRESS-BYPASS. Explicit null mode is invalid; resolved keys now require immediately-prior provenance and cannot overlap current findings. Controller verification passed: focused remediation tests 13/13, pnpm check, pnpm typecheck, pnpm build, and git diff --check. Fresh gb-reviewer verdict: pass with no must-fix or should-fix findings.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented the canonical repair=bounded|ask|off policy and pure versioned evaluate-remediation CLI with finite task/finding budgets, deterministic owner/progress gates, strict input validation, and focused regression coverage. Corrected explicit-null mode handling and stale-resolution progress bypasses after independent review. Verified with 13 focused tests, pnpm check, pnpm typecheck, pnpm build, git diff --check, and a fresh reviewer pass. Documentation drift is intentionally deferred to TASK-66.4.
<!-- SECTION:FINAL_SUMMARY:END -->
