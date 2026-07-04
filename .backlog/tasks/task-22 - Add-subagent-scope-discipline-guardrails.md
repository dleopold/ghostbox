---
id: TASK-22
title: Add subagent scope-discipline guardrails
status: Done
assignee:
  - '@forbin'
created_date: '2026-07-04 14:29'
updated_date: '2026-07-04 16:39'
labels:
  - workflow
  - forbin
  - agents
dependencies: []
references:
  - TASK-21
documentation:
  - doc-3
  - doc-4
modified_files:
  - src/features/forbin.ts
  - src/features/icculus.ts
  - test/init.test.ts
priority: high
ordinal: 14000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Tighten generated Ghostbox subagent guidance so focused worker agents stay inside their delegated purpose and report scope expansion back to the primary/orchestrating agent instead of pursuing adjacent work on their own. The trigger for this task was observing gb-reviewer broaden a TASK-21 review into documentation freshness checks; that was partly relevant because the task had a Scribe/docs DoD, but it exposed the need for clearer subagent guardrails.

The outcome should preserve selective delegation from TASK-21 while adding a general scope discipline contract for subagents: operate only within explicit prompt scope, treat adjacent discoveries as report-back material, stop when ownership or scope expands, and let the primary agent update plans, Backlog tasks, or delegation prompts. Reviewer-specific guidance should clarify when docs are in review scope and when potential doc drift should be reported as a non-blocking follow-up instead of becoming a broad audit.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Generated subagent guidance includes a shared scope-discipline contract: work only within explicit prompt scope, stay focused on the agent purpose, and avoid turning adjacent discoveries into unapproved work.
- [x] #2 Subagents are instructed to stop and report back when execution reveals scope expansion, ambiguous ownership, extra files/docs/tasks, forbidden/shared areas, or plan changes that require primary-agent direction.
- [x] #3 gb-reviewer guidance clarifies that documentation inspection is appropriate only when docs are in the reviewed scope, acceptance criteria/DoD references docs, docs are cited as evidence, or stale docs could materially invalidate the reviewed change; otherwise doc drift is reported as a possible follow-up without broad auditing.
- [x] #4 gb-builder and gb-tester guidance preserves owned-file/module boundaries and requires reporting conflicts or needed out-of-scope changes instead of editing beyond the delegated slice.
- [x] #5 Read-only agents gb-scout, gb-librarian, and gb-oracle keep findings scoped to the requested evidence, research, or critique and return recommendations without redefining implementation scope or acceptance criteria.
- [x] #6 Parent/orchestrator accountability remains explicit: primary agents own plan updates, Backlog scope changes, follow-up task decisions, integration/fan-in verification, and acceptance-criteria completion.
- [x] #7 Guidance preserves TASK-21 selective delegation behavior and direct-execution escape hatches; the new guardrails should constrain drift without making worker delegation mandatory.
- [x] #8 Tests cover generated template language for shared subagent scope discipline, reviewer doc-scope limits, builder/tester out-of-scope reporting, read-only agent boundaries, and parent accountability.
- [x] #9 Verification includes focused Forbin/Icculus template tests plus normal checks appropriate for generated workflow-template changes.
- [x] #10 Planning split guidance is softened to the hybrid model: Icculus may include a suggested implementation approach when it improves handoff or user review, but Forbin must validate or revise it against current code and owns the executable Backlog Implementation Plan before non-trivial edits or worker delegation.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Preflight classification: ready. Scope is bounded to generated Icculus/Forbin subagent guidance in src/features/icculus.ts and src/features/forbin.ts plus template assertions in test/init.test.ts. It builds directly on TASK-21 selective delegation and does not require new dependencies, public CLI behavior changes, or broad subsystem work.

1. Add shared subagent scope-discipline language to generated guidance: explicit prompt scope, agent purpose focus, adjacent discoveries as report-back material, and stop/report triggers for expansion, ambiguous ownership, forbidden/shared areas, extra files/docs/tasks, or plan changes.
2. Update reviewer, builder, tester, scout, librarian, oracle, and parent orchestrator guidance to encode their role-specific boundaries while preserving TASK-21 selective delegation and direct-execution escape hatches.
3. Soften Icculus/Forbin planning split language to the hybrid model: Icculus may suggest an implementation approach for handoff/review, while Forbin validates/revises and owns the executable Backlog Implementation Plan before non-trivial edits or worker delegation.
4. Add focused template assertions for shared subagent discipline, reviewer doc-scope limits, builder/tester out-of-scope reporting, read-only agent boundaries, parent accountability, selective delegation preservation, and hybrid planning split.
5. Run focused icculus/forbin template tests plus normal checks appropriate for generated workflow-template changes, then handle Scribe assessment and finalization.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Planning refinement added after discussion: do not reopen completed TASK-21 for this nuance. Treat TASK-21 as the completed historical implementation, and implement the hybrid planning split in this follow-up: Icculus can draft a suggested approach, while Forbin validates/revises and owns the executable implementation plan of record.

