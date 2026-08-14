---
id: TASK-97
title: Implement gb loop state CLI with validated transitions
status: To Do
assignee: []
created_date: '2026-08-14 18:40'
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
