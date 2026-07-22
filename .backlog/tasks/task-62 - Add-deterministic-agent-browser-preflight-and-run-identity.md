---
id: TASK-62
title: Add deterministic agent-browser preflight and run identity
status: Done
assignee: []
created_date: '2026-07-22 16:08'
updated_date: '2026-07-22 19:29'
labels:
  - agent-browser
  - ui-check
  - cli
  - workflow
  - testing
dependencies: []
references:
  - src/main.ts
  - src/program.ts
  - src/features/forbin.ts
  - test/agent-browser-workflow.test.ts
  - test/init.test.ts
priority: high
type: feature
ordinal: 51000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Introduce an executable Ghostbox direct UI-check foundation that validates agent-browser compatibility and reserves a safe run scope before any target application starts. This replaces agent-composed version, capability, identity, socket, and artifact preflight steps with deterministic behavior while retaining agent-browser as the only supported interactive backend for this milestone.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The direct UI-check CLI enforces an explicit tested agent-browser compatibility policy and validates every capability required by the managed workflow
- [x] #2 Browser launch and sandbox diagnostics run before the target application starts and classify compatible, incompatible, blocked, and safety-sensitive approval-required outcomes distinctly
- [x] #3 Run, session, and namespace identities are concise, deterministic, collision-safe, and valid when the repository and artifact paths approach host Unix socket limits
- [x] #4 Socket, profile, and artifact locations are reserved atomically inside approved scoped roots without overwriting another active or preserved run
- [x] #5 Failed or unsafe preflight leaves no target app, browser session, browser daemon, profile, ownership marker, or unmanaged artifact behind
- [x] #6 Preflight emits a versioned machine-readable result containing tool version, capability results, derived identities, paths, approval classification, and actionable failure details
- [x] #7 Automated coverage includes supported and unsupported versions, missing capabilities, long worktree paths, identity collisions, sandbox failure, stale diagnostic state, and clean retry behavior
- [x] #8 Focused tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass for the changed CLI and package surfaces
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Re-read TASK-62 and its required completed children, confirming the generated dependency graph and accepted cumulative worktree baseline. 2. Inspect the integrated preflight CLI, compatibility/diagnostic/reservation contract, and automated regression coverage without expanding scope. 3. Run the parent-level focused preflight/CLI suite plus criterion #8 required checks; use their objective outcomes to check each original acceptance criterion. 4. Record reconciliation evidence, final summary, and terminal status only if every original criterion is proved.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Parent reconciliation: re-read TASK-62.1 through TASK-62.5; all are Done with the expected serial graph (.1 -> .2/.3 -> .4 -> .5). Integrated inspection confirmed the non-launching CLI adapter, stdout-only compatibility capture, versioned result contract, diagnostic safety classifications, deterministic bounded identities, and private-root atomic reservation/cleanup. Objective evidence: pnpm vitest run test/agent-browser-preflight.test.ts test/init.test.ts --reporter=verbose (207/207); pnpm check; pnpm typecheck; pnpm test (246/246); pnpm build; git diff --check—all passed. Test disposition: retain existing focused preflight/CLI and full-suite coverage; it directly defends the integrated contract. Direct UI check was not requested, so no configuration discovery or browser tooling occurred. Review trigger evidence: controller review policy is auto; TASK-62.5 repair already received a read-only reviewer pass with no findings; this worker did not invoke review.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Reconciled the completed deterministic agent-browser preflight integration across TASK-62.1–.5. The parent’s eight criteria are verified by focused CLI/preflight tests (207/207), the full suite (246/246), pnpm check, pnpm typecheck, pnpm build, and git diff --check. The direct UI check was not requested or run.
<!-- SECTION:FINAL_SUMMARY:END -->
