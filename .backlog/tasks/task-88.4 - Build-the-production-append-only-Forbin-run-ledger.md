---
id: TASK-88.4
title: Build the production append-only Forbin run ledger
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 16:01'
updated_date: '2026-07-26 19:41'
labels:
  - forbin
  - loop
  - controller
  - durability
dependencies:
  - TASK-88.3
references:
  - src/commands/forbin-run-store.ts
  - test/forbin-run-store.test.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88
priority: high
type: enhancement
ordinal: 115000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implement the production durable custody layer for the TASK-88.3 protocol under the repository-root untracked .gb/forbin subtree. Replace the TASK-88.1 temporary whole-document and stale-lease prototype assumptions with one versioned append-only journal per run, intent-before-external-I/O durability, corruption detection, and append-only recovery dispositions. The store owns only .gb/forbin and must not claim unrelated .gb content or make runtime history authoritative for Backlog or Git. This task does not implement process ownership, worker dispatch, queue policy, automatic recovery, pruning, backup, a database, a second index, or production cutover. Exact encoding, atomic append strategy, repository identity, linked-worktree behavior, and safe ignore handling are bounded implementation research; any result requiring an inactive architecture branch returns to the owner.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Run journals are stored only beneath a safely validated private .gb/forbin root, remain absent from normal Git status without broad ignore rules, and fail closed on tracked-path, symlink, ownership, or path-collision conflicts.
- [ ] #2 Each durable mutation strictly appends versioned canonical evidence to one run journal, commits effect intent before external I/O, detects torn, truncated, reordered, forked, corrupt, or unsupported-version history, and never rewrites accepted history as a clean state.
- [ ] #3 Durability behavior is defined and tested for process crash before and after the write boundary, application restart, machine reboot assumptions, routine temporary cleanup, and move or rename of the same working tree; a new clone cannot silently resume old runs.
- [ ] #4 Manual recovery starts read-only and can add only an evidence-bound append-only disposition; missing or corrupt history blocks mechanically relevant or ambiguous work without globally blocking proven unrelated work.
- [ ] #5 The implementation uses simple files with no database, broker, service, persisted graph, global registry, second authoritative index, automatic import or merge, backup, or cross-machine resume.
- [ ] #6 Crash-injection and filesystem tests cover intent durability, torn tails, exact append prefixes, concurrent append rejection at the store boundary, unsafe roots, ignore behavior, relocation, and unsupported journal versions; required project checks pass.
- [ ] #7 Finalization records a one-line documentation-drift assessment and does not run map-repo before the TASK-88 milestone is complete.
<!-- AC:END -->
