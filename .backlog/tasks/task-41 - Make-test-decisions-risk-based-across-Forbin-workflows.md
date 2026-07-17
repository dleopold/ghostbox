---
id: TASK-41
title: Make test decisions risk-based across Forbin workflows
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-17 04:52'
updated_date: '2026-07-17 05:03'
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
- [x] #1 Forbin guidance requires a concise test disposition of add, update, retain, remove, or none with a reason for non-trivial changes, and treats no new test as a valid outcome.
- [x] #2 Forbin guidance permits implementers to write straightforward local regression tests and delegates to gb-tester only when test design, reproduction, repair, coverage analysis, or isolation is non-trivial enough to justify the handoff.
- [x] #3 The gb-tester guidance assesses the observable contract or invariant, plausible regression, and relevant existing coverage before editing, and adds or retains only the smallest stable test that provides distinct regression defense.
- [x] #4 The gb-tester guidance discourages duplicate coverage, private implementation assertions, and broad snapshots or mocks without a specific regression purpose.
- [x] #5 The gb-tester may return a none or no-edit result when no worthwhile automated regression defense is identified, without inventing tests to justify its invocation.
- [x] #6 The gb-tester result reports the test disposition, regression risk considered, existing coverage considered, edits made or no-edit rationale, and verification result.
- [x] #7 The gb-reviewer selectively evaluates both missing regression defenses and unnecessary, duplicate, or brittle tests when tests are materially in review scope, while explicitly avoiding a default demand for new tests.
- [x] #8 Existing review trigger semantics remain selective: neither test changes nor the presence of gb-tester automatically require gb-reviewer, and current low-risk exclusions remain effective.
- [x] #9 The workflow adds no new agent, skill, mandatory testing stage, coverage threshold, per-task metric, or expanded global AGENTS.md testing doctrine.
- [x] #10 Structural template tests cover the test-disposition contract, gb-tester no-edit authority, regression-value standard, reviewer non-mandatory posture, preserved permissions and routing boundaries, and applicable line budgets without pinning non-safety prose.
- [x] #11 Verification passes focused Forbin template tests plus pnpm check, pnpm typecheck, and pnpm test.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Task-size preflight: ready. The work is bounded to generated Forbin workflow templates and structural tests; no split, blocker, or unsafe condition found.

1. Add a compact add/update/retain/remove/none test-disposition contract to single-task Forbin and loop task-runner guidance, allowing straightforward local tests and reserving gb-tester delegation for non-trivial test work.
2. Refine gb-tester with the detailed regression-value rubric, anti-brittleness guidance, explicit no-edit authority, and structured result evidence.
3. Add a narrow gb-reviewer test-quality lens without changing selective review triggers, permissions, or routing boundaries.
4. Update structural template tests for the new contracts and preserved safety boundaries while retaining applicable line budgets.
5. Run focused Forbin template tests, pnpm check, pnpm typecheck, and pnpm test; then follow task-finalization guidance and ask before optional reviewer invocation because generated workflow templates are a hard review trigger.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented the risk-based test workflow slice in src/features/forbin.ts and test/init.test.ts. Main Forbin and loop task-runner now require add/update/retain/remove/none dispositions and permit straightforward local tests while routing only non-trivial test work to gb-tester. gb-tester now evaluates observable contracts, plausible regressions, and existing coverage; may return no edit; avoids duplicate/private/brittle tests; and reports structured evidence. gb-reviewer now applies a narrow two-sided test-quality lens without changing review triggers. Preserved permissions, routing boundaries, and line budgets. Focused verification: pnpm vitest run test/init.test.ts -t "forbin templates" passed (24 passed, 118 skipped); git diff --check passed. Two initial focused runs exposed the 80-line Forbin budget (84 then 81 lines); required gb-oracle critique recommended combining independent builder/tester routing sentences on one line, after which the focused suite passed.

Final automated validation passed after Biome-only cleanup: focused Forbin templates 24 passed/118 skipped; pnpm check clean; pnpm typecheck clean; pnpm test 142 passed; git diff --check clean. Final owned diff is limited to src/features/forbin.ts and test/init.test.ts. The pre-existing .opencode/opencode.json modification remains unrelated and untouched.

Optional read-only gb-reviewer finalization review completed with verdict pass. No must-fix, should-fix, nit, question, or verification-gap findings. Reviewer confirmed AC #1-#11, progressive disclosure, unchanged selective triggers and routing/permissions, and applicable line budgets; recommendation: finalize TASK-41.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented risk-based testing decisions across Forbin workflows. Main Forbin and loop task-runner guidance now require an add/update/retain/remove/none disposition for non-trivial changes, permit straightforward local regression tests, and reserve gb-tester for non-trivial test work. gb-tester now applies an observable-contract and regression-value rubric, rejects duplicate/private/brittle coverage, may return no edit, and reports structured evidence. gb-reviewer now evaluates both missing and unnecessary regression defenses only when tests are materially in scope, without changing selective review triggers, permissions, or routing boundaries.

Verification passed: focused Forbin templates (24 passed, 118 skipped), pnpm check, pnpm typecheck, pnpm test (142 passed), git diff --check, and optional gb-reviewer finalization review (pass, no findings).

Changed files: src/features/forbin.ts; test/init.test.ts. The unrelated pre-existing .opencode/opencode.json modification was not touched.

Documentation drift: no durable documentation appears stale; defer /map-repo to the containing milestone or an explicit repository-documentation refresh.
<!-- SECTION:FINAL_SUMMARY:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 The final summary includes a one-line documentation-drift note; defer /map-repo to the containing milestone or an explicit repository-documentation refresh rather than requiring a per-task Scribe assessment.
<!-- DOD:END -->
