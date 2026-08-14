---
id: TASK-95
title: Restore delegated commit command execution
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-14 05:04'
updated_date: '2026-08-14 05:26'
labels:
  - workflow
  - git
  - agents
dependencies: []
references:
  - src/features/forbin.ts
  - src/commands/global-profile.ts
  - test/init.test.ts
  - 'https://opencode.ai/docs/commands/#subtask'
priority: high
type: bug
ordinal: 153000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Restore the dedicated commit workflows to OpenCode child-subtask execution so invoking /commit or /commit-push does not replace the primary foreground turn. Preserve the workflows' approval boundaries and self-contained completion behavior while correcting the regression introduced when command-level subtask dispatch was disabled.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 /commit invokes the hidden gb-committer role as an OpenCode child subtask and returns its result to the primary session.
- [ ] #2 /commit-push invokes the hidden gb-commit-pusher role as an OpenCode child subtask and returns its result to the primary session.
- [ ] #3 Both workflows remain self-contained and do not initiate an additional continuation or implementation turn after reporting their result.
- [ ] #4 Managed global-profile command and agent artifacts install with the corrected dispatch configuration without weakening existing managed-file migration safety.
- [ ] #5 Focused init tests assert delegated dispatch for both commands and pass with pnpm vitest run test/init.test.ts.
- [ ] #6 The final summary includes a one-line documentation-drift assessment and follows Backlog finalization expectations.
<!-- AC:END -->
