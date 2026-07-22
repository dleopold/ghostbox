---
id: TASK-64
title: Enforce direct UI-check scenarios and structured results
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-22 16:08'
updated_date: '2026-07-22 22:50'
labels:
  - agent-browser
  - ui-check
  - forbin
  - workflow
  - validation
dependencies:
  - TASK-63
references:
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - src/features/agents.ts
  - test/init.test.ts
  - test/agent-browser-workflow.test.ts
priority: high
type: feature
ordinal: 53000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Make direct agent-browser checks follow explicit scenario outcomes and produce validated, outcome-linked result envelopes instead of relying on free-form agent summaries. Integrate those validated results with normal Forbin and forbin-loop finalization while distinguishing machine assertions from agent observations and preserving existing safety and serial queue semantics.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Each run records the task-specific paths, expected outcomes, permitted interactions, and required approvals before browser interaction begins
- [x] #2 The managed workflow requires a fresh snapshot before reference-based interaction, refreshes references after material page changes, evaluates explicit outcomes, and collects bounded diagnostics for failures or uncertainty
- [x] #3 The result schema distinguishes machine-evaluated assertions from agent observations and represents passed, partial, failed, blocked, unsafe, and application-safety-stop outcomes without collapsing them into a generic browser failure
- [x] #4 Every claimed outcome links to the relevant path, assertion or observation, browser evidence, diagnostic evidence, approval record, and cleanup result
- [x] #5 A validator rejects missing required fields, invalid evidence paths, mismatched task or run identities, contradictory statuses, unsupported approvals, passed outcomes without sufficient evidence, and successful finalization without verified owned-resource cleanup
- [x] #6 Normal Forbin and gb-task-runner consume validated results, and forbin-loop preserves its existing stop, resume, and dependency-skip behavior for every non-done terminal state
- [x] #7 Agent scratch output and raw browser transcripts remain bounded and are not substituted for the structured final result or streamed through loop handoffs
- [x] #8 Automated coverage includes successful machine assertions, observation-only partial results, assertion failure, browser diagnostics, application safety stops, malformed envelopes, identity mismatch, missing cleanup evidence, and loop propagation
- [x] #9 Managed templates, generated artifacts, focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check remain synchronized and pass
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Parent reconciliation: re-read TASK-63 and TASK-64.1-.5; TASK-63 and all serial children are Done. Integrated diff confirms validated-result CLI, fail-closed template consumption, structured non-done propagation, and focused matrix. Parent verification passed: pnpm vitest run test/agent-browser-result.test.ts test/init.test.ts (209/209); pnpm check; pnpm typecheck; pnpm test (311/311); pnpm build; git diff --check. Test disposition: retain; no reconciliation edits. Direct UI check not requested, so no configuration discovery or browser tooling ran. Controller-provided reviews for TASK-64.2, corrected .3, and .5 passed; .4 was test-only.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Reconciled TASK-64 across prerequisite TASK-63 and children TASK-64.1-.5. All nine original criteria are supported by the integrated focused suite (209/209), pnpm check, pnpm typecheck, full pnpm test (311/311), pnpm build, and git diff --check. No reconciliation edits were needed; direct UI validation was not requested or run.
<!-- SECTION:FINAL_SUMMARY:END -->
