---
id: TASK-42
title: Establish the managed agent-browser skill contract
status: Done
assignee:
  - '@forbin'
created_date: '2026-07-18 20:45'
updated_date: '2026-07-18 21:03'
labels:
  - workflow
  - testing
  - frontend
  - agent-browser
dependencies: []
references:
  - src/features/forbin.ts
  - src/features/permissions.ts
  - test/init.test.ts
  - 'https://github.com/vercel-labs/agent-browser'
priority: high
ordinal: 34000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Replace the Playwright-MCP-oriented gb-ui-debug foundation with a managed agent-browser CLI contract. This slice owns the installed skill interface, non-mutating availability and compatibility preflight, required invocation inputs, structured outcomes, baseline session and evidence conventions, and safety gates. It must not silently install or repair global tooling. App-process lifecycle mechanics are deferred to TASK-45, deterministic end-to-end validation and broad documentation to TASK-46, and Forbin trigger policy to TASK-43.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Focused managed-template tests cover agent-browser-first output, missing and incompatible CLI results, invocation and result fields, evidence semantics, safety gates, and managed-file overwrite protection
- [x] #2 The managed gb-ui-debug skill uses agent-browser CLI as its primary browser interface and no longer instructs agents to use Playwright MCP for normal direct UI checks
- [x] #3 The workflow performs a non-mutating agent-browser availability and version or capability check and returns an actionable blocked or incompatible result without silently installing packages, repairing browsers, or changing global tooling
- [x] #4 The skill defines explicit required inputs and a structured result envelope for passed, failed, blocked, and unsafe checks, including concise diagnostics, exercised paths, and evidence or artifact locations
- [x] #5 The contract defines explicit per-run session, namespace, and artifact-path conventions plus outcome-focused page, console, network, screenshot, HAR, or trace evidence semantics without treating screenshots alone as proof
- [x] #6 Real accounts, credentials, production systems, destructive submissions, payments, external messages, migrations, and shared persisted data remain approval-gated or blocked
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Replace the managed gb-ui-debug template with an agent-browser CLI-first, opt-in contract that defines non-mutating compatibility preflight, required inputs, outcome envelope, isolated session/artifact conventions, evidence rules, and approval gates. 2. Add focused template/install tests for contract fields, missing/incompatible preflight outcomes, safety rules, and unmanaged skill overwrite protection. 3. Run focused Vitest plus repository diagnostics, then record verified acceptance criteria and finalization evidence.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Rescoped with explicit user approval after needs-split preflight. This is the first executable slice in TASK-42 -> TASK-45 -> TASK-46; prior umbrella criteria were reassigned across that chain.

Implemented the managed agent-browser-first gb-ui-debug contract and added focused template plus unmanaged-overwrite coverage. Test disposition: add — the new managed contract needs regression checks for required preflight, result, safety, evidence, and ownership fields. Validation passed: pnpm vitest run test/init.test.ts (143 tests), pnpm check, pnpm typecheck; git diff --check passed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Established the managed agent-browser-first gb-ui-debug contract with non-mutating availability/compatibility preflight, structured outcomes, isolated run conventions, evidence rules, and approval gates. Added focused contract/install overwrite tests. Verified with pnpm vitest run test/init.test.ts (143 passed), pnpm check, pnpm typecheck, and git diff --check. Documentation drift: TASK-46 owns broad workflow documentation; consider /map-repo after the milestone.
<!-- SECTION:FINAL_SUMMARY:END -->
