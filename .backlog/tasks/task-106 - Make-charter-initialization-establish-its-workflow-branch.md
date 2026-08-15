---
id: TASK-106
title: Make charter initialization establish its workflow branch
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-15 20:32'
updated_date: '2026-08-15 21:27'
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
- [x] #1 A fresh `gb loop init` creates and switches to the exact approved absent `workflow/*` branch before writing `.gb/loop/state.json`, and the branch starts at the pre-init HEAD without an upstream.
- [x] #2 Initialization succeeds without recreating the branch when the exact approved branch is already current, supporting safe retry after interruption.
- [x] #3 An existing non-current target branch, malformed branch ref, detached or non-Git context, and Git bootstrap failure produce a clear error without creating or overwriting loop state.
- [x] #4 A ledger-write failure after a successful branch switch leaves no invalid state and can be retried safely from the now-current approved branch.
- [x] #5 The `--force` option may replace existing loop state but does not bypass branch identity, ref, or Git-context safety.
- [x] #6 Branch bootstrap does not add a blanket rejection of task-owned Backlog changes. The skill continues to reject unrelated dirty work, and later commits remain scoped to charter task changes.
- [x] #7 Forbin static permissions do not gain a general `git switch` allowance, and the loop plugin continues treating a driver-session permission ask as a park signal.
- [x] #8 The managed loop skill states that `gb loop init` establishes the charter branch and does not issue a follow-up branch-switch command.
- [x] #9 Real-Git CLI tests cover fresh creation, already-current retry, existing non-current target, invalid contexts, failure ordering, and force behavior. A real OpenCode smoke test confirms fresh charter startup reaches the first active task without a branch-creation permission ask.
- [x] #10 Project verification passes with `pnpm check`, `pnpm typecheck`, `pnpm test`, and `pnpm build`.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 The final summary includes a one-line documentation-drift assessment. Run `/map-repo` only after the broader charter-loop milestone, not solely for this task.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Executable Implementation Plan

1. Keep `createLoopState` and atomic ledger persistence unchanged. In the `gb loop init` orchestration, construct and validate the charter first, then establish the approved branch through argument-array Git calls, and only then write loop state.
2. Fail closed unless Git reports a valid attached branch context. Accept the exact target only when already current; reject an existing non-current target; otherwise create it from current HEAD with no upstream and verify the resulting branch identity. Wrap Git failures in clear loop-init errors.
3. Update the managed `gb-loop` skill so initialization is explicitly the sole branch-bootstrap step. Preserve static permissions and plugin ask-gate behavior unchanged.
4. Update `test/loop-cli.test.ts` to use real temporary Git repositories and cover fresh creation, retry, malformed/detached/non-Git contexts, existing non-current targets, bootstrap and ledger-write failure ordering, and force safety. Update `test/init.test.ts` for skill and permission invariants.
5. Run focused suites, the required project checks, build, and the required real OpenCode startup smoke check.

Rejected complexity: no state-schema changes, static `git switch` permission, plugin exception, dirty-worktree classifier, or separate pre-init branch command; each would exceed this bug or weaken the permission stop signal.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Runtime evidence came from the local OpenCode log for the Kilter TASK-12 attempt on 2026-08-15. Charter approval occurred at 20:06:41, loop init succeeded at 20:07:35, and branch creation triggered an ask at 20:07:52. The user later removed the parked ledger and workflow branch and continued TASK-12 through normal direct Forbin execution, so this task requires no Kilter recovery or task implementation.

Activation verification (2026-08-15): classified ready. Decision-2 confirms that ask gates remain stop signals and commits stay on one never-pushed workflow branch. Current code confirms init writes state without Git setup, the plugin owns ask-to-park behavior, and static permissions contain no general branch-switch allowance. The Draft Plan survives. The only narrowing is that no loop state-schema or persistence change is needed; branch orchestration remains in src/program.ts. Test disposition: update existing loop CLI and init suites with real-Git and invariant coverage.

Implementation slice complete: src/program.ts now validates the charter, validates Git ref/context, accepts only the exact current target or creates an absent target from committed HEAD with --no-track, verifies branch and HEAD identity, then writes state. src/features/forbin.ts makes init the sole branch-bootstrap command. Existing permission and plugin code were intentionally unchanged. Focused verification: pnpm vitest run test/loop-cli.test.ts test/init.test.ts passed 191 tests; git diff --check passed. Real-Git tests cover fresh creation/no upstream, current retry, non-current existing target, malformed/detached/non-Git contexts, forced safety, branch failure ordering, and ledger-write retry.

Validation evidence (2026-08-15): focused suites passed 191 tests. Full project workflows passed: `pnpm check` (54 files), `pnpm typecheck`, `pnpm test` (15 files, 414 tests), and `pnpm build`. Real temporary-Git CLI coverage objectively verifies creation at pre-init HEAD without upstream, exact-current retry, rejection of existing non-current and malformed targets, detached/non-Git/bootstrap failures before state, ledger-write retry, and force safety. A fresh OpenCode 1.18.18 process loaded the promoted global profile, evaluated only `gb loop init --tasks TASK-1 --branch workflow/task-106-smoke --max-iterations 1 --max-review-cycles 1` as an allowed command, created/switched the branch internally, and reported TASK-1 active at iteration 0/review 0. No separate Git switch tool call or permission ask occurred. The temporary repository was clean after startup and was removed; cleanup was verified. Diff review confirms no plugin or static-permission edits, no blanket dirty-worktree rejection, and no changes outside the four declared implementation/test files. Documentation drift: none beyond the managed loop skill source; decision-2 and repository docs remain accurate, so no Scribe handoff or map-repo run is warranted.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented safe charter branch bootstrap inside `gb loop init`. The CLI now validates Git context and the approved ref, safely accepts an already-current target or creates an absent `workflow/*` branch at pre-init HEAD without upstream, verifies identity, and writes active state only afterward. The managed loop skill now forbids a follow-up branch-switch command; static Git permissions and plugin ask-to-park behavior remain unchanged.

Evidence: real-Git CLI coverage passed for creation, retry, invalid contexts, failure ordering, and force safety; a fresh OpenCode 1.18.18 smoke process reached TASK-1 active through one allowed `gb loop init` call with no branch-switch permission ask. `pnpm check`, `pnpm typecheck`, `pnpm test` (414 tests), and `pnpm build` passed.

Changed files: src/program.ts, src/features/forbin.ts, test/loop-cli.test.ts, test/init.test.ts.

Documentation drift: none beyond the updated managed loop skill source; decision-2 and repository docs remain accurate, and `/map-repo` was intentionally not run.
<!-- SECTION:FINAL_SUMMARY:END -->
