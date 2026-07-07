---
id: TASK-34
title: Add task outcome metrics and branch A/B evaluation ritual
status: In Progress
assignee:
  - '@claude'
created_date: '2026-07-07 04:11'
updated_date: '2026-07-07 06:00'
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
