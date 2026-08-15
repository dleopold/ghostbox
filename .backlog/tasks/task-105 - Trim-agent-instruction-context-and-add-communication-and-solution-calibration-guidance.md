---
id: TASK-105
title: >-
  Trim agent instruction context and add communication and solution-calibration
  guidance
status: To Do
assignee: []
created_date: '2026-08-15 15:53'
labels: []
dependencies:
  - TASK-103
priority: medium
ordinal: 163000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Apply the 2026-08-15 agent-context audit: remove duplicated instruction text from the generated agent templates and add three small calibration nudges the owner requested after observing agent behavior. Depends on TASK-103, which removes the mandated upstream backlog-instructions fetches and reshapes the shared guidance module these templates build on; land that first to avoid editing the same seams twice.

Audit findings to act on (body word counts measured on the installed 23-artifact profile; frontmatter permission tables are harness config and excluded):

1. Scribe (2616 body words, the outlier) contains heavy internal duplication: the no-direct-.backlog-edits rule appears four times; never-create-decisions three times; repo-map-only-on-explicit-request four times; dry-run rules twice; the no-Ghostbox-references-in-generated-docs rule in two sections; a doubled section header (Backlog doc workflow / Durable documentation workflow) fronting two overlapping bullet lists; and Backlog command forms listed in two places. Each policy should appear exactly once.

2. The Execution Bash guardrails preamble (~90 words) is repeated verbatim across forbin, scribe, tela, gb-builder, and gb-tester. Most of it explains what the permission rules do NOT guarantee, which is audit commentary rather than actionable agent instruction. Condense to the actionable core (one-mutation-per-command; restart OpenCode after permission changes) in one or two sentences.

3. Communication calibration (owner observation: agent replies to the user trend clipped and jargon-heavy). Relevant discovery: every agent ships textVerbosity: low in frontmatter, an OpenCode-level terseness signal, and the primaries' report-format instructions prescribe dense list output. Change exactly one lever first so the effect is attributable: either raise textVerbosity for the four primary agents (forbin, icculus, tela, scribe), or add a short (~50 word) communication block to those primaries only — lead with the outcome, complete plain sentences, no invented shorthand or abbreviations, define repo-specific terms on first use. Workers keep low verbosity; their output goes to an orchestrator, not the user.

4. Simplicity calibration: gb-builder has smallest-correct-change and tela has smallest-coherent-change, but forbin and icculus — the agents that decide solution shape — have no equivalent. Add one line each: prefer the simplest design that satisfies the acceptance criteria; note rejected complexity in task notes.

5. Test-scope calibration (owner observation: excessive testing). Forbin already forces a test disposition (add/update/retain/remove/none) but nothing calibrates volume once add is chosen. Add a calibration line to forbin and gb-tester: match test scope to the change's risk; prefer extending existing suites over new files; do not test trivial passthroughs or restate the type system. Keep it calibration, not prohibition — permission/state-machine code in this repo has earned its test discipline.

Out of scope: AGENTS.md compaction for this repo (owned by /map-repo with its own evidence rules), the non-Ghostbox skills in the user's global config, and any permission-table changes.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Scribe template deduplicated: each policy stated once, doubled header removed, body reduced by at least 25 percent with no policy dropped (before/after word counts recorded in notes)
- [ ] #2 Bash-guardrail preamble condensed to its actionable core in all five templates that carry it
- [ ] #3 One communication lever changed for the four primary agents (textVerbosity or a communication block, not both), with the choice and rationale recorded in notes
- [ ] #4 forbin and icculus carry a simplicity-calibration line; forbin and gb-tester carry a test-scope-calibration line
- [ ] #5 Template assertions updated; pnpm typecheck, check, test, and build pass; promotion requirement (pnpm local:install plus OpenCode restart) noted in the final summary
<!-- AC:END -->
