---
id: TASK-65.3
title: workflow-guidance
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-22 23:32'
updated_date: '2026-07-23 14:09'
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
1. Correct lifecycle phase wording so compatibility diagnostics begin only after approved configuration and task inputs; preserve configuration discovery as preflight-free. 2. Restore unrelated canonical doc-3/doc-4 sections and repair the shell-runnable focused test command through Backlog CLI. 3. Run focused template, formatting, type, diff, and targeted consistency verification; record evidence and finalize only if all review findings pass.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Synchronized normal Forbin, loop-controller, task-runner, and gb-ui-check template guidance with the executable >=0.1.0 <1.0.0 capability gate, scoped lifecycle, structured outcomes, and cleanup rules; updated AGENTS, README, doc-3, and doc-4 through Backlog CLI. Validation passed: pnpm vitest run test/init.test.ts (177/177), pnpm check, pnpm typecheck, and git diff --check. Test disposition: none; existing init/template coverage verifies managed-template installation and focused synchronization inspection covered the documentation surfaces. Direct UI check not requested, so no configuration discovery or browser tooling ran.

Corrective resume resolved all controller findings: compatibility diagnostics now begin only after approved configuration and task-specific inputs; configuration discovery explicitly remains preflight-free. Restored the unrelated doc-3/doc-4 canonical sections through Backlog CLI and restored the quoted shell-runnable focused-test pattern. Added explicit template assertions for the phase boundary. Validation passed: pnpm vitest run test/init.test.ts -t "forbin templates|scribe templates|initCommand" (81 passed), pnpm check, pnpm typecheck, targeted consistency search, and git diff --check. Test disposition: update — focused template assertions now defend the configuration-discovery versus execution/resume ordering. Direct UI check not requested; no configuration discovery or browser tooling ran.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Corrective review resume resolved the direct-UI lifecycle phase contradiction across Forbin templates, AGENTS.md, README.md, and doc-3/doc-4: configuration discovery is preflight-free, while compatibility diagnostics begin only in approved execution/resume. Restored unrelated canonical durable guidance and the quoted focused-test pattern. Added regression assertions for the phase boundary. Verified with focused init/template coverage (81 passed), pnpm check, pnpm typecheck, targeted consistency inspection, and git diff --check. Documentation drift: none identified after restoring the durable sections; /map-repo remains recommended after the TASK-65 milestone.
<!-- SECTION:FINAL_SUMMARY:END -->
