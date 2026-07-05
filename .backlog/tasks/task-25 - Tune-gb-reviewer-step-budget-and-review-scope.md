---
id: TASK-25
title: Tune gb-reviewer step budget and review scope
status: Done
assignee:
  - '@forbin'
created_date: '2026-07-04 23:44'
updated_date: '2026-07-05 00:41'
labels:
  - forbin
  - workflow
  - review
dependencies: []
modified_files:
  - src/features/forbin.ts
  - test/init.test.ts
  - .opencode/agent/forbin.md
  - .opencode/agent/gb-reviewer.md
priority: high
ordinal: 17000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Improve the managed `gb-reviewer` workflow after recent opencode session review showed that 4 of 5 reviewer invocations reached the configured step cap. The reviewer produced useful findings, including real blockers, so keep the workflow but tune it for reliable final verdicts: increase the max step budget to 18 and narrow the default posture toward blocker-focused finalization rather than exhaustive broad audits.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The managed `gb-reviewer` template sets `steps: 18`, and template/install tests assert the new step budget.
- [x] #2 Reviewer instructions explicitly prioritize producing the required verdict and final recommendation once material evidence is sufficient, instead of exhausting steps on a broad audit.
- [x] #3 Reviewer instructions narrow default scope to task-owned or caller-supplied files/diffs, acceptance criteria or stated intent, verification evidence, and material correctness/safety/contract risks.
- [x] #4 Reviewer instructions discourage rerunning tests unless requested, missing, failed, contradictory, or materially insufficient for the verdict.
- [x] #5 Reviewer instructions keep documentation outside the reviewed scope non-blocking unless it affects acceptance criteria, safety, public contracts, or verification evidence.
- [x] #6 Forbin or reviewer guidance encourages review prompts to include owned files, verification already run, exclusions for unrelated dirty files, and a blocker-focused review request.
- [x] #7 Tests cover the step-budget change and the new scope/finish-verdict guardrails in the generated workflow template.
- [x] #8 Verification includes focused Forbin template tests plus normal checks appropriate for workflow-template changes.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Preflight classification: ready. The task is bounded to the managed gb-reviewer template, focused template assertions, and installed generated artifact refresh if needed.

Implementation steps:
1. Update `gbReviewerTemplate()` to use `steps: 18`.
2. Tighten gb-reviewer guidance so it is blocker-focused, favors task-owned/caller-supplied scope, avoids broad audits, reserves budget for the final verdict, and reruns tests only when evidence is missing, failed, contradictory, requested, or materially insufficient.
3. Add/adjust template tests for the step budget and new verdict/scope/test/docs prompt guardrails.
4. Refresh installed managed `.opencode/agent/gb-reviewer.md` only if source-template changes make the repo artifact stale.
5. Run focused Forbin template tests, then normal checks appropriate for workflow template changes.
6. Ask Scribe for a documentation-maintenance assessment before finalization; write docs only with explicit approval.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight: classified TASK-25 as ready. Context reviewed: TASK-19/TASK-22 history, Backlog workflow docs for gb-reviewer scope discipline, and current `gbReviewerTemplate()` plus matching tests. No blocker, split need, or unsafe condition found.

Implemented TASK-25 template tuning. Updated `gbReviewerTemplate()` to `steps: 18`; added blocker-focused and verdict-budget guidance; narrowed default scope to task-owned/caller-supplied files/diffs, acceptance criteria or stated intent, supplied verification evidence, and material correctness/safety/contract/scope/verification risks; discouraged rerunning tests unless requested, missing, failed, contradictory, or materially insufficient; clarified outside-scope documentation drift is non-blocking by default. Updated Forbin review invocation guidance to pass owned files or diff scope, verification already run, unrelated dirty files/areas to ignore, and specific acceptance criteria or risks. Refreshed managed installed artifacts with `corepack pnpm dev init forbin --force` after one failed command using an extra `--` (`corepack pnpm dev -- init forbin --force`) treated `--force` as a target. Added template assertions for the new step budget and guardrails. Verification passed: `corepack pnpm vitest run test/init.test.ts -t "forbin"` (36 passed, 96 skipped), `corepack pnpm check`, `corepack pnpm typecheck`, and `corepack pnpm test` (132 passed). Scribe-style documentation assessment completed: doc-3/doc-4 updates are recommended to document the tuned gb-reviewer posture and risk, AGENTS/README do not need updates, no decision record needed, and docs are not a hard finalization blocker; no docs were written because explicit documentation-write approval was not requested.

Optional gb-reviewer finalization review was recommended because generated Ghostbox workflow templates and reviewer behavior changed. User explicitly declined review and approved completing the task now; verification and acceptance criteria are otherwise complete.

Publication: user invoked commit-push after finalization. Commit `bebc0be` (`fix: refine gb-reviewer review guidance`) was created and pushed to `origin/workflow/selective-worker-delegation`. Files committed: `.opencode/agent/forbin.md`, `.opencode/agent/gb-reviewer.md`, `src/features/forbin.ts`, and `test/init.test.ts`. Commit-pusher did not run tests because it is commit-only; prior TASK-25 verification remained `corepack pnpm vitest run test/init.test.ts -t "forbin"`, `corepack pnpm check`, `corepack pnpm typecheck`, and `corepack pnpm test`.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Tuned the managed gb-reviewer workflow to reduce step-limit truncation while keeping reviews focused. The reviewer template now uses `steps: 18`, prioritizes blocker-focused finalization and required verdict output, stays within task-owned/caller-supplied scope, avoids unrelated dirty-file review, reruns tests only when evidence is requested/missing/failed/contradictory/insufficient, and treats outside-scope doc drift as non-blocking by default. Forbin guidance now asks callers to pass owned files or diff scope, verification already run, exclusions for unrelated dirty files/areas, and specific acceptance criteria or risks. Refreshed installed managed forbin/reviewer artifacts and added template assertions. Verified with focused Forbin template tests, Biome check, typecheck, and full test suite. Scribe-style assessment recommended optional doc-3/doc-4 follow-up updates but found no hard finalization blocker; no docs were written without explicit approval.
<!-- SECTION:FINAL_SUMMARY:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Before finalization, ask Scribe to assess whether workflow docs, glossary, risks, or decisions need durable updates; write only with explicit approval.
<!-- DOD:END -->
