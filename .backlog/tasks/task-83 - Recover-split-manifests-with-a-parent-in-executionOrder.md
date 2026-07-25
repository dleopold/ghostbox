---
id: TASK-83
title: Recover split manifests with a parent in executionOrder
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-25 18:15'
updated_date: '2026-07-25 18:39'
labels:
  - forbin
  - loop
  - split
  - recovery
  - validation
dependencies: []
references:
  - TASK-71
  - TASK-75
  - TASK-79
  - src/commands/forbin-manifest.ts
  - src/features/forbin.ts
  - test/forbin-manifest.test.ts
priority: high
type: bug
ordinal: 101000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
A TASK-79 loop run stopped when an otherwise criterion-complete split proposal listed every generated child followed by the immediate parent in executionOrder. The parent correctly belonged in resultingQueue but not executionOrder. The deterministic validator returned execution-order.incomplete with no orderCorrection and classified the defect terminal, even though removing the exact immediate-parent entry was mechanically unambiguous and required no product, scope, ownership, safety, or queue decision. Extend bounded split self-repair to recognize this narrow shape, revalidate it, and continue without weakening existing fail-closed boundaries. This corrective task is intended to unblock an explicitly authorized same-session continuation of the unchanged TASK-79 -> TASK-80 -> TASK-81 queue after the correction is Done.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A manifest whose executionOrder contains every declared child exactly once plus the exact immediate parent exactly once, and no other entries, is classified as mechanically revision-eligible rather than terminal when its child order is dependency-safe or can be corrected under the existing canonical-order policy
- [x] #2 The computed correction removes only the immediate parent from executionOrder, retains every child exactly once, and preserves the valid parent fan-in entry in resultingQueue
- [x] #3 The corrected envelope passes the normal fresh validation, authorization, generated-task budget, materialization, and queue-recomputation gates within existing retry limits
- [x] #4 Unknown entries, missing or duplicate children, duplicate parent entries, wrong lineage, cycles, ambiguous ordering, stale state, threshold failures, semantic uncertainty, scope expansion, and unsafe conditions remain terminal or owner-gated under existing policy
- [x] #5 Regression coverage reproduces the exact TASK-79 manifest failure and proves bounded continuation, while negative cases prove no broadened correction authority or writes before authorization
- [x] #6 Canonical policy sources, controller and reviser templates, generated artifacts, tests, README, and durable workflow or risk context are synchronized where the corrected contract changes them
- [x] #7 Focused tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass
- [x] #8 Finalization records the correction eligibility, retained terminal safeguards, validation evidence, and a one-line documentation-drift assessment
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Extend split-manifest validation with a narrow immediate-parent-in-executionOrder shape that produces an exact child-only canonical correction while preserving resultingQueue fan-in. 2. Add focused positive and fail-closed regression coverage, including policy, lineage, duplicates, unknown/missing entries, cycles, ambiguity, and authorization/write boundaries already enforced by the loop contract. 3. Synchronize canonical policy prose, controller/reviser source templates, generated artifacts, README, and exact durable workflow/risk context. 4. Run focused manifest/template tests, regenerate managed Forbin artifacts, then run pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check before finalization.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented narrow execution-order.has-immediate-parent detection and correction. Dependency-safe child order is retained while only the parent is removed; dependency-invalid child order still uses the existing canonical correction, and resultingQueue fan-in is preserved. Added validator/CLI regressions for fresh corrected-envelope validation, no-write behavior, duplicates, missing/unknown entries, wrong lineage, cycles, ambiguous ordering, and policy overages. Coverage choice: update, because the validator contract and fail-closed boundary changed. Focused manifest tests, template tests, typecheck, and pnpm check pass; managed Forbin artifacts were regenerated from source.

Final validation: pnpm vitest run test/forbin-manifest.test.ts (47 passed); pnpm vitest run test/init.test.ts -t 'forbin templates' (53 passed, 149 skipped); pnpm check; pnpm typecheck; pnpm test (443 passed); pnpm build; and git diff --check all passed. Fresh corrected-envelope and CLI no-write regressions passed. Documentation impact: source-generated-sync plus durable-doc-drift; source templates/generated artifacts/README/tests were synchronized directly, and one bounded Scribe handoff updated and reread doc-3 and doc-4. No durable decision or managed AGENTS.md drift remains.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added bounded recovery for split manifests that list every child plus the exact immediate parent in executionOrder. The validator now emits a distinct revision-eligible defect only when it can return an exact correction: dependency-safe child order is retained while the parent alone is removed, or the existing canonical policy corrects a dependency-invalid order; resultingQueue fan-in remains intact. Unknown, incomplete, duplicate, wrong-lineage, cyclic, ambiguous, stale, threshold, semantic, scope, and unsafe cases remain terminal or gated. Added validator and CLI no-write regressions, synchronized policy/templates/generated artifacts/README, and updated durable workflow/risk docs. Verified with focused tests, pnpm check, pnpm typecheck, all 443 tests, pnpm build, and git diff --check.
<!-- SECTION:FINAL_SUMMARY:END -->
