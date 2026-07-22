---
id: TASK-64.1
title: result-schema
status: In Progress
assignee: []
created_date: '2026-07-22 21:42'
updated_date: '2026-07-22 22:04'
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
1. Correct containment validation to reject POSIX and Windows absolute or drive-qualified evidence paths after normalization. 2. Bind passed outcome path and evidence to the referenced assertion or observation claims, rejecting inconsistent dual references. 3. Require internally consistent cleanup-kind evidence for successful finalization, including an explicit verified ownedResources:none policy. 4. Add focused contract tests and rerun the focused suite, check, typecheck, and whitespace validation.

5. Normalize malformed nested claim and cleanup evidence arrays before reference traversal, then add no-throw regressions and rerun focused validation.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented a standalone v1 result-envelope schema and fail-closed validator with focused contract coverage. Test disposition: add, because this new public validation contract needs direct regressions for malformed input, identity/approval mismatch, contradictory outcomes, evidence paths, evidence sufficiency, and verified cleanup.

Validation passed: pnpm vitest run test/agent-browser-result.test.ts (15/15), pnpm check, pnpm typecheck, and git diff --check. The focused suite demonstrates all six distinct terminal outcomes plus malformed envelopes, identity and approval mismatch, contradictory passed states, unsafe evidence paths, missing evidence, and unverified cleanup rejection.

Correction pass: added focused regression coverage because the result-envelope contract changed. Rejects POSIX and Windows drive-qualified absolute paths using normalized containment; binds outcome path and browser/diagnostic evidence to every referenced assertion or observation; and resolves cleanup evidence as cleanup-kind while rejecting empty, dangling, wrong-kind, or contradictory successful-cleanup states. Verified ownedResources:none may finalize only when verified with cleanup evidence. Validation passed: pnpm vitest run test/agent-browser-result.test.ts (26/26), pnpm check, pnpm typecheck, and git diff --check plus untracked-file whitespace checks.

Correction pass: normalized malformed cleanup, assertion, observation, and outcome evidence-id arrays to safe empty arrays before reference traversal. Added four focused no-throw invalid-envelope regressions (missing/invalid cleanup and claim evidence arrays). Verification passed: pnpm vitest run test/agent-browser-result.test.ts (30/30), pnpm check, pnpm typecheck, tracked git diff --check, and untracked-file whitespace checks. Advisory retained: passed results may still include unrelated not-run assertions; this narrow parser correction does not alter that existing contract.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Corrected result-envelope validation to reject POSIX and Windows absolute or drive-qualified evidence paths, require outcome path/evidence agreement with all referenced claims, and require consistent cleanup-kind evidence for successful finalization. Verified ownedResources:none may finalize only when cleanup is verified and evidenced. Revalidated with 26 focused contract tests, pnpm check, pnpm typecheck, and whitespace checks.
<!-- SECTION:FINAL_SUMMARY:END -->
