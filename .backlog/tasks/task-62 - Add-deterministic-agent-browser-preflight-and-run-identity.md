---
id: TASK-62
title: Add deterministic agent-browser preflight and run identity
status: In Progress
assignee: []
created_date: '2026-07-22 16:08'
updated_date: '2026-07-22 16:13'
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
- [ ] #1 The direct UI-check CLI enforces an explicit tested agent-browser compatibility policy and validates every capability required by the managed workflow
- [ ] #2 Browser launch and sandbox diagnostics run before the target application starts and classify compatible, incompatible, blocked, and safety-sensitive approval-required outcomes distinctly
- [ ] #3 Run, session, and namespace identities are concise, deterministic, collision-safe, and valid when the repository and artifact paths approach host Unix socket limits
- [ ] #4 Socket, profile, and artifact locations are reserved atomically inside approved scoped roots without overwriting another active or preserved run
- [ ] #5 Failed or unsafe preflight leaves no target app, browser session, browser daemon, profile, ownership marker, or unmanaged artifact behind
- [ ] #6 Preflight emits a versioned machine-readable result containing tool version, capability results, derived identities, paths, approval classification, and actionable failure details
- [ ] #7 Automated coverage includes supported and unsupported versions, missing capabilities, long worktree paths, identity collisions, sandbox failure, stale diagnostic state, and clean retry behavior
- [ ] #8 Focused tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass for the changed CLI and package surfaces
<!-- AC:END -->
