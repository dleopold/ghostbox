---
id: TASK-88.11
title: Integrate documentation and finalization with the non-cutover CLI
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 16:03'
updated_date: '2026-07-27 13:18'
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
- [ ] #1 Documentation classification uses fresh task, diff, and durable-context evidence and routes only established non-derivable drift through one bounded fresh Scribe handoff with exact run, task, path, and payload identities.
- [ ] #2 Finalization uses a fresh direct-child worker plus authoritative Backlog and Git rereads, verifies supported acceptance criteria and test evidence, writes through existing scoped Backlog workflows, records terminal and cleanup acknowledgements, and never archives tasks.
- [ ] #3 Meaning-changing documentation or finalization results invalidate stale review evidence or block according to the protocol rather than being accepted from prose or cached task state.
- [ ] #4 Thin CLI commands provide stable list, show, validate, preview-cleanup, cleanup, and read-only shadow operations with clear exit codes and machine-readable output; normal production loop dispatch and transition authority remain unchanged.
- [ ] #5 Source templates, generated OpenCode artifacts, README, compact guidance, doc-3, and doc-4 consistently distinguish prototype evidence, implemented shadow capability, retained prompt-controller authority, owner-gated cutover, and recovery limits.
- [ ] #6 Focused and integration tests cover no-drift and Scribe routes, finalization success and refusal, stale task state, changed Git evidence, terminal cleanup, CLI inspection and deletion, managed-template synchronization, and documentation drift; required checks including build and git diff --check pass.
- [ ] #7 Finalization records a one-line documentation-drift assessment and explicitly defers milestone-level map-repo until the TASK-88 implementation sequence is complete.
<!-- AC:END -->
