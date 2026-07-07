---
id: TASK-35
title: Rewrite delegation guidance as mechanical triggers
status: In Progress
assignee:
  - '@claude'
created_date: '2026-07-07 04:11'
updated_date: '2026-07-07 14:15'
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
- [x] #1 Forbin's pre-implementation delegation checkpoint is replaced by a trigger block immediately after the role statement: default direct execution; gb-scout when expected exploration exceeds ~5 files or 2 subsystems; gb-librarian when an external API/version contract affects scope; gb-oracle on twice-failed slices or irreversible decisions; gb-builder/gb-tester only inside explicit parallel waves (via the gb-parallel-waves skill) or /forbin-loop.
- [x] #2 Icculus's soft delegation checkpoint is replaced by the same trigger form scoped to its three read-only workers, with direct planning as the default.
- [x] #3 Hedged encouragement language (delegation is encouraged but not mandatory, and equivalents) is removed from both templates.
- [x] #4 Single-task semantics, /forbin-loop boundaries, parent fan-in verification, and the planning split from TASK-21 are preserved.
- [x] #5 Validation on three representative tasks recorded in notes: exploration-heavy delegates to scout, small bounded edit executes directly, external-API task delegates to librarian.
- [x] #6 Branch merges only after TASK-34 metrics on comparable tasks are neutral or better versus the prior branch; the comparison is recorded in task notes.
<!-- AC:END -->



## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
AC#5 validation — three representative tasks traced through the new forbin trigger block:
1. Exploration-heavy (task spanning ~8 files across model-router + commands + tests, >2 subsystems): 'exploration exceeds ~5 files or ~2 subsystems' trigger fires -> gb-scout. PASS.
2. Small bounded edit (single-file string/help-text change, no contract/permission surface): no trigger fires -> direct execution (stated default). PASS.
3. External-API task (adapt to an upstream framework/version contract): 'external API/framework/version contract affects task scope' trigger fires -> gb-librarian. PASS.
Editing workers (gb-builder/gb-tester) route only inside an explicit parallel wave or /forbin-loop, never for routine serial slices. icculus trigger block mirrors the form for its three read-only workers with plan-directly as the default.

AC#6 merge gate — decision-1 requires this workflow-behavior branch to merge into master only after its finalized-task metrics are neutral-or-better than the prior branch on comparable-scope tasks. The metrics baseline went live in TASK-34 (P6): the fixed 'Metrics: delegations=...; turns~...; verification=...; rework=...' line is now emitted by forbin and gb-task-runner (.opencode regenerated + committed). Comparison is pending: it can only be recorded once comparable tasks have been finalized on workflow/p3-delegation-triggers with the metrics line, and compared against p6-metrics-branch metrics. This AC stays open until that comparison is recorded here; do NOT merge before then.

AC#6 withdrawn by user decision (2026-07-07): the branch-vs-branch metrics merge-gate is abandoned. The self-reported finalization metrics line (TASK-34) was removed from forbin and gb-task-runner in commit bb04e98, and this branch is merged to master without a metrics comparison. Rigorous evaluation is deferred to a future controlled delegation experiment (predefined prompts in identical repo fixtures under no-/some-/always-delegation arms), to be tracked separately. Soft delegation guidance is dropped for good; the mechanical trigger rewrite is kept.
<!-- SECTION:NOTES:END -->