Preflight classification: ready. Reviewed TASK-22, TASK-21, doc-3/doc-4, and relevant templates/tests. CodeGraph identified the affected templates and tests. Proceeding with bounded edits to src/features/icculus.ts, src/features/forbin.ts, and test/init.test.ts.

Implemented subagent scope-discipline guardrails in generated workflow templates and tests. Added shared scope discipline to task-runner/reviewer/scout/librarian/oracle/builder/tester; role-specific reviewer doc-scope limits; builder/tester owned-slice boundaries; read-only subagent boundaries; parent Forbin accountability; and hybrid planning split language for Icculus/Forbin. Verification so far: direct pnpm was unavailable in this shell, so ran corepack pnpm vitest run test/init.test.ts -t "icculus templates|forbin templates" (47 passed, 83 skipped), corepack pnpm check, corepack pnpm typecheck, corepack pnpm test (130 passed), and git diff --check.

User asked to re-init this change in the current repo. Ran corepack pnpm dev -- init icculus forbin from the repo root, which regenerated installed .opencode icculus/forbin agent artifacts from the updated templates. Post-reinit verification passed: corepack pnpm vitest run test/init.test.ts -t "icculus templates|forbin templates" (47 passed, 83 skipped), corepack pnpm check, and git diff --check.

User invoked /commit-push after re-init. Commit-push result: committed and pushed 364d061 (feat: strengthen delegation boundaries) to origin workflow/selective-worker-delegation. Committed files included regenerated .opencode agent artifacts, src/features/forbin.ts, src/features/icculus.ts, and test/init.test.ts. Commit-only agent did not run tests; prior Forbin verification had already passed.

Scribe documentation assessment completed read-only. Recommendation: update docs yes, decision record probably no unless we want to formalize as a named repo policy. Suggested updates: doc-3 Icculus planning workflow, Forbin execution workflows, and Evidence with TASK-22; doc-4 Glossary entry/tightening for subagent scope discipline/selective delegation and Worker scope laundering mitigation. Risk if not updated: moderate doc staleness around report-back/don’t-expand worker boundaries. No documentation or decision writes were performed without explicit approval.

Finalization note: relevant verification passed before commit and after re-init where applicable. Full pre-commit validation passed: corepack pnpm vitest run test/init.test.ts -t "icculus templates|forbin templates"; corepack pnpm check; corepack pnpm typecheck; corepack pnpm test; git diff --check. After re-init of installed icculus/forbin artifacts, focused template tests, check, and git diff --check passed. User then invoked /commit-push, producing commit 364d061 and later Backlog auto-commit updates. Optional gb-reviewer finalization review was recommended because workflow templates/safety guidance changed; no explicit approval to invoke gb-reviewer was provided before user asked to continue, so no reviewer was run.

Post-finalization approved documentation maintenance: user approved updating docs and re-init here. Updated doc-3 with Icculus/Forbin subagent scope-discipline policy, reviewer doc-scope boundaries, hybrid planning split, and TASK-22 evidence. Updated doc-4 glossary/risk register with Subagent scope discipline, expanded selective delegation/planning split/parent accountability, and worker scope laundering mitigation. Re-ran corepack pnpm dev -- init icculus forbin; no additional working-tree diff remained. Verification passed: corepack pnpm vitest run test/init.test.ts -t "icculus templates|forbin templates" and corepack pnpm check. Working tree clean.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added explicit subagent scope-discipline guardrails to generated Ghostbox guidance. Shared worker guidance now requires staying within prompt scope and agent purpose, treating adjacent discoveries as report-back material, and stopping on scope expansion, ambiguous ownership, forbidden/shared areas, extra files/docs/tasks, or needed plan changes. gb-reviewer now limits documentation inspection to reviewed scope, docs-related AC/DoD/evidence, or materially invalidating stale docs; builder/tester now preserve delegated owned-slice boundaries; scout/librarian/oracle keep read-only findings scoped; Forbin parent accountability and hybrid Icculus/Forbin planning ownership are explicit. Regenerated installed icculus/forbin .opencode agent artifacts in this repo, added template assertions, verified with focused template tests, check, typecheck, full test suite, and git diff --check, and pushed commit 364d061 to origin workflow/selective-worker-delegation. Scribe assessed docs should be updated in doc-3/doc-4 if approved; no docs or decisions were written.
<!-- SECTION:FINAL_SUMMARY:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Before finalization, ask Scribe to assess whether doc-3/doc-4 or a workflow decision need updates for the new subagent scope-discipline policy; write docs or decisions only with explicit approval.
<!-- DOD:END -->
