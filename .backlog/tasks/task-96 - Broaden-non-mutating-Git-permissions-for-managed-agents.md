---
id: TASK-96
title: Broaden non-mutating Git permissions for managed agents
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-14 05:04'
updated_date: '2026-08-14 05:35'
labels:
  - permissions
  - git
  - agents
dependencies:
  - TASK-95
references:
  - src/features/permissions.ts
  - src/features/forbin.ts
  - test/init.test.ts
  - TASK-58
  - 'https://opencode.ai/docs/permissions/'
priority: high
type: enhancement
ordinal: 154000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Reduce unnecessary OpenCode approval prompts by expanding the shared Git inspection permission policy used by managed agents. Most clearly non-mutating Git queries should run without approval, while ambiguous, state-changing, destructive, or privilege-sensitive operations remain approval-gated or denied. This immediate usability work does not replace the longer-term structured read-only tooling investigation in TASK-58.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Managed agents can run a documented broad set of non-mutating Git inspections covering repository state, diffs, history, objects, refs, branches, tags, stash and worktree inspection, submodule status, remote metadata, and configuration reads without approval prompts.
- [ ] #2 Common read-only forms currently missing from the policy, including revision listing and comparison, commit or tag verification, and remote-ref inspection, are explicitly categorized and covered by focused tests.
- [ ] #3 Permission patterns do not accidentally authorize branch or tag mutation, configuration writes, fetch or pull, checkout or switch, restore, reset, clean, stash mutation, worktree mutation, remote mutation, or history-rewriting commands.
- [ ] #4 Commit and push mutations remain limited to their dedicated approved workflows; unusual or ambiguous Git commands continue to request permission rather than being silently broadened.
- [ ] #5 Tests cover representative allowed and approval-gated command forms across every managed permission profile that consumes the shared safe Git policy, including last-match precedence.
- [ ] #6 pnpm check, pnpm typecheck, and the relevant focused test suite pass.
- [ ] #7 The final summary includes a one-line documentation-drift assessment and follows Backlog finalization expectations.
<!-- AC:END -->
