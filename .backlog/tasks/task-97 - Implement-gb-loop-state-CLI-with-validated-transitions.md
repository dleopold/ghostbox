---
id: TASK-97
title: Implement gb loop state CLI with validated transitions
status: To Do
assignee: []
created_date: '2026-08-14 18:40'
updated_date: '2026-08-14 20:09'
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
- [ ] #1 state.json is schema-validated on every read and write, with a versioned schema
- [ ] #2 Illegal transitions are rejected with actionable errors, including advance before a recorded reconciliation and reconcile before finalization
- [ ] #3 Reconciliation records capture a per-dependent outcome of no-impact, bounded-edit, or invalidated
- [ ] #4 Iteration and review-cycle counters can only move forward and are never accepted from free-form input
- [ ] #5 Focused vitest coverage exercises legal and illegal transition paths
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Draft Plan (advisory — written at planning time from the decision-2 design discussion; verify against current code at activation).

Findings:
- State file: .gb/loop/state.json, gitignored, versioned schema. Holds the charter (task ids, budgets, git policy, dependency order), per-task status (pending/active/parked/done) with a finalized-to-reconciled sub-state, and forward-only iteration and review-cycle counters.
- Verbs: init, status, checkpoint, park, reconcile, advance. Transition legality mirrors how the backlog CLI validates task edits: advance is illegal until a reconciliation record exists for the finalized task (even when every dependent is no-impact); reconcile is illegal before finalization.
- Reconciliation records carry a per-dependent outcome: no-impact, bounded-edit, or invalidated.
- Command forms should follow the one-mutation-per-direct-command shape used by the backlog permission rules in the forbin template, so agent permission matching stays simple.
- Wiring: new command module under src/commands/ registered in src/program.ts, same pattern as existing gb subcommands.

Ruled out:
- Any parsing of agent output, session spawning, or step sequencing inside the CLI — that is the retired control-plane slope (decision-1). The CLI records and validates only.
- Committing state.json — durable truth belongs in Backlog notes and git commits; state.json is operational and disposable, which the kill-and-resume eval (TASK-102) enforces.
<!-- SECTION:PLAN:END -->
