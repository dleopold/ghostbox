---
id: TASK-79.2
title: conflict-and-precedence-safety
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 01:50'
updated_date: '2026-08-09 17:57'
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
- [x] #1 Parent criterion #2: preserve unmanaged global files/configuration, refuse ambiguous ownership/name conflicts, and report diagnostics.
- [x] #2 Parent criterion #5: verified global-versus-repository precedence and incompatible-state diagnostics.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Revalidate OpenCode configuration source and merge semantics for the supported compatibility range. 2. Harden install ownership checks so newly introduced manifest artifacts are created only when absent and singular/plural agent or command aliases refuse ambiguous unmanaged collisions before writes. 3. Track configuration source provenance and report only verified cross-tier overrides while modeling field-specific merge behavior such as instructions concatenation. 4. Add focused regressions for manifest-subset ownership, alias collisions, global-only conflicts, and instructions merging. 5. Run focused and full verification, obtain fresh independent re-review, then finalize supported acceptance criteria.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added a read-only global-profile diagnose interface: it reports documented deep-merge global→project precedence, treats project same-name workflow files as expected source-derived overrides, and refuses malformed non-object config diagnostics without mutation. Coverage classification: update (extended focused global-profile regression coverage). Verified focused tests (10/10), pnpm check, pnpm typecheck, pnpm test (498/498), pnpm build, and git diff --check.

Remediation pass 1 addressed TASK-79.2-project-config-root-path in src/commands/global-profile.ts, src/program.ts, and test/global-profile.test.ts. Project precedence now reads repository-root opencode.json; .opencode/opencode.json is covered as an unsupported decoy while .opencode remains artifact-only. Passed pnpm vitest run test/global-profile.test.ts (10/10), pnpm check, pnpm typecheck, and git diff --check. Task remains In Progress for independent re-review.

Remediation pass 2 addressed TASK-79.2-project-config-root-path and TASK-79.2-artifact-alias-precedence. Added runtime dependency jsonc-parser ^3.3.1; diagnose now reads supported global, repository-root, and later .opencode JSON/JSONC sources in precedence order, rejects every parser error, returns frozen diagnostic arrays, and detects singular/plural agent and command alias collisions by artifact identity. Updated package.json, pnpm-lock.yaml, src/commands/global-profile.ts, and test/global-profile.test.ts. Passed focused tests (11/11), pnpm check, pnpm typecheck, pnpm test (499/499), pnpm build, and git diff --check. Durable README.md/doc-3 precedence and diagnostics documentation remains deferred to TASK-79.5. Task remains In Progress for independent re-review.

Finalization re-review found three must-fix issues: manifest-subset upgrades can adopt existing unrecorded marker-bearing artifacts; singular/plural workflow aliases are not refused during installation; and override reporting conflates source tiers and treats instructions arrays as replacement. Task-size preflight: ready (bounded to global-profile safety logic and focused tests). Coverage classification: update. Finalization paused for bounded remediation and fresh re-review.

Remediation pass 3 implemented bounded fixes in src/commands/global-profile.ts and test/global-profile.test.ts. Install preflight now refuses existing unrecorded manifest-subset artifacts and singular/plural agent/command aliases before writes. Diagnostics classify exact global/project sources, include v1.18.5 legacy global config.json as source-derived compatibility input, merge global files separately, model project instructions concatenation, and report only cross-tier replacements. Added focused regressions for all three reviewer findings. Passed focused global-profile tests (16/16), pnpm check, pnpm typecheck, and git diff --check.

Final verification: fresh independent re-review passed with no must-fix, should-fix, or nit findings and confirmed AC1/AC2. Passed focused global-profile tests 16/16, pnpm check, pnpm typecheck, pnpm build, and git diff --check. On host Node v24.18.0, unsuppressed pnpm test reached 785/787 with only two unrelated agent-browser-preflight stderr assertions failing because Node emits DEP0190; the isolated suite reproduced that environment warning, while NODE_OPTIONS=--no-deprecation pnpm test passed 787/787. Documentation drift: no new durable drift in this child; README/doc-3 ownership and precedence synchronization remains explicitly assigned to TASK-79.5. Unrelated dirty worktree changes were preserved.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Finalized conservative global-profile collision and precedence safety. Installation now refuses unrecorded manifest-subset adoption and singular/plural workflow alias collisions before writes; diagnostics preserve exact source provenance, reject malformed JSON/JSONC, model verified global/project ordering and instructions concatenation, and report only cross-tier replacements. Fresh independent review passed with no findings. Verified with global-profile tests 16/16, check, typecheck, build, diff validation, and the full 787-test suite with Node v24 deprecation output suppressed; the unsuppressed run's only two failures were isolated unrelated DEP0190 stderr assertions. Documentation drift remains delegated to TASK-79.5.
<!-- SECTION:FINAL_SUMMARY:END -->
