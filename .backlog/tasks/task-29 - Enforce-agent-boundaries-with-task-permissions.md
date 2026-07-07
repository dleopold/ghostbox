---
id: TASK-29
title: Enforce agent boundaries with task permissions
status: Done
assignee:
  - '@claude'
created_date: '2026-07-07 04:10'
updated_date: '2026-07-07 05:01'
labels:
  - workflow
  - agents
  - permissions
dependencies:
  - TASK-28
references:
  - 'https://claude.ai/code/artifact/6d37f841-cdd5-4e60-8a7d-864c0282ac77'
priority: high
ordinal: 21000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Phase P1 of the 2026-07-06 workflow review plan. Replace prose-enforced spawn boundaries with permission.task blocks in the generated agent templates, following the existing gb-forbin-loop pattern, then delete the prose rules the permissions replace. Suggested branch: workflow/p1-task-permissions.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 All seven tactical worker templates (gb-scout, gb-librarian, gb-oracle, gb-builder, gb-tester, gb-reviewer, gb-task-runner) carry a permission.task block with default deny, closing the subagent recursion path.
- [x] #2 One owner of loop-review invocation is chosen and recorded in notes: either gb-forbin-loop keeps gb-reviewer:allow and gb-task-runner denies all, or the runner invokes review; the templates match the choice.
- [x] #3 Prose rules made redundant by these permissions (planning-only builder/tester bullets and equivalent worker no-delegation text) are removed from the templates.
- [x] #4 New structural test: every mode:subagent template contains a permission.task block whose default is deny.
- [x] #5 Verification: focused template tests, full suite, and a scratch-repo gb init confirming icculus can spawn gb-scout but not gb-builder.
- [x] #6 icculus permission.task allows only gb-scout, gb-librarian, and gb-oracle (plus scribe: ask for approved doc handoffs); forbin permission.task allows only its six workers plus scribe: ask, and denies icculus, gb-forbin-loop, and self-spawn by default-deny.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Branch: workflow/p1-task-permissions. Added NO_TASK_PERMISSIONS to src/features/permissions.ts and inserted task permission blocks into all generated agent templates: default deny on gb-scout, gb-librarian, gb-oracle, gb-builder, gb-tester, gb-reviewer, gb-committer, and gb-commit-pusher (closing the opencode subagent recursion path); allowlists on forbin (six workers + scribe: ask), gb-task-runner (five workers + scribe: ask, no reviewer), icculus (scout/librarian/oracle + scribe: ask), and scribe (scout/librarian). gb-forbin-loop unchanged (already deny + runner/reviewer allow).

Decision recorded (AC #2): loop review stays controller-invoked. gb-forbin-loop keeps gb-reviewer: allow; gb-task-runner deliberately has no gb-reviewer entry, matching the controller-owned review policy in the loop template.

Deviation from original AC wording: forbin/task-runner/icculus grant scribe: ask instead of deny because current templates still require Scribe assessment before finalization (until TASK-32 batches that cadence) and icculus recommends approved Scribe handoffs; ask keeps those flows working behind a human prompt. Original AC #3 replaced with corrected text (now AC #6).

Prose made redundant was removed: icculus no longer mentions gb-builder/gb-tester at all (grep count 0 in generated file); gb-oracle "Do not delegate" clause dropped. Added structural tests: default-deny on every mode:subagent template, pure-deny check for the eight tactical/commit agents, and orchestrator allowlist scoping. Line budgets adjusted for grown frontmatter: forbin 250, task-runner 135.

Also: added .claude to biome.json ignore (harness-managed gitignored settings file broke pnpm check).

Verification: corepack pnpm vitest run test/init.test.ts (109 passed), corepack pnpm check, corepack pnpm typecheck, corepack pnpm test, git diff --check. Scratch-repo tsx src/main.ts init icculus forbin scribe verified generated permission blocks for icculus, forbin, scribe, gb-scout, gb-builder, gb-committer. Installed .opencode artifacts refreshed via pnpm dev -- init icculus forbin scribe.

Post-completion review follow-up (multi-agent code review of p0+p1 diff, 10 findings): applied fixes on the same branch. (1) Removed scribe: ask from gb-task-runner and replaced its Scribe-assessment step with a doc-drift note in the structured summary, eliminating the unattended-loop stall on a nested permission prompt. (2) Reworded the loop controller worker-prompt REQUEST so review invocation is explicitly controller-owned, removing the prose/permission contradiction. (3) Restored five dropped safety assertions (scribe never-create-implementation-tasks, loop no-shell-spawn, reviewer standalone no-forced-task, forbin/icculus no-archive) and de-duplicated the default-deny test loops. Deferred by design: taskPermissions() builder and registry-derived test lists to TASK-31; doc-4 staleness to TASK-33. Refuted during review: /commit and /commit-push are NOT blocked by the new allowlists (opencode slash-command spawns bypass permission.task via bypassAgentCheck, verified against the binary). 109 tests, check, and typecheck pass; forbin artifacts regenerated.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Replaced prose-enforced spawn boundaries with permission.task blocks across all generated agent templates: default deny on every subagent (closing unbounded recursion), allowlists on forbin/gb-task-runner/icculus/scribe, controller-owned loop review (runner has no reviewer grant), and scribe: ask on orchestrators until TASK-32 batches documentation cadence. Redundant prose deleted (icculus has zero builder/tester mentions). New structural tests enforce default-deny on all mode:subagent templates. Verified via 109 tests, check, typecheck, scratch-repo install inspection, and refreshed installed artifacts.
<!-- SECTION:FINAL_SUMMARY:END -->
