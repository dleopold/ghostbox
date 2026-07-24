---
id: TASK-75
title: Add bounded recovery dispositions to Forbin loop
status: To Do
assignee: []
created_date: '2026-07-24 23:24'
labels:
  - forbin
  - loop
  - recovery
  - remediation
  - split
dependencies:
  - TASK-72
references:
  - TASK-72
  - TASK-74
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - src/commands/forbin-manifest.ts
  - src/commands/forbin-resume.ts
  - test/init.test.ts
  - test/forbin-manifest.test.ts
priority: high
type: enhancement
ordinal: 89000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Audit every non-done /forbin-loop transition and distinguish automatic recomputation, visible pause/resume, parent or milestone deferral, and terminal failure. Let the in-session controller recover from mechanically correctable control-plane defects without weakening safety, ownership, verification, approval, or write boundaries. This task does not introduce unbounded retries, infer product decisions, broaden worker scope, or make partial Backlog writes silently retryable.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Every non-done controller and worker transition is assigned one documented disposition: bounded automatic recovery, visible pause/resume, named-owner deferral, or terminal stop; progress and final reports expose the disposition, cause, attempts, and downstream implications.
- [ ] #2 Automatic recovery is limited to side-effect-free or exactly bounded mechanically deterministic operations, is keyed to material input generation, and cannot repeat on unchanged inputs or conceal oscillation and no-progress defects.
- [ ] #3 A split execution-order defect is mechanically corrected only when the dependency graph and an established canonical tie-break determine one scope-preserving acyclic order; ambiguous ownership, multiple semantically meaningful orders, cycles, changed state, or scope expansion remain terminal.
- [ ] #4 A mixed review-finding batch may automatically repair an independently owned eligible subset only when scope, changed paths, criteria, and focused verification are disjoint from every owner-required or ineligible finding; unresolved findings remain paused and prevent finalization, while uncertain coupling retains whole-batch blocking.
- [ ] #5 A transient invocation or malformed-output failure from a pure read-only deterministic helper permits at most one retry with byte-identical input and no intervening state change; repeated, changed, or semantically invalid results fail visibly.
- [ ] #6 Stale approval evidence pauses for a renewed exact approval when state remains safe and the proposal can be regenerated; it does not immediately propagate downstream skips. Declined approval, changed scope, unsafe evidence, or missing owner authority remains blocking.
- [ ] #7 Hard stops remain unchanged for concrete worktree overlap, destructive or unsafe operations, failed required verification, unsatisfied dependencies, unresolved owner decisions, ambiguous scope, required incompatible UI tooling, partial or mismatched Backlog writes, exhausted bounded budgets, and unavailable required ownership.
- [ ] #8 Transition-matrix tests cover each disposition, attempt budget, unchanged-input loop defense, downstream skip behavior, deterministic ordering recovery, ambiguous ordering, independent and coupled mixed findings, evaluator retry, approval renewal, and retained hard stops.
- [ ] #9 Source templates, the loop-mode skill and generated artifacts, README, compact managed guidance, and durable workflow and risk documentation are synchronized; `pnpm check`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `git diff --check` pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Final summary lists audited transitions by disposition, automatic recovery attempts taken, retained hard blockers, verification evidence, and a one-line documentation-drift assessment; recommend `/map-repo` after the completed milestone.
<!-- DOD:END -->
