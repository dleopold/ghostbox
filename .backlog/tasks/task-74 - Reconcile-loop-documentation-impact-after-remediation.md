---
id: TASK-74
title: Reconcile loop documentation impact after remediation
status: To Do
assignee: []
created_date: '2026-07-24 23:23'
labels:
  - forbin
  - loop
  - scribe
  - documentation
  - finalization
dependencies: []
references:
  - TASK-70
  - TASK-72
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - src/features/scribe.ts
  - test/init.test.ts
priority: high
type: bug
ordinal: 88000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Prevent /forbin-loop from stopping on documentation-impact evidence that was superseded by remediation or another material state change. Bind documentation classification to the latest effective task generation, automatically obtain one fresh bounded classification when evidence is stale, and defer aggregate durable-context maintenance to an explicit parent or milestone owner instead of blocking child completion. Preserve strict boundaries for task-local required documentation, unresolved decisions, unsafe scope, and Scribe writes.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A documentation proposal is bound to the effective implementation, task, dependency, and documentation baseline generation; remediation or another material input change supersedes stale proposals without mutating their audit record.
- [ ] #2 A stale or contradictory documentation proposal triggers at most one fresh read-only classification for the current generation instead of immediately blocking finalization; unchanged inputs cannot cause repeated classification or oscillation.
- [ ] #3 Current `no-durable-drift` proceeds to finalization, while exact bounded task-local durable drift automatically routes through one fresh Scribe handoff and verifies the named outputs before finalization.
- [ ] #4 Aggregate, cross-task, or milestone-level documentation drift may be deferred without blocking a child only when a named parent, root, or milestone owns a structured obligation; sibling obligations for the same output are deduplicated without losing provenance.
- [ ] #5 Documentation remains task-local and non-deferrable when required by acceptance criteria, needed by a downstream task, recording an established prerequisite decision, or correcting managed `AGENTS.md` guidance needed for correct subsequent execution.
- [ ] #6 Parent or root finalization consumes, discharges, or routes every inherited deferred obligation; orphaned, ambiguous, owner-decision-dependent, broadened, unsafe, or exhausted-Scribe obligations remain blocking.
- [ ] #7 Documentation reclassification and bounded documentation-only updates preserve a passed implementation review; any product, source, generated artifact, test, acceptance meaning, or verification change invalidates the relevant review evidence.
- [ ] #8 Focused tests cover remediation from durable drift to no drift, no drift to exact durable drift, deferred child drift, sibling deduplication, downstream-required documentation, orphaned obligations, same-generation oscillation defense, and retained hard blockers.
- [ ] #9 Source templates, generated Forbin and Scribe artifacts, README, compact managed guidance, and durable workflow and risk documentation are synchronized; `pnpm check`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `git diff --check` pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Final summary reports superseded proposal handling, immediate and deferred documentation outcomes, Scribe dispatch count, verification evidence, and a one-line documentation-drift assessment; recommend `/map-repo` after the completed milestone.
<!-- DOD:END -->
