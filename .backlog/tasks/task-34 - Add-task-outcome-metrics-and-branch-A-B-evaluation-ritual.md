---
id: TASK-34
title: >-
  Task outcome metrics + A/B ritual (implemented then reverted; deferred to
  controlled experiment)
status: Done
assignee:
  - '@claude'
created_date: '2026-07-07 04:11'
updated_date: '2026-07-07 14:22'
labels:
  - workflow
  - metrics
dependencies:
  - TASK-28
references:
  - 'https://claude.ai/code/artifact/6d37f841-cdd5-4e60-8a7d-864c0282ac77'
priority: high
ordinal: 26000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Phase P6 of the 2026-07-06 workflow review plan (decision D8). Add lightweight outcome instrumentation so future workflow tuning is judged on data instead of impressions. Must be live before the delegation rewrite (P3) merges. Suggested branch: workflow/p6-metrics.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Finalization guidance in forbinAgentTemplate() and gbTaskRunnerTemplate() requires a fixed one-line metrics block in the final summary: delegations by worker, approximate turns, verification result, and a rework yes/no flag.
- [ ] #2 A Backlog decision records the evaluation ritual: workflow-behavior changes ship on a branch and merge only after neutral-or-better metrics on comparable tasks versus the prior branch.
- [ ] #3 Structural tests cover the metrics-line requirement; full suite passes.
- [ ] #4 The next three finalized tasks contain the metrics line (verified after the fact; recorded in notes when observed).
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Branch: workflow/p6-metrics (from master; P0-P5 already merged). Preflight: ready (generated-template change, never light). Plan: (1) add a fixed one-line metrics block requirement to forbinAgentTemplate() finalization guidance and gbTaskRunnerTemplate() structured-summary guidance, shared format `Metrics: delegations=<worker:count,...>; turns~<n>; verification=<pass|fail|partial>; rework=<yes|no>`; (2) add a Backlog decision recording the branch A/B evaluation ritual; (3) add a structural test asserting both templates carry the metrics-line requirement; keep body line budgets; (4) run pnpm check/typecheck/test.

Implemented on workflow/p6-metrics. Changes: (1) forbinAgentTemplate() finalization guidance now requires the fixed metrics line and lists it in the closing report; gbTaskRunnerTemplate() structured-summary section requires the same line. Shared format: `Metrics: delegations=<worker:count,…|none>; turns~<n>; verification=<pass|fail|partial|none>; rework=<yes|no>`. (2) decision-1 records the branch A/B evaluation ritual (neutral-or-better metrics gate before merging workflow-behavior branches); status left 'proposed' since it is adopted on merge, and the CLI (v1.47.1) has no decision-status edit. Decision body sections filled directly because the CLI create supports only title+status — frontmatter metadata was left CLI-managed. (3) Added structural test 'requires a fixed one-line metrics block in final summaries' asserting both templates carry the format, the 'fixed one-line metrics block' phrase, the field gloss, and forbin's closing-report enumeration. Bumped forbin body line ceiling 80->82 for the added required line (runner had headroom at 40). Verification: pnpm test 114 passed, pnpm typecheck clean, pnpm check clean. AC#4 is a post-merge observation criterion (next three finalized tasks); left unchecked — TASK-34's own final summary carries the first metrics line as data point 1.

REVERSAL (2026-07-07): this task's deliverables were undone the same cycle. The self-reported metrics line was removed from forbinAgentTemplate()/gbTaskRunnerTemplate() (commit bb04e98), the structural test was dropped, the forbin body budget restored to 80, and decision-1 (AC#2) was deleted — no Backlog decision CLI exists to withdraw it, so the file was git-removed. Rationale: soft delegation is abandoned outright, so a branch-vs-branch metrics gate is no longer wanted; the metric was also self-reported/gameable and treated cheap-model (scout/librarian) and primary-model (builder/tester) delegations as fungible. What we actually decided: keep the mechanical delegation triggers (TASK-35, merged), track nothing per-task for now, and defer rigorous evaluation to a future controlled experiment (predefined prompts in identical repo fixtures under no-/some-/always-delegation arms, measured objectively via 'opencode run --format json' and/or a metrics plugin). ACs #1-3 unchecked because their artifacts no longer exist; AC#4 was never applicable. Status left Done = closed/resolved (no cancelled status exists); a separate task will track the controlled experiment when it is scheduled.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added lightweight outcome instrumentation for workflow tuning (P6/D8). forbinAgentTemplate() and gbTaskRunnerTemplate() now require a fixed one-line metrics block at the end of every final summary — `Metrics: delegations=<worker:count,…|none>; turns~<n>; verification=<pass|fail|partial|none>; rework=<yes|no>` — and Forbin's closing report enumerates it. decision-1 records the branch A/B evaluation ritual: workflow-behavior branches merge only after neutral-or-better metrics versus the prior branch on comparable tasks. A structural test pins the metrics-line requirement across both templates; forbin body ceiling raised 80->82 for the added line. AC#4 (next three finalized tasks carry the line) is a post-merge observation criterion, left unchecked. Verification: pnpm test 114 passed, typecheck clean, biome check clean. No durable-doc drift (AGENTS.md operational guidance unaffected; ritual captured as a decision). Metrics: delegations=none; turns~1; verification=pass; rework=no.
<!-- SECTION:FINAL_SUMMARY:END -->
