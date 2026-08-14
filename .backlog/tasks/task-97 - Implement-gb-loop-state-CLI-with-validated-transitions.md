---
id: TASK-97
title: Implement gb loop state CLI with validated transitions
status: Done
assignee: []
created_date: '2026-08-14 18:40'
updated_date: '2026-08-14 20:21'
labels: []
dependencies: []
priority: high
ordinal: 155000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Minimal command surface owning .gb/loop/state.json for charter-based loop mode per decision-2. Verbs: init, status, checkpoint, reconcile, park, advance. The CLI records and validates loop state; it never sequences, spawns, or parses agent output. This is the deterministic core that removes prose from the iteration seam.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 state.json is schema-validated on every read and write, with a versioned schema
- [x] #2 Illegal transitions are rejected with actionable errors, including advance before a recorded reconciliation and reconcile before finalization
- [x] #3 Reconciliation records capture a per-dependent outcome of no-impact, bounded-edit, or invalidated
- [x] #4 Iteration and review-cycle counters can only move forward and are never accepted from free-form input
- [x] #5 Focused vitest coverage exercises legal and illegal transition paths
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Implemented deterministic loop-state core in src/commands/loop.ts: versioned schema (v1) with a full validator run on every read and write; pure transitions createLoopState/checkpointLoop/reconcileLoop/advanceLoop/parkLoop returning fresh validated state or throwing LoopStateError with actionable messages. Wired 'gb loop' verbs (init/status/checkpoint/reconcile/park/advance) in src/program.ts, one mutation per direct subcommand. Coverage in test/loop.test.ts.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Files: src/commands/loop.ts (core+validator+fs), src/program.ts (gb loop wiring), test/loop.test.ts (20 tests). State lives at .gb/loop/state.json, disposable, never committed by the CLI. Task status enum pending/active/parked/done with a finalized-to-reconciled phase sub-state on the single current task; done tasks form a validated leading prefix. Illegal transitions rejected: reconcile-before-finalization and advance-before-reconciliation (a reconciliation record is required even when every dependent is no-impact, incl. the final task with empty dependents). Reconciliation records a per-dependent bounded outcome (no-impact|bounded-edit|invalidated) and must cover exactly the downstream charter tasks. Iteration/review counters increment only by one via checkpoint, bounded by charter budgets, never taken from free-form input; the validator also rejects a persisted file whose checkpoint history was rewound. The CLI records and validates only — no sequencing, spawning, or agent-output parsing (decision-1/decision-2). Verified: pnpm typecheck, pnpm check, pnpm test (343 pass), pnpm build, and an end-to-end lifecycle smoke test against the built binary.
<!-- SECTION:NOTES:END -->
