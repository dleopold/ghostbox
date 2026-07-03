---
id: TASK-19
title: Add task-aware gb-reviewer code review workflow
status: Done
assignee:
  - '@forbin'
created_date: '2026-07-03 18:06'
updated_date: '2026-07-03 18:24'
labels:
  - forbin
  - workflow
  - review
dependencies: []
modified_files:
  - src/features/forbin.ts
  - src/features/agents.ts
  - test/init.test.ts
priority: high
ordinal: 11000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Add a focused read-only code review capability to Ghostbox for reviewing implemented change sets before work is considered complete. The reviewer should be designed for the Ghostbox process: task-aware when Forbin delegates a Backlog task finalization review, but also useful in standalone mode when a user asks to review a diff, branch, commit, or files without any Backlog task.

The default review posture should be evidence-based and completion-oriented, not a broad thermo-nuclear refactor audit. It should prioritize acceptance criteria, correctness, verification gaps, scope drift, safety, public contract changes, and material maintainability risks.

Single-task Forbin should ask before sending work to review except when review is explicitly required by the task or user. Forbin-loop may invoke review automatically only when objective change-surface rules warrant it, with an explicit loop review policy such as auto, ask, off, or always.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The Forbin installer writes a managed hidden read-only gb-reviewer subagent template with edit disabled and conservative read-only permissions.
- [x] #2 gb-reviewer instructions define task mode and standalone mode; standalone mode must not require, invent, or force a Backlog task when none is provided.
- [x] #3 gb-reviewer reviews the supplied task or change set against stated intent, changed files or diff, relevant repo conventions, verification evidence, and material risk.
- [x] #4 gb-reviewer output includes context mode, verdict, reviewed scope, must-fix findings, should-fix findings, useful nits or questions, acceptance criteria or intent check, verification gaps, and final recommendation.
- [x] #5 Findings use a severity model such as must-fix, should-fix, nit, question, and no finding; must-fix findings require concrete evidence and should block finalization only for material issues.
- [x] #6 Forbin single-task guidance asks the user before invoking gb-reviewer under risk-triggered circumstances unless the task or user explicitly requires review.
- [x] #7 Forbin-loop guidance supports a default review=auto policy that invokes gb-reviewer only for objective high-risk change surfaces, plus ask, off, and always policy options or equivalent documented controls.
- [x] #8 Risk-trigger rules cover public CLI or API contracts, generated workflow templates, permissions or safety behavior, config or dependency changes, broad cross-subsystem diffs, partial verification, repeated failures, and parallel fan-in.
- [x] #9 Low-risk changes such as small docs-only updates, narrow test-only additions, typos, and simple fully verified internal changes do not trigger automatic review by default.
- [x] #10 Tests cover installation of the gb-reviewer template, task and standalone mode language, severity and verdict output, single-task ask-before-review behavior, and loop review policy or trigger guidance.
- [x] #11 Verification includes focused Forbin template tests plus normal project checks appropriate for generated workflow template changes.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Resolved design decisions:

1. Review policy syntax
   - Use review=auto|ask|off|always for /forbin-loop.
   - review=auto is the default and invokes gb-reviewer only when objective trigger rules apply.
   - review=ask pauses before each recommended review.
   - review=off skips gb-reviewer unless the task or user explicitly requires review.
   - review=always runs gb-reviewer before finalizing every loop task.

2. Trigger strictness
   - In review=auto, invoke gb-reviewer when any hard trigger is present, or when two or more soft triggers are present.
   - Single-task Forbin uses the same trigger model to decide when to recommend review, but asks the user before invoking gb-reviewer unless review is explicitly requested or required by the task.

