---
id: TASK-67
title: Select OpenCode model variants as effort
status: In Progress
assignee: []
created_date: '2026-07-22 19:49'
updated_date: '2026-07-23 20:06'
labels:
  - model
  - opencode
  - cli
  - configuration
dependencies: []
references:
  - src/commands/model.ts
  - src/commands/model-tui.ts
  - src/features/model-policy.ts
  - src/features/model-router.ts
  - src/program.ts
  - test/init.test.ts
  - 'https://opencode.ai/docs/models/'
  - 'https://opencode.ai/docs/agents/'
  - 'https://opencode.ai/docs/cli/'
priority: high
type: feature
ordinal: 66000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Make gb model expose the OpenCode provider/model-specific variant that represents reasoning effort. Users must be able to inspect, select, and clear a persistent variant without treating effort as a provider-agnostic field. Changes may require restarting OpenCode; active-session variant overrides are explicitly out of scope.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 gb model and its TUI let a user inspect, select, and clear a variant for an exact provider/model, with clear behavior when the model has no selectable variants.
- [x] #2 The feature treats effort as an OpenCode variant name, not a universal effort enum or a universally written reasoningEffort field; provider/model-specific option mapping remains owned by OpenCode.
- [x] #3 Persistent selection writes the target agent model plus variant in .opencode/opencode.json while preserving unrelated configuration, existing precedence rules, and clear restart-required messaging.
- [x] #4 The feature does not promise or perform active-session variant overrides; restarting OpenCode is the supported activation path, and existing temporary model-router behavior is not expanded for variants.
- [x] #5 Validation and display use available exact provider/model data where possible, distinguish unavailable, unknown, and unsupported variants clearly, and avoid claiming stronger compatibility guarantees than OpenCode provides.
- [x] #6 Model policy, command help, effective-assignment display, managed artifacts, README, and compact workflow guidance stay synchronized.
- [x] #7 Focused command, model-policy, TUI, and discovery tests cover persistence, clearing, precedence, restart messaging, unavailable variants, and invalid or unsupported selections; pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Final summary records the selected OpenCode variant semantics, compatibility limits, and a one-line documentation-drift assessment.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Use current OpenCode config/providers metadata when available to discover exact provider/model variant keys; preserve conservative fallback behavior when metadata is unavailable. 2. Extend persistent gb model commands, effective display, and TUI state so users can inspect, select, and clear an opaque variant paired with an exact provider/model while preserving unrelated configuration and precedence. 3. Keep activation restart-based and do not extend temporary active-session router overrides for variants. 4. Synchronize model policy, CLI help, managed guidance, README, and focused tests without claiming universal effort semantics. 5. Run focused model/discovery/TUI tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check; finish with independent review.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Execution blocker (2026-07-23): current official OpenCode contracts support persistent agent model+variant and exact variant discovery via config/providers, but current plugin hooks do not support replacing provider/model/variant for an active session. chat.params changes request parameters only; chat.message cannot mutate selection. AC #4 therefore conflicts with the current API unless the owner selects a revised persistent-only/feature-gated contract, a pinned older compatibility target, or expanded server/session integration scope. No TASK-67 implementation edits were made.

Owner decision (2026-07-23): persistent gb model CLI/TUI behavior is the goal; restarting OpenCode is acceptable, and active-session variant override is not required. This explicitly replaces the former active-session variant acceptance criterion and unblocks implementation against the current OpenCode plugin contract.

Implementation slice complete: added persistent set-variant and clear-variant commands, exact-model opaque variant validation with explicit unverified fallback, TUI variant selection and variant-only clearing, verbose metadata parsing with basic model-list fallback, and synchronized README/compact repo guidance. Existing model-router active-session behavior was retained unchanged. Coverage decision: update, because new persistence, discovery fallback, validation, restart messaging, and TUI state transitions are externally visible. Verification: focused model tests 51 passed; pnpm check passed; pnpm typecheck passed; pnpm test passed (392/392); pnpm build passed; git diff --check passed. Compatibility remains limited to parseable OpenCode metadata; unavailable metadata permits opaque persistence only with explicit unverified messaging.

Review/remediation complete: independent reviewer initially found inherited-model clearing, draft display, TUI restart output, and opaque-name validation gaps; remediation fixed them. Re-review then found exact model pairing for non-null inherited variant selection and lower-precedence display gaps; EffectiveModelTableRow now tracks inherited model/variant/source, non-null selections persist exact model+variant, and clear operations project inherited assignments. Final reviewer verdict: pass, no must-fix findings. Final verification: focused model tests 54 passed; pnpm check passed; pnpm typecheck passed; pnpm test passed (395/395 on final rerun); pnpm build passed; git diff --check passed. A TASK-66 token-corruption test failed once, then passed isolated and in the final full rerun; retained as an unrelated flaky-test residual risk.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented persistent OpenCode agent variant selection as opaque exact provider/model metadata: gb model now supports set-variant and clear-variant, the TUI selects and clears variants while preserving precedence and projecting inherited assignments, and all activation messaging requires an OpenCode restart without extending session overrides. Compatibility is validated only when parseable exact-model OpenCode metadata is available; changed or unavailable metadata degrades conservatively and opaque CLI persistence is explicitly marked unverified. Verified by independent review, 54 focused model tests, pnpm check, pnpm typecheck, pnpm test (395/395 final rerun), pnpm build, and git diff --check. Documentation drift: README, command help, and compact repository guidance were synchronized; no known durable documentation drift remains.
<!-- SECTION:FINAL_SUMMARY:END -->
