---
id: decision-1
title: >-
  Workflow-behavior changes ship on a branch and merge only after
  neutral-or-better outcome metrics
date: '2026-07-07 06:01'
status: proposed
---
## Context

The 2026-07-06 workflow review (phase P6) found that workflow-behavior tuning — Forbin/task-runner prompts, delegation rules, review triggers — was being judged on impressions rather than data. Without a lightweight outcome signal, each change is an untested guess and regressions are invisible. Phase P6 (TASK-34) adds a fixed one-line metrics block to every finalized task summary (delegations by worker, approximate turns, verification result, rework yes/no) so comparable tasks can be compared across prompt revisions.

## Decision

Workflow-behavior changes ship on their own `workflow/*` branch and merge into `master` only after their outcome metrics are neutral-or-better than the prior branch on comparable tasks. Evaluation ritual:

- Every finalized task ends its summary with the fixed metrics line: `Metrics: delegations=<worker:count,…|none>; turns~<n>; verification=<pass|fail|partial|none>; rework=<yes|no>`.
- Before merging a workflow-behavior branch, compare its finalized-task metrics against the previous branch's on comparable-scope tasks (similar size/preflight tier).
- Merge when the new branch is neutral-or-better: no material regression in turns, verification pass rate, or rework rate. A regression blocks the merge until explained or the change is revised.
- This applies to behavior-changing workflow edits (prompt guidance, delegation, review policy), not to pure test/doc refactors with no runtime behavior surface.

## Consequences

- Future workflow tuning is judged on recorded outcome data instead of impressions, and regressions surface before merge.
- The metrics line must be live before the delegation rewrite (P3) merges so that rewrite can be evaluated against a baseline.
- Metrics are approximate and self-reported by the finalizing agent; they are a directional signal, not precise instrumentation. Small sample sizes mean judgement still applies when calling a change neutral-or-better.