Hard auto-review triggers:
- Generated Ghostbox workflow templates changed, including agents, commands, skills, or AGENTS.md managed guidance.
- Permissions, safety rules, git/worktree behavior, or destructive command handling changed.
- Public CLI behavior, command flags, output contracts, package/bin/build shape, public API, or model contracts changed.
- Dependency or config changes affect runtime, install behavior, or package shape.
- Security, secrets, auth, filesystem writes, or data-loss risk is involved.
- Broad cross-subsystem changes or integration after parallel worker fan-in.
- Relevant verification could not be run, failed, or remains materially uncertain.

Soft auto-review triggers:
- Repeated failed implementation attempts.
- Broad or partially interpretive acceptance criteria.
- Changes touch implementation and tests across multiple areas.
- Significant file growth or decomposition concern.
- New abstraction, mode, branching policy, or workflow state.
- Changed behavior is documented in README, Backlog docs, or generated guidance.
- Forbin is not confident that acceptance-criteria coverage is sufficient.

Low-risk changes that should not trigger automatic review by default:
- Typo or copy-only changes.
- Small docs-only updates.
- Narrow test-only additions.
- Simple one-file internal implementation changes with full verification.
- Mechanical template text changes covered by focused tests and no behavior or safety change.

Implementation steps:
1. Add the managed gb-reviewer template to the Forbin installer.
2. Define gb-reviewer task mode and standalone mode, severity model, verdicts, and concise output format.
3. Add single-task Forbin guidance for ask-before-review using the hard/soft trigger model.
4. Add /forbin-loop review policy guidance using review=auto|ask|off|always, with review=auto defaulting to hard/soft trigger evaluation.
5. Update AGENTS.md managed Forbin routing guidance only if needed for concise discoverability.
6. Add template installation and content tests, then run focused Forbin tests and normal checks.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight: classified TASK-19 as ready. Scope is bounded to generated Forbin workflow templates, compact AGENTS Forbin guidance if needed, and focused init template tests; no split/blocker/unsafe condition found. Context reviewed: Backlog workflow conventions docs and current forbin/agents/test templates.

Implemented first slice: added gb-reviewer Forbin installer template, single-task ask-before-review guidance, forbin-loop review=auto|ask|off|always policy, shared hard/soft/low-risk trigger language, compact AGENTS Forbin guidance, and focused template tests. Focused verification: pnpm was unavailable on PATH, so ran `corepack pnpm vitest run test/init.test.ts -t "forbin"` successfully (27 passed, 92 skipped).

Validation passed after formatting fix: `corepack pnpm vitest run test/init.test.ts -t "forbin"` (27 passed, 92 skipped), `corepack pnpm check` (Biome check clean), `corepack pnpm typecheck` (tsc --noEmit clean), and `corepack pnpm test` (119 passed). Initial direct `pnpm ...` attempt failed because pnpm is not on PATH; corepack pnpm was available and used. Scribe assessment completed: durable workflow/glossary docs should be updated for gb-reviewer/review policy, but no explicit approval was given to write docs in this pass and assessment did not identify it as a hard code-finalization block.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented task-aware gb-reviewer workflow support. Forbin now installs a hidden read-only gb-reviewer subagent with task and standalone modes, severity/verdict output, evidence-based review posture, and final recommendation format. Single-task Forbin now asks before optional risk-triggered review unless review is explicitly required. /forbin-loop now documents review=auto|ask|off|always with hard/soft trigger rules and low-risk exclusions. Compact AGENTS Forbin guidance mentions gb-reviewer and loop review policy. Tests cover installation, reviewer modes/output, ask-before-review behavior, loop review policy/triggers, low-risk exclusions, permissions/model defaults, and AGENTS guidance. Verified with focused Forbin tests, Biome check, typecheck, and full test suite via corepack pnpm. Scribe assessment recommended durable workflow/glossary docs updates for gb-reviewer, but no approval was given to write docs in this pass.
<!-- SECTION:FINAL_SUMMARY:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Before finalization, ask Scribe to assess whether workflow docs, glossary, risks, or decisions need durable updates; write only with explicit approval.
<!-- DOD:END -->
