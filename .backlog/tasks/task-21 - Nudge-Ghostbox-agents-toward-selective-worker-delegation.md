---
id: TASK-21
title: Nudge Ghostbox agents toward selective worker delegation
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-03 23:32'
updated_date: '2026-07-04 02:40'
labels:
  - workflow
  - forbin
  - icculus
dependencies: []
references:
  - TASK-16
  - TASK-20
modified_files:
  - src/features/icculus.ts
  - src/features/forbin.ts
  - test/init.test.ts
priority: high
ordinal: 13000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Tune the managed Icculus and Forbin workflow guidance so they consider focused Ghostbox worker agents more often without making delegation mandatory. Icculus should be nudged toward gb-scout and gb-librarian when planning quality depends on code or external-doc evidence, while keeping gb-oracle as the high-risk critique path. Forbin should be nudged toward gb-scout before uncertain edits and toward gb-builder/gb-tester for clear implementation or test slices, while preserving single-task Forbin semantics, parent accountability, and /forbin-loop serial/fresh-worker boundaries.

Because this changes workflow behavior, do the implementation on a new branch from the current baseline so the change can be reverted easily if agent quality degrades. Suggested branch name: workflow/selective-worker-delegation.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Implementation begins from a new git branch created from the current baseline; final notes record the branch name used.
- [x] #2 Icculus generated guidance includes a soft delegation checkpoint that encourages gb-scout for unclear files, symbols, task boundaries, blast radius, or code-behavior evidence, and gb-librarian for external docs, framework/API behavior, version-specific contracts, or provider/CLI semantics that affect task scope.
- [x] #3 Icculus guidance preserves planning-only boundaries: gb-builder and gb-tester are not used for normal planning or implementation, gb-oracle remains the high-risk/ambiguity critique path, and direct planning remains acceptable for simple or already-evidenced cases.
- [x] #4 Forbin generated guidance includes a soft delegation checkpoint before implementation that encourages gb-scout when relevant files, blast radius, multi-module behavior, generated workflow/config changes, or prior failed attempts make direct editing less reliable.
- [x] #5 Forbin guidance encourages gb-builder for clear non-trivial implementation slices and gb-tester for focused test additions or repair, with explicit owner files/modules, forbidden/shared areas, and parent fan-in verification when delegation is used.
- [x] #6 Forbin guidance preserves existing safety constraints from TASK-16 and TASK-20: normal Forbin remains single-task by default, /forbin does not imply loop mode, /forbin-loop remains serial-only/fresh-worker oriented, and parallel implementation is allowed only under existing explicit wave constraints.
- [x] #7 Prompt language includes direct-execution escape hatches so small obvious one-file edits, already-known changes, or cases where delegation would add overhead can proceed without spawning workers.
- [x] #8 Tests cover the generated template language for the new Icculus and Forbin delegation nudges, direct-execution escape hatches, parent verification responsibility, and preservation of single-task and /forbin-loop constraints.
- [x] #9 Verification includes focused init template tests for icculus/forbin plus normal project checks appropriate for workflow template changes.
- [x] #10 Forbin guidance preserves the planning split: Icculus-created tasks define durable what/why/constraints, Forbin records the current executable how in the Backlog Implementation Plan section before non-trivial edits or worker delegation, and worker prompts carry only tactical slice instructions without redefining acceptance criteria.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Preflight classification: ready. Scope is bounded to managed Icculus/Forbin workflow template text plus template assertions in test/init.test.ts; no dependency, CLI package shape, or broad subsystem changes are needed. Branch: workflow/selective-worker-delegation.

1. Add an Icculus soft delegation checkpoint that nudges gb-scout/gb-librarian for evidence gaps while preserving direct planning, gb-oracle critique, and no normal builder/tester implementation.
2. Add a Forbin soft delegation checkpoint before implementation that nudges gb-scout for uncertainty and gb-builder/gb-tester for clear non-trivial slices, while preserving owner-file contracts, parent fan-in verification, single-task semantics, /forbin-loop serial/fresh-worker constraints, and direct-execution escape hatches.
3. Update focused init template tests for the new language and preservation constraints.
4. Run focused icculus/forbin template tests plus project checks appropriate for workflow-template changes.
5. Ask Scribe for documentation-maintenance assessment, then record final notes, checked acceptance criteria, and terminal status.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. Created and switched to branch workflow/selective-worker-delegation from the current baseline before implementation. Reviewed TASK-16/TASK-20 context, existing template code, and template assertions; no relevant worker-delegation docs/decisions were found in Backlog search.

Implemented selective delegation nudges in src/features/icculus.ts and src/features/forbin.ts, plus template assertions in test/init.test.ts. Focused verification passed: corepack pnpm vitest run test/init.test.ts -t "icculus templates|forbin templates" (42 passed, 83 skipped).

Final review: gb-reviewer returned pass-with-nits with no must-fix or should-fix findings. Non-blocking nit: doc-3/doc-4 should be updated later with explicit approval to describe the selective delegation policy and refresh stale workflow wording. Scribe assessment also recommended doc-3/doc-4 updates; no documentation writes were performed in this task pass.

Final validation passed: corepack pnpm vitest run test/init.test.ts -t "icculus templates|forbin templates"; corepack pnpm check; corepack pnpm typecheck; corepack pnpm test; git diff --check. Changed files: src/features/icculus.ts, src/features/forbin.ts, test/init.test.ts. Branch used: workflow/selective-worker-delegation. Scribe assessment recommended later doc-3/doc-4 updates with explicit approval; no docs or decisions were written. gb-reviewer final verdict: pass-with-nits, no blocking findings.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented selective worker delegation nudges for managed Icculus and Forbin guidance. Icculus now has a soft planning-worker checkpoint for gb-scout/gb-librarian evidence while preserving direct planning, planning-only boundaries, and gb-oracle critique. Forbin now has a pre-implementation delegation checkpoint for gb-scout, gb-builder, and gb-tester, with direct-execution escape hatches, parent fan-in verification, preserved single-task and /forbin-loop constraints, and explicit planning-split language. Added template assertions covering the new guidance and preservation constraints. Verified with focused icculus/forbin template tests, check, typecheck, full test suite, git diff --check, and gb-reviewer pass-with-nits.
<!-- SECTION:FINAL_SUMMARY:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Before finalization, ask Scribe to assess whether durable workflow docs or decisions should mention the selective delegation policy; write docs or decisions only with explicit approval.
<!-- DOD:END -->
