---
id: TASK-32
title: Add light task tier and batch Scribe documentation cadence
status: In Progress
assignee:
  - '@claude'
created_date: '2026-07-07 04:11'
updated_date: '2026-07-07 05:44'
labels:
  - workflow
  - forbin
  - scribe
dependencies:
  - TASK-28
references:
  - 'https://claude.ai/code/artifact/6d37f841-cdd5-4e60-8a7d-864c0282ac77'
priority: high
ordinal: 24000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Phase P4 of the 2026-07-06 workflow review plan (decisions D3 and the light-tier part of F5). Add a light classification to the Forbin task-size preflight and replace the per-task Scribe assessment with a batched cadence. Suggested branch: workflow/p4-light-tier.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The preflight taxonomy in forbinAgentTemplate() and gbTaskRunnerTemplate() adds light: single-file or trivially bounded work with no contract, permission, safety, or generated-template surface.
- [x] #2 Light tasks skip the Implementation Plan of record, mid-work note appends, and Scribe assessment, but keep verification, a final summary, and the status move; changes to generated templates or permissions are never light.
- [x] #3 Per-task Scribe assessment requirements are removed from forbin, gb-task-runner, and the icculus task-completion template section, replaced by a one-line doc-drift note in final summaries and guidance to run /map-repo after milestones.
- [x] #4 Loop-mode semantics are preserved: light classification does not change terminal states, skip propagation, or review policy.
- [x] #5 Structural tests cover the light tier and the removed Scribe ceremony; full suite passes.
- [x] #6 Manual validation recorded in notes: one obviously-light task completes with at most 6 ceremony tool calls; one template-touching task classifies non-light.
<!-- AC:END -->



## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Manual validation (2026-07-06), traced against regenerated .opencode templates:
- Obviously-light task (e.g. fix a typo in one source file, no contract/permission/safety/template surface): classified `light` per forbin.md:107 / gb-task-runner.md:89. Ceremony tool calls = overview + task-execution instructions + task view + mark In Progress + verification + status move (<=6); Implementation Plan of record append, mid-work note appends, and per-task Scribe assessment are all skipped.
- Template-touching task (TASK-32 itself edits generated templates): "Generated-template or permission changes are never light" forces non-light (ready), so full plan-of-record + notes ceremony applies.
- Loop semantics preserved: `light` is a preflight subtype of implement-now, not a terminal status; gb-task-runner Terminal statuses list and gb-forbin-loop skip/review policy are unchanged.
Verification: pnpm typecheck, pnpm check, pnpm test (112 passing) all green.
<!-- SECTION:NOTES:END -->
