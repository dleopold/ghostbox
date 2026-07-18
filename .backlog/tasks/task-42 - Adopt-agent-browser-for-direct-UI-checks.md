---
id: TASK-42
title: Establish the managed agent-browser skill contract
status: To Do
assignee:
  - '@forbin'
created_date: '2026-07-18 20:45'
updated_date: '2026-07-18 20:57'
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
- [ ] #1 The managed `gb-ui-debug` skill uses agent-browser CLI as its primary browser interface and no longer instructs agents to use Playwright MCP for normal direct UI checks
- [ ] #2 The workflow checks agent-browser availability before use and returns an actionable blocked result when unavailable, without silently installing packages or changing global tooling
- [ ] #3 App startup prefers repository-declared command, URL, readiness, environment, and cleanup information; an explicit task- or user-provided command and URL is supported as the fallback
- [ ] #4 Any app process started by the workflow has tracked ownership, bounded readiness waiting, captured diagnostics, and cleanup on success, failure, timeout, or agent interruption where the host permits cleanup
- [ ] #5 Each check uses an isolated task- or worktree-scoped agent-browser session and artifact location, with documented collision handling for concurrent worktrees, ports, profiles, and test data
- [ ] #6 The workflow can verify explicit expected outcomes and collect the minimum relevant evidence from page state, console errors, network failures, screenshots, HAR, or trace output without treating screenshots alone as proof
- [ ] #7 Real accounts, credentials, production systems, destructive submissions, payments, external messages, migrations, and shared persisted data remain approval-gated or blocked
- [ ] #8 Automated coverage verifies managed-template output, availability failure, configured and explicit startup paths, readiness failure, session isolation, evidence reporting, and cleanup behavior
- [ ] #9 A deterministic local fixture or equivalent integration check demonstrates launch, readiness, browser interaction, failure evidence, browser cleanup, and app-process cleanup
- [ ] #10 Source templates, regenerated managed artifacts, README/AGENTS guidance, and relevant Backlog durable docs are consistent with the agent-browser workflow and retain managed-file safety
- [ ] #11 The workflow defines a tested agent-browser version or capability contract and reports an actionable incompatibility instead of assuming every installed CLI exposes the required commands
- [ ] #12 Focused managed-template tests cover agent-browser-first output, missing and incompatible CLI results, invocation and result fields, evidence semantics, safety gates, and managed-file overwrite protection
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Rescoped with explicit user approval after needs-split preflight. This is the first executable slice in TASK-42 -> TASK-45 -> TASK-46; prior umbrella criteria were reassigned across that chain.
<!-- SECTION:NOTES:END -->
