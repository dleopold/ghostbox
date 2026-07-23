---
id: TASK-65.1
title: real-tool-lifecycle
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-22 23:32'
updated_date: '2026-07-23 00:02'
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
- [ ] #1 Parent criterion #1
- [ ] #2 Parent criterion #2
- [ ] #3 Parent criterion #4
- [ ] #4 Parent criterion #5
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add the approved loopback-only fixture with a run-unique marker and one ephemeral interaction. 2. Exercise the shipped direct UI-check CLI using a derived, isolated run scope and capture validated outcome evidence. 3. Run focused lifecycle/fixture verification, verify cleanup, and finalize each mapped criterion from evidence.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Blocked before implementation or browser launch: the approved Direct UI Check Configuration is complete, but this task provides no unique run ID, exact fixture route/assertion, or existing configured fixture at test/fixtures/agent-browser-app/server.mjs. gb-ui-check requires those task-scoped inputs before launch and forbids inference. Preflight only confirmed agent-browser 0.32.3 exposes required capabilities; no app, browser session, artifact, or cleanup resource was created.
<!-- SECTION:NOTES:END -->
