---
id: TASK-21
title: Nudge Ghostbox agents toward selective worker delegation
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-03 23:32'
updated_date: '2026-07-04 01:15'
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
- [ ] #1 Implementation begins from a new git branch created from the current baseline; final notes record the branch name used.
- [ ] #2 Icculus generated guidance includes a soft delegation checkpoint that encourages gb-scout for unclear files, symbols, task boundaries, blast radius, or code-behavior evidence, and gb-librarian for external docs, framework/API behavior, version-specific contracts, or provider/CLI semantics that affect task scope.
- [ ] #3 Icculus guidance preserves planning-only boundaries: gb-builder and gb-tester are not used for normal planning or implementation, gb-oracle remains the high-risk/ambiguity critique path, and direct planning remains acceptable for simple or already-evidenced cases.
- [ ] #4 Forbin generated guidance includes a soft delegation checkpoint before implementation that encourages gb-scout when relevant files, blast radius, multi-module behavior, generated workflow/config changes, or prior failed attempts make direct editing less reliable.
- [ ] #5 Forbin guidance encourages gb-builder for clear non-trivial implementation slices and gb-tester for focused test additions or repair, with explicit owner files/modules, forbidden/shared areas, and parent fan-in verification when delegation is used.
- [ ] #6 Forbin guidance preserves existing safety constraints from TASK-16 and TASK-20: normal Forbin remains single-task by default, /forbin does not imply loop mode, /forbin-loop remains serial-only/fresh-worker oriented, and parallel implementation is allowed only under existing explicit wave constraints.
- [ ] #7 Prompt language includes direct-execution escape hatches so small obvious one-file edits, already-known changes, or cases where delegation would add overhead can proceed without spawning workers.
- [ ] #8 Tests cover the generated template language for the new Icculus and Forbin delegation nudges, direct-execution escape hatches, parent verification responsibility, and preservation of single-task and /forbin-loop constraints.
- [ ] #9 Verification includes focused init template tests for icculus/forbin plus normal project checks appropriate for workflow template changes.
- [ ] #10 Forbin guidance preserves the planning split: Icculus-created tasks define durable what/why/constraints, Forbin records the current executable how in the Backlog Implementation Plan section before non-trivial edits or worker delegation, and worker prompts carry only tactical slice instructions without redefining acceptance criteria.
<!-- AC:END -->



## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Before finalization, ask Scribe to assess whether durable workflow docs or decisions should mention the selective delegation policy; write docs or decisions only with explicit approval.
<!-- DOD:END -->
