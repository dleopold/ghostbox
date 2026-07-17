---
id: TASK-41
title: Make test decisions risk-based across Forbin workflows
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-17 04:52'
updated_date: '2026-07-17 04:56'
labels:
  - workflow
  - forbin
  - tests
  - review
dependencies: []
modified_files:
  - src/features/forbin.ts
  - test/init.test.ts
priority: high
ordinal: 33000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Refine the existing Forbin, gb-tester, and gb-reviewer guidance so agents explicitly decide whether testing adds regression value without defaulting to more tests, mandatory specialist authorship, or universal test review.

Use progressive disclosure: keep the primary Forbin rule compact, place the detailed test-value rubric in gb-tester because that prompt is loaded only on delegation, and add only a narrow test-quality lens to gb-reviewer. A no-new-test outcome must be valid when existing coverage or another verification method adequately defends the change.

Scope exclusions: do not add a new agent or skill, do not require gb-tester to author every test, do not require gb-reviewer for every test change, do not add coverage targets or per-task metrics, and do not expand global AGENTS.md guidance with a testing doctrine.

Suggested approach is advisory; Forbin must validate or revise it against current code and record the executable Implementation Plan.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Forbin guidance requires a concise test disposition of add, update, retain, remove, or none with a reason for non-trivial changes, and treats no new test as a valid outcome.
- [ ] #2 Forbin guidance permits implementers to write straightforward local regression tests and delegates to gb-tester only when test design, reproduction, repair, coverage analysis, or isolation is non-trivial enough to justify the handoff.
- [ ] #3 The gb-tester guidance assesses the observable contract or invariant, plausible regression, and relevant existing coverage before editing, and adds or retains only the smallest stable test that provides distinct regression defense.
- [ ] #4 The gb-tester guidance discourages duplicate coverage, private implementation assertions, and broad snapshots or mocks without a specific regression purpose.
- [ ] #5 The gb-tester may return a none or no-edit result when no worthwhile automated regression defense is identified, without inventing tests to justify its invocation.
- [ ] #6 The gb-tester result reports the test disposition, regression risk considered, existing coverage considered, edits made or no-edit rationale, and verification result.
- [ ] #7 The gb-reviewer selectively evaluates both missing regression defenses and unnecessary, duplicate, or brittle tests when tests are materially in review scope, while explicitly avoiding a default demand for new tests.
- [ ] #8 Existing review trigger semantics remain selective: neither test changes nor the presence of gb-tester automatically require gb-reviewer, and current low-risk exclusions remain effective.
- [ ] #9 The workflow adds no new agent, skill, mandatory testing stage, coverage threshold, per-task metric, or expanded global AGENTS.md testing doctrine.
- [ ] #10 Structural template tests cover the test-disposition contract, gb-tester no-edit authority, regression-value standard, reviewer non-mandatory posture, preserved permissions and routing boundaries, and applicable line budgets without pinning non-safety prose.
- [ ] #11 Verification passes focused Forbin template tests plus pnpm check, pnpm typecheck, and pnpm test.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 The final summary includes a one-line documentation-drift note; defer /map-repo to the containing milestone or an explicit repository-documentation refresh rather than requiring a per-task Scribe assessment.
<!-- DOD:END -->
