---
id: TASK-65.3
title: workflow-guidance
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-22 23:32'
updated_date: '2026-07-23 14:03'
labels: []
dependencies:
  - TASK-64
  - TASK-65.1
parent_task_id: TASK-65
ordinal: 74000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Manifest child ID: workflow-guidance
Root task ID: TASK-65
Immediate parent task ID: TASK-65
Inherited prerequisites: TASK-64

Outcome:
Synchronize gb-ui-check, Forbin, AGENTS, README, and durable workflow and risk guidance.

Mapped parent acceptance criteria: #6

Scope exclusions:
- Documentation and templates only.

Verification expectations:
- Verify workflow guidance synchronization.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Parent criterion #6
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Synchronize managed gb-ui-check and Forbin guidance with the executable preflight, scoped lifecycle, result, and cleanup contracts. 2. Update compact AGENTS and README guidance with the same opt-in, compatibility, evidence, and safety boundaries. 3. Update doc-3 and doc-4 through Backlog CLI with lifecycle troubleshooting and risk controls; verify generated-template synchronization and documentation consistency.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Synchronized normal Forbin, loop-controller, task-runner, and gb-ui-check template guidance with the executable >=0.1.0 <1.0.0 capability gate, scoped lifecycle, structured outcomes, and cleanup rules; updated AGENTS, README, doc-3, and doc-4 through Backlog CLI. Validation passed: pnpm vitest run test/init.test.ts (177/177), pnpm check, pnpm typecheck, and git diff --check. Test disposition: none; existing init/template coverage verifies managed-template installation and focused synchronization inspection covered the documentation surfaces. Direct UI check not requested, so no configuration discovery or browser tooling ran.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Synchronized gb-ui-check and Forbin controller/worker guidance, AGENTS.md, README.md, and durable workflow/risk guides with the supported agent-browser compatibility gate, isolated lifecycle, structured result meanings, safety boundaries, and cleanup rules. Verified with pnpm vitest run test/init.test.ts (177/177), pnpm check, pnpm typecheck, and git diff --check. Documentation drift: none identified in this scoped surface; /map-repo remains recommended after the TASK-65 milestone.
<!-- SECTION:FINAL_SUMMARY:END -->
