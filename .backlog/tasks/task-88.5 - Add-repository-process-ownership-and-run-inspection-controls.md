---
id: TASK-88.5
title: Add repository process ownership and run inspection controls
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 16:02'
updated_date: '2026-07-26 19:58'
labels:
  - forbin
  - loop
  - controller
  - recovery
dependencies:
  - TASK-88.4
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
ordinal: 116000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Add the repository-scoped operational safety boundary around the production ledger. Exactly one live foreground controller process may own a repository, ownership must release automatically when that process exits or crashes, and no session, worker, journal, PID file, or stale filesystem marker may retain authority. Provide read-only inventory and validation plus explicit previewed deletion for eligible terminal journals. Chat remains the authority for recovery decisions, and Backlog and Git remain externally authoritative. This task does not dispatch workers, advance queues, steal ownership, automatically resume or prune, add heartbeats, leases, fencing, failover, a daemon, or production cutover. The portable OS-backed mechanism and linked-worktree repository identity are bounded research; inability to meet crash-release semantics without an inactive branch is an owner stop.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Ownership is exclusive for the resolved repository identity rather than a run ID, admits only one live foreground controller, and is released by the operating system on normal exit, error, signal termination, or process crash without stale-marker cleanup.
- [ ] #2 Loss or cancellation of the launching invocation ends controller transition authority, while released ownership does not erase unresolved prior effects or make them safe to repeat.
- [ ] #3 Read-only list, show, and validate operations expose run identity, roots, modes, phase, disposition, outstanding effects, overlap blockers, worker and parent session identities, journal integrity, and recovery evidence without acquiring write authority or mutating journals.
- [ ] #4 Explicit deletion first previews the exact journals and refuses active, blocked, uncertain, unresolved, referenced, corrupt, or non-terminal runs; only terminal reconciled unreferenced journals and proven non-authoritative temporary writes are eligible.
- [ ] #5 No lease file, heartbeat, fencing token, daemon, background cleanup, automatic takeover, automatic resume, age or size pruning, or worker-session deletion is introduced.
- [ ] #6 Subprocess and concurrency tests prove repository-wide exclusion, crash release, signal handling, read-only inspection during ownership, linked-worktree behavior, and deletion eligibility; required project checks pass.
- [ ] #7 Finalization records a one-line documentation-drift assessment and defers map-repo until TASK-88 completion.
<!-- AC:END -->
