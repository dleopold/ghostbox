---
id: TASK-35
title: Rewrite delegation guidance as mechanical triggers
status: In Progress
assignee:
  - '@claude'
created_date: '2026-07-07 04:11'
updated_date: '2026-07-07 06:10'
labels:
  - workflow
  - agents
  - delegation
dependencies:
  - TASK-31
  - TASK-34
references:
  - 'https://claude.ai/code/artifact/6d37f841-cdd5-4e60-8a7d-864c0282ac77'
priority: high
ordinal: 27000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Phase P3 of the 2026-07-06 workflow review plan (decisions D1 and D2). Replace the hedged soft delegation checkpoints in icculus and forbin with crisp mechanical triggers placed on the first screen of each prompt, with direct execution as the stated default. Depends on TASK-34 because the branch must not merge until metrics compare it against the prior behavior. Suggested branch: workflow/p3-delegation-triggers.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Forbin's pre-implementation delegation checkpoint is replaced by a trigger block immediately after the role statement: default direct execution; gb-scout when expected exploration exceeds ~5 files or 2 subsystems; gb-librarian when an external API/version contract affects scope; gb-oracle on twice-failed slices or irreversible decisions; gb-builder/gb-tester only inside explicit parallel waves (via the gb-parallel-waves skill) or /forbin-loop.
- [ ] #2 Icculus's soft delegation checkpoint is replaced by the same trigger form scoped to its three read-only workers, with direct planning as the default.
- [ ] #3 Hedged encouragement language (delegation is encouraged but not mandatory, and equivalents) is removed from both templates.
- [ ] #4 Single-task semantics, /forbin-loop boundaries, parent fan-in verification, and the planning split from TASK-21 are preserved.
- [ ] #5 Validation on three representative tasks recorded in notes: exploration-heavy delegates to scout, small bounded edit executes directly, external-API task delegates to librarian.
- [ ] #6 Branch merges only after TASK-34 metrics on comparable tasks are neutral or better versus the prior branch; the comparison is recorded in task notes.
<!-- AC:END -->
