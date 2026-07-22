---
id: TASK-63
title: Automate owned direct UI-check resource lifecycle
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-22 16:08'
updated_date: '2026-07-22 21:28'
labels:
  - agent-browser
  - ui-check
  - cli
  - lifecycle
  - testing
dependencies:
  - TASK-62
references:
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - test/agent-browser-workflow.test.ts
  - .opencode/skills/gb-ui-check/SKILL.md
priority: high
type: feature
ordinal: 52000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Move direct UI-check application startup, bounded readiness, agent-browser scoping, ownership tracking, and cleanup from managed prose into executable Ghostbox lifecycle behavior. The workflow must preserve approved reusable-app and safety boundaries while ensuring every resource actually owned by a run is tracked and verified clean.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 An approved run can start the target application in a uniquely tracked process group and reach a configured readiness probe within a bounded timeout before browser interaction begins
- [x] #2 Every agent-browser operation uses the run-reserved session, namespace, socket, profile, and artifact locations without relying on global or ambient browser state
- [x] #3 Reusable applications are explicitly identified as unowned while the browser session, profile, evidence capture, and other resources created by the check remain owned and subject to cleanup
- [x] #4 Success, browser failure, application failure, readiness timeout, command timeout, interruption, and cancellation all trigger scoped cleanup of every owned browser and application resource
- [x] #5 Cleanup verifies owned browser sessions and daemons are closed, owned processes have exited, owned ports are closed, and temporary ownership state is removed without invoking global close-all or kill-all behavior
- [x] #6 A later run can detect and safely recover only stale resources attributable to the same recorded scope while preserving unrelated sessions, processes, profiles, and artifacts
- [x] #7 Safety-sensitive workarounds and application interaction boundaries require explicit current approval and cannot be inferred from persisted defaults or prior runs
- [x] #8 Automated coverage exercises owned and reused apps, readiness failure, browser failure, interruption, stale recovery, partial cleanup failure, concurrent scopes, and preservation of unrelated resources
- [x] #9 Focused tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass for the changed lifecycle and CLI surfaces
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Re-read TASK-63, TASK-62, and TASK-63.1 through TASK-63.5, confirming the serial dependency graph and accepted cumulative worktree baseline. 2. Inspect the integrated owned-application, scoped-operation, cleanup, stale-recovery, and approval-boundary behavior plus focused regression matrix without implementation changes. 3. Run parent-level focused lifecycle tests and required pnpm check, pnpm typecheck, pnpm test, pnpm build, and tracked/untracked whitespace validation. 4. Check each original acceptance criterion only from objective evidence; record reconciliation notes/final summary and mark TASK-63 Done only if all evidence passes.
<!-- SECTION:PLAN:END -->
