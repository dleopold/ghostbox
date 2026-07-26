---
id: TASK-88.7
title: Compile fresh Forbin execution graphs and relevant-overlap evidence
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 16:02'
updated_date: '2026-07-26 22:04'
labels:
  - forbin
  - loop
  - controller
  - safety
dependencies:
  - TASK-88.3
references:
  - src/commands/forbin-split-lifecycle.ts
  - src/commands/forbin-materialization-bundle.ts
  - src/commands/forbin-remediation.ts
  - src/commands/forbin-resume.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88
priority: high
type: enhancement
ordinal: 118000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implement fresh Backlog and Git observation adapters, the run-local execution graph compiler, and a pure relevant-history overlap evaluator. Backlog remains authoritative for scope, relationships, criteria, progress, and status; Git/worktree remains authoritative for repository changes. The compiler derives only the current run view needed for explicit root order, dependencies, generated-child placement, parent fan-in, skips, and write boundaries, and the journal retains only boundary identities, digests, and executed or uncertain effect evidence. Reuse existing split, materialization, remediation, recovery, dirty-worktree, and dependency contracts rather than recreating their policy. This task does not persist a graph, mutate Backlog or Git, dispatch workers, add a global index, block unrelated changes, or authorize production cutover. The exact repository and task mutation footprints are bounded research; ambiguity must stop only mechanically relevant work.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Fresh observation adapters obtain exact current Backlog task, dependency, parent, generated-child, criterion, and status evidence plus Git/worktree identity and changed-path evidence without accepting controller assertions.
- [x] #2 The compiler preserves explicit root order, expands prerequisites, represents external dependencies, inserts generated children deterministically, enforces parent fan-in barriers, and derives downstream skips while keeping the graph ephemeral and reproducible from current authoritative state.
- [x] #3 Named resume refreshes only pending and unstarted graph structure while preserving recorded completed, partial, uncertain, and authorization-consuming effects; a fresh run does not import or merge a prior graph.
- [x] #4 The overlap evaluator compares prior executed or uncertain mutation footprints with fresh relevant task and path evidence before each write-capable boundary, blocks ambiguity or possible overlap, and permits proven unrelated history and dirty-worktree changes.
- [x] #5 Relevance and mutation footprints are explicit and auditable, exclude only the exact controller-owned operational subtree, and do not duplicate existing split-lifecycle, remediation, recovery, or materialization policy and digest logic.
- [x] #6 Focused tests cover ordered roots, dependencies, external prerequisites, parent fan-in, generated children, downstream skips, fresh versus resumed pending structure, unrelated dirty changes, concrete overlap, unknown writes, and ambiguous history; required project checks pass.
- [x] #7 Finalization records a one-line documentation-drift assessment and defers map-repo until TASK-88 completion.
- [x] #8 After every accepted event that can change eligibility, including task completion or failure, dependency or status change, generated-child materialization, skip propagation, owner decision, and resume or recovery, the compiler refreshes relevant authoritative observations and deterministically recomputes the complete ready set.
- [x] #9 Wave or parallel-safe grouping is scheduling metadata only and creates no implicit completion barrier; readiness is blocked only by explicit dependency and root-order rules, parent fan-in, unresolved or uncertain effects, owner gates, and relevant overlap or safety evidence.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add one bounded production execution-graph module that defines exact Backlog/Git observation evidence, invokes only authoritative read commands through an injectable command adapter, canonicalizes evidence, and excludes only .gb/forbin from repository path relevance. 2. Implement a pure ephemeral compiler over fresh task evidence: preserve explicit root order, expand dependency closure, represent external prerequisites, place provenance-bound generated children deterministically, enforce root-order/dependency/parent fan-in and explicit gates, derive skips, and recompute the full ready set on every call without treating wave metadata as a barrier. 3. Add explicit fresh-versus-named-resume compilation inputs that preserve completed/partial/uncertain/authorization-consuming effect records while replacing only untouched pending structure; never import a prior graph for fresh runs. 4. Implement a pure history-overlap evaluator over audited task/path mutation footprints and fresh task/worktree evidence, blocking unknown or ambiguous relevant effects and concrete overlap while allowing proven unrelated history and dirty paths. Reuse canonical production digests and existing split child provenance rather than policy/helper duplication. 5. Add focused tests for command-derived observations, ordering/dependencies/external prerequisites/generated children/fan-in/skips, repeated eligibility recomputation, resume preservation, wave metadata, unrelated dirty changes, concrete overlap, unknown writes, and ambiguous history. Run focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check; then classify documentation drift and finalize.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. Although the graph and overlap contracts are safety-sensitive, the task is bounded to one new pure/read-only module plus focused tests, depends only on completed TASK-88.3, and explicitly excludes persistence, mutation, dispatch, policy duplication, global indexing, and cutover. Fresh code/doc research confirmed production protocol v2 already exposes compile-current, refresh-pending, worktree, and history-overlap effect boundaries but intentionally stores only digests and effect evidence; decision-1 requires this slice to derive an ephemeral current graph. Coverage classification: add, because new graph readiness, observation parsing, resume-preservation, and overlap semantics need direct regression tests.

Implemented src/commands/forbin-execution-graph.ts and test/forbin-execution-graph.test.ts. The read-only Backlog adapter recursively invokes exact task-view JSON reads for roots, dependencies, parents, and children; fingerprints status, criteria, relationships, modified paths, and strict generated-child provenance. The Git adapter observes root, HEAD, branch, and porcelain changed paths including rename pairs. The pure compiler derives a fresh ephemeral dependency graph, inherited prerequisites, deterministic generated-child order, parent fan-in, external completed prerequisites, downstream skips, complete readiness, root-order gates, and metadata-only waves. Named resume preserves only completed/partial/uncertain/write- or authorization-bound task evidence while fresh mode accepts no prior records. The pure overlap evaluator derives task/path relevance from the fresh graph and Backlog observation, excludes only .gb/forbin, and blocks concrete task/path/dirty overlap plus unknown or ambiguous writes while allowing proven unrelated evidence. Coverage classification: add. Verified focused tests 10/10, pnpm check, pnpm typecheck, full tests 610/610, pnpm build, and git diff --check.

Final validation after eligibility-refresh coverage: focused graph tests 18/18, pnpm check, pnpm typecheck, pnpm build, and git diff --check passed. The first fresh full-suite run had one unrelated agent-browser SIGTERM cleanup timing failure; its exact focused rerun passed, and a fresh full-suite rerun passed 618/618. Documentation drift: no-durable-drift — this non-cutover module implements the already documented decision-1/doc-3/doc-4 authority boundary; defer milestone-level /map-repo until TASK-88 completes.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added a non-persisted production execution-graph module with fresh authoritative Backlog and Git observation adapters, canonical task/worktree evidence, deterministic dependency/root/generated-child/fan-in compilation, full eligibility refresh for every accepted scheduling change, pending-only named-resume refresh with effect preservation, and auditable relevant-history/worktree overlap evaluation that excludes only .gb/forbin. Added 18 focused regressions covering observations, ordered roots, prerequisites, generated children, fan-in, skips, refresh reasons, resume preservation, wave metadata, unrelated dirty state, concrete overlap, unknown writes, and ambiguous history. Verified focused 18/18, pnpm check, pnpm typecheck, full tests 618/618 after one unrelated timing-test focused rerun, pnpm build, and git diff --check. Documentation drift: no-durable-drift; defer /map-repo until TASK-88 completes.
<!-- SECTION:FINAL_SUMMARY:END -->
