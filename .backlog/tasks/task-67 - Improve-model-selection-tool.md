---
id: TASK-67
title: Select OpenCode model variants as effort
status: In Progress
assignee: []
created_date: '2026-07-22 19:49'
updated_date: '2026-07-23 19:32'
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
Make gb model expose the OpenCode provider/model-specific variant that represents reasoning effort. Users must be able to inspect, select, and clear a variant without treating effort as a provider-agnostic field; persistent agent defaults and temporary active-session overrides must remain distinct.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 gb model and its TUI let a user inspect, select, and clear a variant for an exact provider/model, with clear behavior when the model has no selectable variants.
- [ ] #2 The feature treats effort as an OpenCode variant name, not a universal effort enum or a universally written reasoningEffort field; provider/model-specific option mapping remains owned by OpenCode.
- [ ] #3 Persistent selection writes the target agent model plus variant in .opencode/opencode.json while preserving unrelated configuration, existing precedence rules, and clear restart-required messaging.
- [ ] #4 The active-session model-router can apply and clear a temporary variant override together with the selected model without writing persistent configuration; process exit still clears all session overrides.
- [ ] #5 Validation and display use available exact provider/model data where possible, distinguish unavailable, unknown, and unsupported variants clearly, and avoid claiming stronger compatibility guarantees than OpenCode provides.
- [ ] #6 Model policy, command help, effective-assignment display, managed artifacts, README, and compact workflow guidance stay synchronized.
- [ ] #7 Focused command, model-policy, TUI, and router tests cover persistence, clearing, precedence, session behavior, unavailable variants, and invalid or unsupported selections; pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Final summary records the selected OpenCode variant semantics, compatibility limits, and a one-line documentation-drift assessment.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Re-read the current pinned OpenCode configuration and runtime contracts, then define a single Ghostbox vocabulary and validation boundary for provider/model-specific variants. Do not introduce a provider-agnostic effort field.
2. Extend the persistent model command, TUI, policy handling, effective-assignment display, and managed configuration update path so an agent model and variant can be inspected, selected, and cleared without losing unrelated config or precedence behavior.
3. Extend the active-session router envelope and tools to carry a temporary variant with its model override, preserving the strict temporary-versus-persistent distinction and conservative hook behavior.
4. Synchronize CLI help, generated guidance, README, and compact durable workflow text; update or add focused coverage for command, policy, TUI, router, validation, and compatibility boundaries.
5. Run focused model tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check; finish with a documentation-drift note and recommend /map-repo after the milestone if durable context changed.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Execution blocker (2026-07-23): current official OpenCode contracts support persistent agent model+variant and exact variant discovery via config/providers, but current plugin hooks do not support replacing provider/model/variant for an active session. chat.params changes request parameters only; chat.message cannot mutate selection. AC #4 therefore conflicts with the current API unless the owner selects a revised persistent-only/feature-gated contract, a pinned older compatibility target, or expanded server/session integration scope. No TASK-67 implementation edits were made.
<!-- SECTION:NOTES:END -->
