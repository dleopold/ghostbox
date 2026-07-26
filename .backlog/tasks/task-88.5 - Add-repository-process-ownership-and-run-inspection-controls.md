---
id: TASK-88.5
title: Add repository process ownership and run inspection controls
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 16:02'
updated_date: '2026-07-26 20:17'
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
- [x] #1 Ownership is exclusive for the resolved repository identity rather than a run ID, admits only one live foreground controller, and is released by the operating system on normal exit, error, signal termination, or process crash without stale-marker cleanup.
- [x] #2 Loss or cancellation of the launching invocation ends controller transition authority, while released ownership does not erase unresolved prior effects or make them safe to repeat.
- [x] #3 Read-only list, show, and validate operations expose run identity, roots, modes, phase, disposition, outstanding effects, overlap blockers, worker and parent session identities, journal integrity, and recovery evidence without acquiring write authority or mutating journals.
- [x] #4 Explicit deletion first previews the exact journals and refuses active, blocked, uncertain, unresolved, referenced, corrupt, or non-terminal runs; only terminal reconciled unreferenced journals and proven non-authoritative temporary writes are eligible.
- [x] #5 No lease file, heartbeat, fencing token, daemon, background cleanup, automatic takeover, automatic resume, age or size pruning, or worker-session deletion is introduced.
- [x] #6 Subprocess and concurrency tests prove repository-wide exclusion, crash release, signal handling, read-only inspection during ownership, linked-worktree behavior, and deletion eligibility; required project checks pass.
- [x] #7 Finalization records a one-line documentation-drift assessment and defers map-repo until TASK-88 completion.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Extend the production store with Linux and Node >=20.8 repository ownership backed only by a deterministic abstract Unix-domain socket derived from the existing linked-worktree repository identity. Expose an AbortSignal-bound foreground handle and fail closed on unsupported platforms, runtime, or EADDRINUSE, with no filesystem marker, lease, retry, or takeover. 2. Add read-only repository inventory, show, and validation summaries over every production journal, including roots and modes, stage, gate, cursor and terminal disposition, outstanding and overlap evidence, worker and parent identities, integrity, receipts, and recovery records without acquiring ownership or mutating runtime state. 3. Add preview-bound explicit deletion. Inventory exact candidates, refuse every active, blocked, uncertain, unresolved, corrupt, non-terminal, unexpected-entry, stale, malformed, or concurrently owned case, then acquire repository ownership and revalidate exact receipts and digests before atomic unlink and directory sync. The production append and deletion paths create no temporary writes, and unknown temporary entries remain ineligible rather than being inferred safe. Never prune automatically or delete worker sessions. 4. Wire internal gb loop run-inspection, validation, deletion-preview, and preview-consumption commands without activating or cutting over the production controller. 5. Add focused unit, subprocess, signal and crash, concurrency, linked-worktree, read-only-during-ownership, corruption, and deletion-eligibility tests while retaining v1, protocol, and ledger regressions. 6. Run focused suites, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check. Classify documentation drift and finalize without map-repo.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. The work is safety-critical but bounded to the existing production ledger and protocol surface, one internal CLI command group, and focused tests. No controller dispatch, queue transition, worker lifecycle, cutover, lease, heartbeat, daemon, takeover, resume, or pruning is included. Research rejected PID or stale-file ownership because it violates live-process crash-release semantics. Built-in node:net Linux abstract AF_UNIX ownership, documented since Node 20.8, is kernel-held, repository-identity scoped, leaves no filesystem residue, and releases when process file descriptors close. Unsupported runtime or platform is a fail-closed capability result rather than an inactive fallback branch. Coverage classification: add/update because the new process and destructive-operation boundaries require direct subprocess and filesystem regression defense.

Implemented the focused production control slice in src/commands/forbin-run-store.ts and src/program.ts. Production appends now require an unforgeable live repository ownership handle. Ownership is one Node net.Server bound to a deterministic Linux abstract AF_UNIX name derived from the existing linked-worktree identity, rejects concurrent processes with EADDRINUSE, binds optional AbortSignal cancellation, leaves no PID or filesystem marker, and is kernel-released on termination or crash. Added read-only list and show summaries plus validation CLI output for journal integrity, roots and modes, phase and disposition, effects and overlap evidence, worker and parent identities, receipts, and recovery records. Added exact digest-bound deletion preview and consumption that refuses non-terminal, unreconciled, corrupt, missing, outstanding, overlap-blocked, unexpected-entry, stale, malformed, or actively owned cases, reacquires repository ownership, rereads exact receipts, and removes no worker sessions. Added internal gb loop runs list, show, validate, preview-delete, and delete commands without controller cutover. Coverage classification remains add/update. Focused v1 store, v2 protocol, production ledger, and new subprocess/control suites currently pass 51/51 after typecheck and Biome check.

Final verification pass: focused v1 store, production protocol, production ledger, and repository control suites pass 51/51. pnpm check, pnpm typecheck, pnpm build, and git diff --check pass. The first full pnpm test run had one unrelated agent-browser SIGTERM cleanup fixture miss while 585 other tests passed. That exact failed fixture passed immediately in isolation, and a fresh full pnpm test then passed 586/586 including all seven new ownership, crash, linked-worktree, inspection, deletion, and CLI tests. No direct UI check was requested or run. No optional gb-reviewer was invoked. Documentation drift: no-durable-drift because decision-1, doc-3, and doc-4 already state live-process crash release, linked-worktree runtime identity, read-only inspection, explicit previewed terminal deletion, authority exclusions, and the TASK-88 milestone-level map-repo deferral. Exact abstract-socket, digest-preview, and CLI mechanics are code and test owned detail.

Plan correction after implementation research: direct atomic unlink under the live ownership handle is safer than rename-to-tombstone because it creates no temporary artifact that could survive a crash. The exact preview and fresh receipt are revalidated before each unlink and the ledger directory is synced afterward. Since the production ledger never creates temporary writes, unknown entries are not treated as proven non-authoritative and block deletion. This preserves the acceptance boundary without adding cleanup or stale-marker semantics.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added the production repository safety boundary around .gb/forbin. A deterministic Linux abstract AF_UNIX listener now supplies true live-process, linked-worktree identity ownership with kernel crash and signal release, cancellation-aware authority, no stale file, and required ownership for every production append. Added read-only list, show, and validation summaries plus internal gb loop runs commands. Added digest-bound explicit deletion preview and consumption that reacquires ownership and revalidates terminal reconciled journal receipts before unlink, while refusing unsafe or uncertain candidates and never pruning or deleting worker sessions. Added seven focused process, concurrency, linked-worktree, inspection, corruption, deletion, and CLI tests and updated ledger tests for the ownership boundary. Verified focused suites 51/51, full pnpm test 586/586 on the final rerun, pnpm check, pnpm typecheck, pnpm build, and git diff --check. Documentation drift: no-durable-drift. Existing decision-1, doc-3, and doc-4 remain accurate, and map-repo stays deferred until TASK-88 completion.
<!-- SECTION:FINAL_SUMMARY:END -->
