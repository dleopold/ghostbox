---
id: TASK-79.2
title: conflict-and-precedence-safety
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-26 01:50'
updated_date: '2026-07-26 04:58'
labels: []
dependencies:
  - TASK-78
  - TASK-79.1
parent_task_id: TASK-79
ordinal: 105000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Forbin split child ID: conflict-and-precedence-safety
Root task ID: TASK-79
Immediate parent task ID: TASK-79
Deterministic provenance: forbin-split:v1:e690266ea50621b7241449b911878ca1014c320cc8043344d3b6ddca6b006612

Outcome: Implement conservative unmanaged-file/configuration collision handling and verified global-versus-repository precedence diagnostics.

Delegated parent criteria: #2, #5.

Scope exclusions:
- Do not create or remove managed global artifacts beyond interfaces required for safety checks.
- Do not alter agent prompts, modes, visibility, or permissions.

Verification expectations:
- Run focused conflict, preservation, and precedence tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Parent criterion #2: preserve unmanaged global files/configuration, refuse ambiguous ownership/name conflicts, and report diagnostics.
- [ ] #2 Parent criterion #5: verified global-versus-repository precedence and incompatible-state diagnostics.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Inspect the global-profile ownership and configuration merge interfaces plus focused tests. 2. Add conservative unmanaged configuration/name-collision diagnostics and project-over-global precedence validation without changing profile artifacts. 3. Run focused regression coverage and record criterion evidence.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added a read-only global-profile diagnose interface: it reports documented deep-merge global→project precedence, treats project same-name workflow files as expected source-derived overrides, and refuses malformed non-object config diagnostics without mutation. Coverage classification: update (extended focused global-profile regression coverage). Verified focused tests (10/10), pnpm check, pnpm typecheck, pnpm test (498/498), pnpm build, and git diff --check.

Remediation pass 1 addressed TASK-79.2-project-config-root-path in src/commands/global-profile.ts, src/program.ts, and test/global-profile.test.ts. Project precedence now reads repository-root opencode.json; .opencode/opencode.json is covered as an unsupported decoy while .opencode remains artifact-only. Passed pnpm vitest run test/global-profile.test.ts (10/10), pnpm check, pnpm typecheck, and git diff --check. Task remains In Progress for independent re-review.

Remediation pass 2 addressed TASK-79.2-project-config-root-path and TASK-79.2-artifact-alias-precedence. Added runtime dependency jsonc-parser ^3.3.1; diagnose now reads supported global, repository-root, and later .opencode JSON/JSONC sources in precedence order, rejects every parser error, returns frozen diagnostic arrays, and detects singular/plural agent and command alias collisions by artifact identity. Updated package.json, pnpm-lock.yaml, src/commands/global-profile.ts, and test/global-profile.test.ts. Passed focused tests (11/11), pnpm check, pnpm typecheck, pnpm test (499/499), pnpm build, and git diff --check. Durable README.md/doc-3 precedence and diagnostics documentation remains deferred to TASK-79.5. Task remains In Progress for independent re-review.
<!-- SECTION:NOTES:END -->
