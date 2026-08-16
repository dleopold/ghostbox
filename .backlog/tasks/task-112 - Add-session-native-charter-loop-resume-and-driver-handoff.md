---
id: TASK-112
title: Add session-native charter-loop resume and driver handoff
status: To Do
assignee: []
created_date: '2026-08-16 03:18'
updated_date: '2026-08-16 03:26'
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
Let the current user resume a parked or interrupted charter directly from the OpenCode session without opening an external terminal. Harpua must recognize an explicit current-user instruction such as continue the loop and route it through narrowly scoped recovery authority; /loop-resume remains the explicit command form. Recovery can inspect status and perform exactly one validated resume, driver handoff, or one-unit exhausted-budget extension. Harpua must not resume autonomously. Preserve all task history and return continuation ownership to the current OpenCode root session.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A current user can invoke /loop-resume from an OpenCode session to resume a parked charter without running a terminal command manually.
- [ ] #2 The same session-native path can reclaim an active charter whose prior driver session was interrupted, without fabricating a checkpoint, resetting a budget, or changing task phase.
- [ ] #3 A parked resume preserves the park reason, task status history, phase, iteration and review counters, checkpoints, reconciliation records, branch, permission mode, and charter task order; an optional user decision is recorded safely through file-based input.
- [ ] #4 An interrupted-driver handoff invalidates or replaces the stale driver binding so the current OpenCode root session receives the next code-generated continuation, while unrelated sessions remain excluded.
- [ ] #5 The resume path fails closed for no ledger, completed charter, malformed state, ambiguous multiple drivers, or a state that cannot be safely reclaimed, and reports a bounded actionable error in the invoking session.
- [ ] #6 The command cannot initialize, checkpoint, park, reconcile, advance, edit Backlog, modify project files, commit, push, or expand charter scope.
- [ ] #7 Managed global-profile install, remove, hash verification, collision safety, and restart guidance cover the command and its narrowly scoped agent artifact.
- [ ] #8 Focused tests cover parked resume, active interrupted handoff, optional decision recording, stale-session exclusion, repeat invocation, invalid states, permission isolation, and continuation delivery to the current session.
- [ ] #9 pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass; finalization includes independent review and one documentation-drift line.
- [ ] #10 An explicit current-user instruction such as continue the loop is sufficient in Harpua to invoke the same narrowly scoped session-native recovery path as /loop-resume; no duplicate terminal command or approval question is required.
- [ ] #11 For a budget-exhaustion park, continue adds exactly one implementation iteration or one review cycle to the exhausted per-task allowance, records the authorization, preserves the consumed counter and all history, and resumes the task.
- [ ] #12 Bare continue does not resume unsafe, invalidated, needs-split, rejected-permission, or other decision-bearing parks; Harpua reports the specific decision still required.
- [ ] #13 The recovery path uses a dedicated narrowly scoped hidden resumer or equivalently enforced authority seam; Harpua may invoke it only in direct response to an explicit current-user continue instruction and cannot invoke gb loop resume through ordinary autonomous loop execution.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Draft Plan (advisory — verify TASK-108/TASK-109 decisions and installed OpenCode command semantics at activation).

Verified findings:
- gb loop resume already unparks one parked task, preserves phase, counters, checkpoints, reconciliation, and history, appends an optional note, clears driverSessionID, and rejects when no task is parked.
- Resume is deliberately absent from LOOP_CLI_BASH_PERMISSIONS so the loop orchestrator cannot erase its own stop signal.
- The loop plugin binds continuation to one root driver session; a new session cannot resume an active interrupted charter while the stale driverSessionID remains set.
- Existing /commit and /commit-push commands prove the managed hidden-agent child-subtask pattern, global-profile installation, and stop-after-report behavior.
- Resume notes already support --note-file, avoiding shell metacharacter and command-substitution hazards.

Implementation seams:
- Add a managed /loop-resume command and a hidden gb-loop-resumer agent with default-deny permissions allowing only loop status and the exact resume or handoff forms required by the accepted contract. Harpua must not be able to invoke this hidden agent through ordinary task delegation.
- Extend the validated CLI with an explicit active-driver handoff transition or a carefully specified resume mode; do not overload parked resume ambiguously without tests and status-specific messages.
- Preserve parked-state semantics while making active interruption recovery clear: no checkpoint, budget, phase, review, reconciliation, or Backlog mutation.
- Ensure the command result returns to the invoking root session and the plugin continuation binds that root rather than the temporary child. If OpenCode does not expose enough parent identity, use the smallest plugin-assisted handoff rather than inferring session ownership from prose.
- Register the command/agent as global-profile artifacts and cover installation, collision, removal, model policy only if needed, and restart behavior.

Ruled out:
- Adding resume to Harpua LOOP_CLI_BASH_PERMISSIONS, because Harpua could then undo its own deliberate park.
- Requiring users to copy a terminal command, because the accepted outcome is session-native recovery.
- Resetting counters or reinitializing state, because that launders budgets and loses checkpoint history.
- Clearing driverSessionID and letting arbitrary idle sessions race to claim it without testing current-session rebinding; the invoking OpenCode root must be the intended successor.

Approved interaction and extension semantics:
- Harpua recognizes an explicit current-user continue instruction and invokes the narrow resumer; /loop-resume remains the deterministic explicit command form and recovery implementation seam.
- Budget exhaustion receives a one-unit extension only for the exhausted dimension: one additional implementation iteration or one additional review cycle. The stored allowance increases; consumed counters and checkpoints do not reset. Repeated extensions require repeated current-user instructions.
- Interruption recovery changes only driver ownership. Non-budget parks continue to require the concrete decision named by the park reason; bare continue cannot bypass them.
<!-- SECTION:PLAN:END -->
