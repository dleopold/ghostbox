---
id: TASK-106
title: Make charter initialization establish its workflow branch
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-15 20:32'
updated_date: '2026-08-15 20:41'
labels:
  - forbin
  - loop
  - git
  - permissions
dependencies: []
references:
  - TASK-100
  - TASK-102
  - TASK-104
  - src/program.ts
  - src/commands/loop.ts
  - src/features/forbin.ts
  - src/features/loop-plugin.ts
  - src/features/permissions.ts
modified_files:
  - src/program.ts
  - src/features/forbin.ts
  - test/loop-cli.test.ts
  - test/init.test.ts
priority: high
type: bug
ordinal: 164000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Prevent a newly approved charter from parking during bootstrap when Forbin creates its workflow branch after activating the loop ledger. Make `gb loop init` establish the exact approved `workflow/*` branch before writing active state. Preserve the permission ask gate as a stop signal, preserve static Git permission boundaries, and keep interactive Forbin behavior unchanged.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A fresh `gb loop init` creates and switches to the exact approved absent `workflow/*` branch before writing `.gb/loop/state.json`, and the branch starts at the pre-init HEAD without an upstream.
- [ ] #2 Initialization succeeds without recreating the branch when the exact approved branch is already current, supporting safe retry after interruption.
- [ ] #3 An existing non-current target branch, malformed branch ref, detached or non-Git context, and Git bootstrap failure produce a clear error without creating or overwriting loop state.
- [ ] #4 A ledger-write failure after a successful branch switch leaves no invalid state and can be retried safely from the now-current approved branch.
- [ ] #5 The `--force` option may replace existing loop state but does not bypass branch identity, ref, or Git-context safety.
- [ ] #6 Branch bootstrap does not add a blanket rejection of task-owned Backlog changes. The skill continues to reject unrelated dirty work, and later commits remain scoped to charter task changes.
- [ ] #7 Forbin static permissions do not gain a general `git switch` allowance, and the loop plugin continues treating a driver-session permission ask as a park signal.
- [ ] #8 The managed loop skill states that `gb loop init` establishes the charter branch and does not issue a follow-up branch-switch command.
- [ ] #9 Real-Git CLI tests cover fresh creation, already-current retry, existing non-current target, invalid contexts, failure ordering, and force behavior. A real OpenCode smoke test confirms fresh charter startup reaches the first active task without a branch-creation permission ask.
- [ ] #10 Project verification passes with `pnpm check`, `pnpm typecheck`, `pnpm test`, and `pnpm build`.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 The final summary includes a one-line documentation-drift assessment. Run `/map-repo` only after the broader charter-loop milestone, not solely for this task.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Draft Plan (advisory). Verify these findings against current code at activation.

Verified findings:
- The 2026-08-15 Kilter run approved a charter, successfully executed `gb loop init --tasks TASK-12 --branch workflow/task-12-opencode-go --max-iterations 10 --max-review-cycles 3`, and then issued `git switch -c workflow/task-12-opencode-go`. OpenCode classified the switch as an ask. The plugin parked the active ledger before implementation.
- `src/program.ts` currently validates and writes loop state during init but performs no branch setup.
- `src/features/loop-plugin.ts` intentionally converts driver-session permission asks into park transitions. That containment must remain unchanged.
- `src/features/forbin.ts` describes the approved workflow branch but does not define a branch-bootstrap operation inside init.
- TASK-102 proved state handoff with a CLI harness, not the real OpenCode permission and Git bootstrap path. TASK-104 hardened nearby runtime seams but did not cover fresh branch creation.

Suggested implementation seams:
1. Keep `createLoopState` pure. Add branch establishment to the `gb loop init` orchestration in `src/program.ts`, using existing argument-array execution helpers rather than shell command strings.
2. Validate the requested ref and Git context. If already on the exact target, proceed. If the target is absent, create and switch to it from current HEAD. If it exists but is not current, fail closed rather than reusing unknown history.
3. Write the ledger only after confirming the exact branch is current. Keep state writes atomic. Make retry behavior explicit for a failure after the switch but before state persistence.
4. Preserve the existing agent-level rule that unrelated dirty work blocks a charter while task-owned Backlog changes remain valid. Do not expand this bug into general dirty-worktree classification.
5. Update the loop skill to make init the sole branch-bootstrap step. Do not change static Git permissions or add plugin exceptions.
6. Extend `test/loop-cli.test.ts` with real temporary Git repositories and `test/init.test.ts` with skill and permission invariants. Add one real OpenCode startup smoke case because the prior eval missed the permission boundary.

Ruled out:
- A static `git switch -c workflow/*` permission allow. It would exist outside a charter and cannot bind the branch to approved ledger state.
- Creating the branch in a separate command before init. That leaves a two-command bootstrap seam and weakens the rule that permission asks are stop signals.
- Teaching the plugin to ignore branch-related asks. That makes the thin observer command-aware and weakens containment.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Runtime evidence came from the local OpenCode log for the Kilter TASK-12 attempt on 2026-08-15. Charter approval occurred at 20:06:41, loop init succeeded at 20:07:35, and branch creation triggered an ask at 20:07:52. The user later removed the parked ledger and workflow branch and continued TASK-12 through normal direct Forbin execution, so this task requires no Kilter recovery or task implementation.
<!-- SECTION:NOTES:END -->
