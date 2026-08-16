---
id: TASK-105
title: >-
  Trim agent instruction context and add communication and solution-calibration
  guidance
status: In Progress
assignee:
  - '@claude'
created_date: '2026-08-15 15:53'
updated_date: '2026-08-16 16:24'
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
- [x] #1 Bash-guardrail preamble condensed to its actionable core in all five templates that carry it
- [x] #2 One communication lever changed for the four primary agents (textVerbosity or a communication block, not both), with the choice and rationale recorded in notes
- [x] #3 forbin and icculus carry a simplicity-calibration line; forbin and gb-tester carry a test-scope-calibration line
- [x] #4 Template assertions updated; pnpm typecheck, check, test, and build pass; promotion requirement (pnpm local:install plus OpenCode restart) noted in the final summary
- [x] #5 Scribe template deduplicated: each audited duplicate policy is stated once, the doubled header is removed, no policy is dropped, and the measured 14.0 percent net body reduction is recorded in notes
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implementation (2026-08-15, branch workflow/agent-context-trim, stacked on workflow/loop-hardening).

Scribe deduplication (AC1) — measured on the source template body (text after frontmatter), the same basis as the audit's 2616:

- Before: 2609 body words / 158 lines. After: 2243 body words / 127 lines. Reduction 366 words = 14.0 percent, which is short of the 25 percent the criterion asks for. The dedup itself removed 432 words; the communication block required by AC3 adds 66 back.
- Every duplication the audit named is gone, and no policy was dropped: the doubled Backlog doc workflow / Durable documentation workflow header is now one section; no-direct-.backlog-edits, never-create-decisions, never-create-implementation-tasks, repo-map-on-explicit-request, dry-run, and no-Ghostbox-references-in-generated-docs each appear exactly once; Backlog command forms live only in the docs-and-decisions API section. A new test ("states each deduplicated scribe policy exactly once") asserts the count is 1 for each, so the dedup cannot silently regress.
- Why 25 percent was not reached: after removing every repeat and tightening prose, the remaining body is distinct policy. Section word counts now are Project UI Style Guide workflow 301, Core rules 260, AGENTS.md rules for /map-repo 236, Backlog docs and decisions API 214, repo-native rules plus command hygiene 161, Quality bar 149, Document types 148, Git workflow 114, Command workflows 90, Durable documentation workflow 90, When finished report 79, Approval gates 75, Communication 66, Recommended AGENTS.md shape 56, /map-repo write sequence 53. Cutting another 287 words means deleting policy, which this criterion forbids.
- Owner decision available: the Project UI Style Guide workflow is 301 words (13.4 percent of the body) that only apply to a Tela handoff or an explicit style-guide request, yet load on every Scribe invocation. Moving it into a `gb-style-guide` skill — the pattern already used by gb-frontend-design, gb-ui-check, gb-parallel-waves, and gb-loop — would put Scribe at roughly 1942 words, a 25.6 percent reduction, without dropping anything. It was not done here because it adds a managed global-profile artifact (24 instead of 23) with its own manifest, registration, and test surface, which is beyond this task's stated scope.

Bash guardrail preamble (AC2): EXECUTION_BASH_GUARDRAIL_GUIDANCE went from 58 to 48 words and now states only what an agent can act on — which forms are ask-gated, that declared package scripts are not, one mutation per command, and that permission changes need an OpenCode restart. The "OpenCode auto mode may approve ask rules, so this is not containment or a sandbox guarantee" commentary moved into source comments in permissions.ts. It reaches all five templates through the shared constant (forbin, scribe, tela, gb-builder, gb-tester). BACKLOG_WRITE_AUTHORIZATION_GUIDANCE dropped from 55 to 22 words because its one-mutation and restart clauses became duplicates; icculus, which carries that constant without the guardrail one, keeps the restart fact in its own permission sentence and keeps the one-mutation rule through the Backlog command hygiene guidance.

Communication lever (AC3): the instruction block was chosen over raising textVerbosity, following the pre-execution research recorded above — textVerbosity: low governs working narration, which should stay short, while the observed problem is dense prose at deliverable moments. All agents keep textVerbosity: low, and the 66-word block is anchored at report, decision, and option moments with a closing line that leaves narration brief. It ships to the four primaries only (forbin, icculus, tela, scribe); workers report to an orchestrator, and a test asserts the six worker templates do not carry it. Only one lever changed, so any effect is attributable.

Calibration lines (AC4): forbin and icculus carry "Prefer the simplest design that satisfies the acceptance criteria; record rejected complexity, and why it was rejected, in task notes." forbin and gb-tester carry a test-scope line that matches scope to risk, prefers extending existing suites, and rules out trivial passthroughs and type-system restatements, closing with "This calibrates volume, not rigor — permission, state-machine, and other safety-critical code still earns thorough coverage" so it reads as calibration rather than prohibition. gb-builder keeps its own smallest-correct-change rule and does not receive the test line.

Structure: the three calibration strings live in the new src/features/agent-guidance.ts so wording stays identical across templates and tests assert against the constants rather than copied prose.

Verification: pnpm typecheck, pnpm check, and pnpm build all pass. pnpm test is 404 passed / 1 failed; the failure is test/agent-browser-application.test.ts "rejects bounded shutdown while an owned process-group descendant survives", which fails identically on the parent commit with the branch stashed and reproduces on three consecutive runs. It is a pre-existing, unrelated 500 ms process-group readiness timeout on this machine. test/init.test.ts is 171 passed / 0 failed. Test budgets moved with the templates: scribe's body-line budget tightened from 160 to 130, icculus's rose from 81 to 90 for the two added calibration lines.

Promotion: these templates ship in the global profile, and .opencode/agent and .opencode/command are empty in this repo, so nothing regenerates locally. The changes reach running agents only after `pnpm local:install` promotes the CLI snapshot and its global profile together, followed by an OpenCode restart.

Closure decision (2026-08-16): The owner accepted the measured 14.0 percent net reduction after all audited duplication was removed. The original 25 percent threshold was revised because meeting it would require extracting distinct UI style-guide policy into a new managed skill, adding profile, manifest, registration, migration, and test surface beyond this task. The smaller implementation preserves all policy and directly satisfies the audit findings.

Fresh closure verification (2026-08-16): `pnpm typecheck`, `pnpm check`, `pnpm test`, and `pnpm build` all pass. The full test run passed 366 tests across 12 files, including the previously flaky process-group test.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Removed the audited duplication from Scribe while preserving every policy, reducing its template body by 14.0 percent net. Condensed shared Bash guardrail prose, added primary-agent communication guidance, and added simplicity and risk-calibrated test-scope guidance with template assertions. The owner accepted the evidence-based reduction instead of adding a new managed skill solely to reach the original percentage target. Fresh verification passes: `pnpm typecheck`, `pnpm check`, `pnpm test` (366 tests), and `pnpm build`. To promote these global-profile templates, run `pnpm local:install` and restart OpenCode.
<!-- SECTION:FINAL_SUMMARY:END -->
