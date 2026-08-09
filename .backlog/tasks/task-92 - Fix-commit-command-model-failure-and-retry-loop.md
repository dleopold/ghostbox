---
id: TASK-92
title: Fix commit command model failure and retry loop
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-09 19:26'
labels: []
dependencies: []
type: bug
ordinal: 142000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Restore reliable /commit and /commit-push execution after the configured DeepSeek model began returning a region-gated 403 with zero tokens/tool calls, and remove the synthetic subtask continuation path that amplified the empty result into repeated dispatches. Preserve hidden commit-only agent permissions and unrelated worktree changes.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The repository model overrides for gb-committer and gb-commit-pusher use an accessible supported model and variant consistent with the source model policy
- [ ] #2 /commit and /commit-push execute their selected hidden commit agent directly without creating a command subtask or synthetic parent continuation
- [ ] #3 Commit agents remain unavailable to ordinary Task delegation and retain their commit-only and push boundaries
- [ ] #4 Generated artifacts, README guidance, and automated tests match the direct terminal command contract
- [ ] #5 Focused and full verification pass, and the user is told to restart OpenCode before runtime smoke testing
<!-- AC:END -->
