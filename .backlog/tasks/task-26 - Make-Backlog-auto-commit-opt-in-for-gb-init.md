---
id: TASK-26
title: Make Backlog auto-commit opt-in for gb init
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-05 04:35'
updated_date: '2026-07-06 21:26'
labels:
  - backlog
  - init
  - workflow
dependencies: []
references:
  - src/features/backlog.ts
  - src/program.ts
  - test/init.test.ts
  - README.md
  - AGENTS.md
  - .backlog/docs/doc-3.md
  - .backlog/docs/doc-4.md
priority: high
ordinal: 18000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Revert Ghostbox Backlog initialization so `gb init` preserves Backlog.md autoCommit by default instead of enabling it automatically. The current default hides Backlog task/doc updates from the working diff because Backlog commits them immediately, which confuses agent review, finalization, and commit workflows. Keep an explicit opt-in path for users who prefer automatic Backlog commits, and update user-facing guidance so agents and users expect Backlog changes to remain visible until the normal commit step.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 By default, the backlog init target does not run `backlog config set autoCommit true` and existing Backlog autoCommit settings are preserved unless the user explicitly opts in.
- [x] #2 A user-facing CLI option enables Backlog auto-commit explicitly, with Commander help and option naming that make the default behavior clear.
- [x] #3 Any old opt-out behavior such as `--no-backlog-auto-commit` is removed or kept only as a compatibility path with clear tests and docs; the implementation must not leave contradictory help text.
- [x] #4 README, AGENTS.md managed guidance, and Backlog durable docs describe Backlog auto-commit as opt-in and explain that visible `.backlog` diffs are expected in normal agent workflows.
- [x] #5 Template/source tests cover default preserve behavior, explicit opt-in behavior, CLI help text, and relevant generated guidance.
- [x] #6 Focused verification passes for Backlog/init behavior, plus typecheck/check or a documented narrower verification if only text/templates changed.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Preflight: ready. The task is bounded to Backlog init option behavior plus matching tests/docs/templates.

Implementation plan:
1. Change the backlog init feature so it preserves existing Backlog autoCommit by default and only runs `backlog config set autoCommit true` when `InitOptions.backlogAutoCommit` is explicitly true.
2. Replace the old CLI opt-out with an explicit opt-in option such as `--backlog-auto-commit`, and update help/development command examples so no contradictory opt-out text remains.
3. Update README, managed AGENTS guidance/source text, and durable Backlog docs to describe Backlog auto-commit as opt-in and visible `.backlog` diffs as normal for agent workflows.
4. Update init tests for default preserve behavior, explicit opt-in behavior, CLI help, generated AGENTS guidance, and documentation/template text.
5. Run focused init/backlog tests plus typecheck/check; then finalize acceptance criteria and ask Scribe for documentation-maintenance assessment.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented the behavior slice: `gb init` now preserves Backlog.md autoCommit by default and only runs `backlog config set autoCommit true` when `--backlog-auto-commit` sets `InitOptions.backlogAutoCommit` true. Updated Commander help, README, AGENTS managed guidance source/current guidance, durable docs doc-2/doc-3/doc-4, and init tests for default preserve, explicit opt-in, help text, and generated guidance. Verification so far: `pnpm` was unavailable on PATH; fallback `corepack pnpm vitest run test/init.test.ts -t "backlog|initCommand|feature commands|CLI"` passed (16 passed, 123 skipped); `corepack pnpm typecheck` passed; `corepack pnpm check` passed.

Scribe documentation assessment completed read-only: durable docs doc-2/doc-3/doc-4 plus README/AGENTS/source guidance are sufficient; no additional Backlog doc updates or decision record are required before finalizing. Review trigger remains: task changes public CLI behavior/help and generated guidance/docs, so Forbin should ask whether to run gb-reviewer before finalization.

User explicitly waived optional gb-reviewer finalization review after the hard review trigger was disclosed. Proceeding with finalization because verification passed, Scribe assessment found no required extra docs/decision work, and acceptance criteria are supported by implementation evidence. Changes were committed and pushed as 436eaa9 (`fix: preserve backlog auto-commit by default`).
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Changed `gb init` Backlog behavior so autoCommit is preserved by default and only enabled by explicit `--backlog-auto-commit`. Updated Commander help, README, AGENTS managed guidance/source text, durable Backlog docs, and init tests to describe opt-in behavior and expected visible `.backlog` diffs. Verified with `corepack pnpm vitest run test/init.test.ts -t "backlog|initCommand|feature commands|CLI"`, `corepack pnpm typecheck`, and `corepack pnpm check`; plain `pnpm` was unavailable so corepack was used. Scribe assessed docs and found no extra required doc or decision updates. User waived optional gb-reviewer review. Changes committed and pushed as 436eaa9.
<!-- SECTION:FINAL_SUMMARY:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Ask Scribe whether this workflow-default reversal requires durable docs or decision updates, and apply any approved documentation changes through the Backlog CLI.
<!-- DOD:END -->
