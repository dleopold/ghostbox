---
id: TASK-26
title: Make Backlog auto-commit opt-in for gb init
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-05 04:35'
updated_date: '2026-07-05 04:41'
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
- [ ] #1 By default, the backlog init target does not run `backlog config set autoCommit true` and existing Backlog autoCommit settings are preserved unless the user explicitly opts in.
- [ ] #2 A user-facing CLI option enables Backlog auto-commit explicitly, with Commander help and option naming that make the default behavior clear.
- [ ] #3 Any old opt-out behavior such as `--no-backlog-auto-commit` is removed or kept only as a compatibility path with clear tests and docs; the implementation must not leave contradictory help text.
- [ ] #4 README, AGENTS.md managed guidance, and Backlog durable docs describe Backlog auto-commit as opt-in and explain that visible `.backlog` diffs are expected in normal agent workflows.
- [ ] #5 Template/source tests cover default preserve behavior, explicit opt-in behavior, CLI help text, and relevant generated guidance.
- [ ] #6 Focused verification passes for Backlog/init behavior, plus typecheck/check or a documented narrower verification if only text/templates changed.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Ask Scribe whether this workflow-default reversal requires durable docs or decision updates, and apply any approved documentation changes through the Backlog CLI.
<!-- DOD:END -->
