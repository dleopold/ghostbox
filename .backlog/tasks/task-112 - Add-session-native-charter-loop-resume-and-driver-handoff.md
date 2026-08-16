---
id: TASK-112
title: Add session-native charter-loop resume and driver handoff
status: To Do
assignee: []
created_date: '2026-08-16 03:18'
labels:
  - workflow
  - loop
  - opencode
  - recovery
dependencies:
  - TASK-109
references:
  - TASK-104
  - src/commands/loop.ts
  - src/program.ts
  - src/features/permissions.ts
  - src/features/loop-plugin.ts
  - src/commands/loop-continuation.ts
  - src/commands/global-profile.ts
  - test/loop.test.ts
  - test/loop-cli.test.ts
  - test/loop-continuation.test.ts
  - test/global-profile.test.ts
priority: high
type: feature
ordinal: 170000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Let the current user resume a parked or interrupted charter directly from the OpenCode session without opening an external terminal. Add an explicit managed /loop-resume command backed by narrowly scoped authority that can inspect loop status and perform exactly one validated resume or driver-handoff transition. Harpua must not gain ambient permission to unpark itself. Preserve all task history and return continuation ownership to the current OpenCode root session.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A current user can invoke /loop-resume from an OpenCode session to resume a parked charter without running a terminal command manually.
- [ ] #2 The same session-native path can reclaim an active charter whose prior driver session was interrupted, without fabricating a checkpoint, resetting a budget, or changing task phase.
- [ ] #3 The command runs through a dedicated narrowly scoped hidden resumer or an equivalently enforced user-authority seam; Harpua cannot invoke that role and retains no ambient permission for gb loop resume.
- [ ] #4 A parked resume preserves the park reason, task status history, phase, iteration and review counters, checkpoints, reconciliation records, branch, permission mode, and charter task order; an optional user decision is recorded safely through file-based input.
- [ ] #5 An interrupted-driver handoff invalidates or replaces the stale driver binding so the current OpenCode root session receives the next code-generated continuation, while unrelated sessions remain excluded.
- [ ] #6 The resume path fails closed for no ledger, completed charter, malformed state, ambiguous multiple drivers, or a state that cannot be safely reclaimed, and reports a bounded actionable error in the invoking session.
- [ ] #7 The command cannot initialize, checkpoint, park, reconcile, advance, edit Backlog, modify project files, commit, push, or expand charter scope.
- [ ] #8 Managed global-profile install, remove, hash verification, collision safety, and restart guidance cover the command and its narrowly scoped agent artifact.
- [ ] #9 Focused tests cover parked resume, active interrupted handoff, optional decision recording, stale-session exclusion, repeat invocation, invalid states, permission isolation, and continuation delivery to the current session.
- [ ] #10 pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass; finalization includes independent review and one documentation-drift line.
<!-- AC:END -->
