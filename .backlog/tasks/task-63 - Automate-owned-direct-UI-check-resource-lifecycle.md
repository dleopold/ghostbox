---
id: TASK-63
title: Automate owned direct UI-check resource lifecycle
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-22 16:08'
updated_date: '2026-07-22 21:29'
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

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Parent reconciliation: re-read TASK-62 and TASK-63.1 through TASK-63.5; the expected serial graph TASK-63.1 -> .2 -> .3 -> .4 -> .5 is Done, with TASK-62 Done. Integrated lifecycle inspection and parent evidence: pnpm vitest run test/agent-browser-application.test.ts test/agent-browser-preflight.test.ts test/agent-browser-operation.test.ts --reporter=verbose (63/63); pnpm check; pnpm typecheck; pnpm test (277/277); pnpm build; git diff --check; git diff --no-index --check /dev/null src/commands/agent-browser-operation.ts; and git diff --no-index --check /dev/null test/agent-browser-operation.test.ts—all passed. Test disposition: retain the focused lifecycle matrix because it directly defends criteria 1–8; no implementation edits were made during reconciliation. Direct UI check was not requested, so no configuration discovery or browser tooling ran. Review trigger evidence: controller supplied passed safety reviews for TASK-63.2–.4; this reconciliation role did not invoke a reviewer. TASK-64 remains To Do and was not started.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Reconciled TASK-63 across completed children TASK-63.1–.5 and prerequisite TASK-62. All nine parent criteria are evidenced by the focused lifecycle suite (63/63), pnpm check, pnpm typecheck, full pnpm test (277/277), pnpm build, and tracked/untracked whitespace checks. No implementation was changed during reconciliation; direct UI validation was not requested or run.
<!-- SECTION:FINAL_SUMMARY:END -->
