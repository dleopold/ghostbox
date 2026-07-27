---
id: TASK-89
title: Stabilize agent-browser SIGTERM cleanup test
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 12:52'
updated_date: '2026-07-27 12:52'
labels: []
dependencies: []
references:
  - test/agent-browser-operation.test.ts
  - src/commands/agent-browser-operation.ts
ordinal: 130000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The full Vitest suite repeatedly fails the agent-browser operation test that expects owned-resource cleanup to complete before a child process preserves host SIGTERM, while the same test passes in isolation. Investigate the suite-only race and make the test deterministically validate the production signal/cleanup contract without weakening that contract or changing unrelated review/remediation behavior.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The SIGTERM cleanup test passes reliably both in isolation and as part of the full test suite
- [ ] #2 The test still proves cleanup completes before the child preserves the host SIGTERM
- [ ] #3 The root race is corrected without arbitrary sleeps or weakening the production cleanup assertion
- [ ] #4 Focused stress/repetition, pnpm check, pnpm typecheck, and the full test suite pass
<!-- AC:END -->
