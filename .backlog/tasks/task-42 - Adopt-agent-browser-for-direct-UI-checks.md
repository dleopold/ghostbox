---
id: TASK-42
title: Adopt agent-browser for direct UI checks
status: To Do
assignee:
  - '@forbin'
created_date: '2026-07-18 20:45'
updated_date: '2026-07-18 20:50'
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
Replace Ghostbox’s Playwright-MCP-oriented `gb-ui-debug` execution model with a managed agent-browser CLI workflow for task-scoped direct checks of local web applications. The workflow should let an execution agent start or reuse an explicitly identified safe local app instance, wait for readiness, exercise requested interaction paths, capture concise evidence, and clean up every process and browser session it owns. Prefer repository-declared launch/readiness information and use an explicit task- or user-provided command and URL as fallback; do not silently guess credentials, production targets, or stateful setup. Ghostbox must not silently install a global agent-browser binary. The suggested approach is advisory: Forbin should validate CLI capabilities, lifecycle mechanics, and integration points against current code before implementation.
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
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight: needs-split. This task spans managed skill/template migration, agent-browser capability/version contract, safe app lifecycle and interruption cleanup, concurrency/session/artifact isolation, evidence semantics, approval gates, deterministic fixture/integration coverage, and repository/Backlog documentation. These are cross-cutting safety and contract surfaces with 11 acceptance criteria; executing them as one pass would exceed bounded single-task scope. No source or generated-template files were modified. Worktree preflight was clean (main ahead 4).
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Not implemented: requires approved subdivision before safe execution. Returned to To Do because this Backlog configuration has no needs-split terminal status.
<!-- SECTION:FINAL_SUMMARY:END -->
