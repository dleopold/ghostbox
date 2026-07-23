---
id: TASK-65.1
title: real-tool-lifecycle
status: Done
assignee:
  - '@gb-task-runner'
created_date: '2026-07-22 23:32'
updated_date: '2026-07-23 00:33'
labels: []
dependencies:
  - TASK-64
parent_task_id: TASK-65
ordinal: 72000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Manifest child ID: real-tool-lifecycle
Root task ID: TASK-65
Immediate parent task ID: TASK-65
Inherited prerequisites: TASK-64

Outcome:
Exercise the shipped direct UI-check CLI against the hermetic fixture and prove successful lifecycle, near-limit paths, safety isolation, evidence, structured results, and owned-resource cleanup.

Mapped parent acceptance criteria: #1, #2, #4, #5

Scope exclusions:
- Do not change managed guidance or add unrelated browser backends.

Verification expectations:
- Run focused real-tool and fixture lifecycle checks.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Parent criterion #1
- [x] #2 Parent criterion #2
- [x] #3 Parent criterion #4
- [x] #4 Parent criterion #5
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add the approved loopback-only fixture with a run-unique marker and one ephemeral interaction. 2. Exercise the shipped direct UI-check CLI using a derived, isolated run scope and capture validated outcome evidence. 3. Run focused lifecycle/fixture verification, verify cleanup, and finalize each mapped criterion from evidence.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Blocked before implementation or browser launch: the approved Direct UI Check Configuration is complete, but this task provides no unique run ID, exact fixture route/assertion, or existing configured fixture at test/fixtures/agent-browser-app/server.mjs. gb-ui-check requires those task-scoped inputs before launch and forbids inference. Preflight only confirmed agent-browser 0.32.3 exposes required capabilities; no app, browser session, artifact, or cleanup resource was created.

Implemented a loopback-only fixture plus opt-in real-tool lifecycle runner. Final direct check task-65-1-20260723-1834 passed with a 104-byte reserved socket path, isolated browser profile/session/namespace, fresh marker snapshot, one fixture-only click, refreshed state assertion, and verified owned cleanup. Earlier pre-navigation socket-limit attempts were scoped to their exact owned app ports and cleaned before the final run. Validation: 33 focused tests; pnpm check; pnpm typecheck; pnpm build; git diff --check; built gb ui-check validate-result valid:true. Test disposition: add — fixture behavior has a focused regression test; real browser lifecycle remains explicitly invoked because direct UI checks are opt-in.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added the approved hermetic agent-browser fixture and explicit lifecycle runner. Final run task-65-1-20260723-1834 passed through the shipped validator with outcome-linked browser, diagnostic, and cleanup evidence under .artifacts/ui-check; all owned resources were verified released.
<!-- SECTION:FINAL_SUMMARY:END -->
