---
id: TASK-88.11
title: Integrate documentation and finalization with the non-cutover CLI
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 16:03'
updated_date: '2026-07-27 18:24'
labels:
  - forbin
  - loop
  - controller
  - finalization
dependencies:
  - TASK-88.10
references:
  - src/features/forbin.ts
  - src/program.ts
  - README.md
  - test/init.test.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88
priority: high
type: enhancement
ordinal: 122000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Complete the internal controller lifecycle with bounded documentation routing, task finalization, terminal outcomes, and thin non-cutover CLI surfaces. Scribe receives only established non-derivable documentation drift, while a fresh finalization worker and authoritative Backlog reread determine whether criteria and final status are supported. The journal records routing, acknowledgements, cleanup, and outcomes but never becomes task-status authority. Expose read-only run list, show, and validate plus explicit previewed eligible-journal cleanup and a read-only shadow entry point; do not expose or switch the normal production loop dispatch path before owner cutover approval. Source templates, generated artifacts, README, and compact guidance may describe the implemented but non-authoritative shadow boundary accurately. No automatic documentation edits, archiving, pruning, default workflow change, prompt fallback, or production cutover is in scope.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Documentation classification uses fresh task, diff, and durable-context evidence and routes only established non-derivable drift through one bounded fresh Scribe handoff with exact run, task, path, and payload identities.
- [x] #2 Finalization uses a fresh direct-child worker plus authoritative Backlog and Git rereads, verifies supported acceptance criteria and test evidence, writes through existing scoped Backlog workflows, records terminal and cleanup acknowledgements, and never archives tasks.
- [x] #3 Meaning-changing documentation or finalization results invalidate stale review evidence or block according to the protocol rather than being accepted from prose or cached task state.
- [x] #4 Thin CLI commands provide stable list, show, validate, preview-cleanup, cleanup, and read-only shadow operations with clear exit codes and machine-readable output; normal production loop dispatch and transition authority remain unchanged.
- [x] #5 Source templates, generated OpenCode artifacts, README, compact guidance, doc-3, and doc-4 consistently distinguish prototype evidence, implemented shadow capability, retained prompt-controller authority, owner-gated cutover, and recovery limits.
- [x] #6 Focused and integration tests cover no-drift and Scribe routes, finalization success and refusal, stale task state, changed Git evidence, terminal cleanup, CLI inspection and deletion, managed-template synchronization, and documentation drift; required checks including build and git diff --check pass.
- [x] #7 Finalization records a one-line documentation-drift assessment and explicitly defers milestone-level map-repo until the TASK-88 implementation sequence is complete.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Confirm TASK-88.11.1, TASK-88.11.2, and TASK-88.11.3 are Done and reconcile their evidence against the parent acceptance criteria. 2. Re-run project check, typecheck, full tests, build, and git diff --check from the integrated repository state. 3. Record the aggregate documentation-drift assessment, check supported parent criteria, write the final summary, and move only TASK-88.11 to Done without archiving it.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: needs-split. The task spans three serial safety-critical contract migrations across the production-v2 protocol/replay schema, controller adapters, direct-child host results, authoritative Backlog/Git observations, private journal retention controls, CLI wiring, managed workflow templates/generated artifacts, durable docs, and crash/integration coverage. Current code already has journal list/show/validate and preview-delete/delete controls plus skeletal worker.document/worker.finalize transitions, but it does not yet establish the fresh generation-bound Scribe route, authoritative finalization write/reread lifecycle, meaning-change invalidation, read-only shadow entry, or the exact preview-cleanup/cleanup public contract required here. Implementing these together in one focused context risks mixing documentation authority, task-status authority, terminal cleanup, and non-cutover CLI exposure. No implementation files were edited; TASK-88.10 is Done, the worktree is clean, and decision-1/doc-3/doc-4 preserve prompt-controller authority until owner-gated cutover. Proposed serial split: (1) durable documentation classification/Scribe-routing saga with fresh task, Git diff, dependency, output-baseline, exact identity, typed result, reread, and review-invalidation custody; (2) fresh direct-child finalization saga with authoritative Backlog/Git rereads, criterion/test evidence, existing scoped Backlog writes, terminal outcomes, cleanup acknowledgements, and stale/changed-evidence refusal; (3) stable non-cutover run list/show/validate/preview-cleanup/cleanup plus read-only shadow CLI, synchronized source/generated templates, README/AGENTS/doc-3/doc-4, and focused/end-to-end integration coverage. Coverage classification: add/update, because each new protocol transition, host result, authoritative reread boundary, cleanup/retention action, CLI exit-code/output contract, shadow refusal, and managed-template synchronization path requires regression tests.

Owner approved the proposed serial split. Created TASK-88.11.1 for generation-bound documentation classification, bounded fresh Scribe routing, authoritative rereads, and review invalidation (depends on TASK-88.10); TASK-88.11.2 for fresh direct-child finalization, scoped Backlog writes, authoritative Backlog/Git rereads, terminal outcomes, and cleanup acknowledgement (depends on TASK-88.11.1); and TASK-88.11.3 for stable non-cutover inspection/cleanup/shadow CLI surfaces, source/generated/template/documentation synchronization, and end-to-end coverage (depends on TASK-88.11.2). The parent remains the integration objective and stays In Progress until all three serial children are Done and its acceptance criteria are reconciled.

Parent finalization reconciliation: all three serial children are Done. TASK-88.11.1 supplies generation-bound fresh-evidence documentation classification, exact bounded Scribe routing, authoritative rereads, and meaning-change review invalidation; TASK-88.11.2 supplies one fresh direct-child finalizer, scoped Backlog writes, pre/post authoritative Backlog/Git rereads, terminal and cleanup acknowledgement, and fail-closed resume behavior; TASK-88.11.3 supplies stable one-JSON list/show/validate/preview-cleanup/cleanup/shadow CLI surfaces, typed relationship retention, preserved prompt-controller authority, synchronized source/generated/public/durable guidance, and final independent review. Fresh integrated verification on 2026-07-27 passed pnpm check, pnpm typecheck, pnpm test (712/712 across 26 files), pnpm build, and git diff --check. Documentation drift: source-generated-sync and durable-doc-drift were completed in TASK-88.11.3 for templates, generated artifacts, README, AGENTS, doc-3, and doc-4; no durable decision drift remains. Milestone map-repo remains explicitly deferred until the full TASK-88 implementation sequence is complete. Residual boundary: shadow reports comparison:not-performed; TASK-88.12 owns parity evidence and any cutover remains separately owner-gated.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Completed the non-cutover production-v2 documentation, finalization, and CLI integration through three serial children. The controller now classifies fresh generation-bound documentation evidence and routes only established bounded drift to Scribe; finalizes through one exact fresh worker with authoritative Backlog/Git rereads and fail-closed cleanup custody; and exposes stable versioned run inspection, preview-bound cleanup, and replay-only shadow commands while retaining prompt-controller authority and owner-gated cutover. Source/generated workflows, README, AGENTS, doc-3, and doc-4 are synchronized. Verified from the integrated repository with pnpm check, pnpm typecheck, pnpm test (712/712), pnpm build, and git diff --check. TASK-88.12 retains shadow parity/cutover scope, and map-repo remains deferred until TASK-88 completes.
<!-- SECTION:FINAL_SUMMARY:END -->
