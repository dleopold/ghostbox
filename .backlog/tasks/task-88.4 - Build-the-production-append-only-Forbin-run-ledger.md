---
id: TASK-88.4
title: Build the production append-only Forbin run ledger
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 16:01'
updated_date: '2026-07-26 19:53'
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
- [x] #1 Run journals are stored only beneath a safely validated private .gb/forbin root, remain absent from normal Git status without broad ignore rules, and fail closed on tracked-path, symlink, ownership, or path-collision conflicts.
- [x] #2 Each durable mutation strictly appends versioned canonical evidence to one run journal, commits effect intent before external I/O, detects torn, truncated, reordered, forked, corrupt, or unsupported-version history, and never rewrites accepted history as a clean state.
- [x] #3 Durability behavior is defined and tested for process crash before and after the write boundary, application restart, machine reboot assumptions, routine temporary cleanup, and move or rename of the same working tree; a new clone cannot silently resume old runs.
- [x] #4 Manual recovery starts read-only and can add only an evidence-bound append-only disposition; missing or corrupt history blocks mechanically relevant or ambiguous work without globally blocking proven unrelated work.
- [x] #5 The implementation uses simple files with no database, broker, service, persisted graph, global registry, second authoritative index, automatic import or merge, backup, or cross-machine resume.
- [x] #6 Crash-injection and filesystem tests cover intent durability, torn tails, exact append prefixes, concurrent append rejection at the store boundary, unsafe roots, ignore behavior, relocation, and unsupported journal versions; required project checks pass.
- [x] #7 Finalization records a one-line documentation-drift assessment and does not run map-repo before the TASK-88 milestone is complete.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Preserve the TASK-88.1 v1 prototype APIs and tests in src/commands/forbin-run-store.ts, then add isolated production-v2 ledger APIs in the same referenced module so no prototype journal is reinterpreted and no controller/CLI cutover occurs. 2. Validate the exact real Git worktree root and narrow ignored .gb/forbin subtree; reject tracked descendants, symlink/collision/ownership/privacy conflicts, and derive a relocation-stable/new-clone-distinct repository identity from filesystem identities of the worktree and Git common directory. 3. Encode each v2 event as one canonical newline-delimited, versioned, digest-chained record; append through a synchronized store boundary with expected-prefix/file-identity checks, one write plus fsync, creation-directory fsync, and explicit pre/post-write crash hooks. 4. Provide read-only inspection/replay receipts and evidence-bound recovery-disposition append through the same immutable-prefix gate; fail closed on missing, malformed, torn, truncated, reordered, forked, unsupported, repository-mismatched, or replay-invalid history. 5. Add the narrow .gb/forbin/ ignore rule and focused filesystem/crash tests for intent durability, exact prefixes, corruption, concurrent append rejection, unsafe roots/tracked paths/ignore behavior, relocation and clone identity, temporary cleanup, reboot assumptions, and unsupported versions while retaining all v1 regression coverage. 6. Run focused suites, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check; classify documentation drift and finalize without map-repo.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. TASK-88.3 and decision-1 fix the authority and single-file append-only boundary; implementation is high-risk but bounded to the existing store module, its focused tests, and one narrow ignore rule, with v1 prototype behavior retained and no process ownership, dispatch, queue, inspection CLI, retention, database, index, backup, cross-machine resume, or cutover. Encoding/repository research selects canonical NDJSON records chained by record and protocol-event digests, and filesystem dev/inode identities for the real worktree plus Git common directory: this survives rename/move of the same tree and rejects copied/new-clone journals under the documented same-filesystem reboot assumption. Linked worktrees remain distinct by worktree identity without a registry. Coverage classification: add/update because durability and corruption behavior requires direct crash/filesystem regression tests.

Implemented the production-v2 ledger additively in src/commands/forbin-run-store.ts while retaining all TASK-88.1 APIs. The store prepares only an exact ignored, untracked, private .gb/forbin root beneath the physical Git worktree; /proc/fd anchoring plus O_NOFOLLOW and identity rereads reject symlink/path/root races. Repository identity hashes worktree and Git-common-directory filesystem identities, preserving same-tree relocation while rejecting copied/new-clone history. Each event is one canonical NDJSON record with ledger version, exact sequence, protocol-event digest, previous-record digest, repository identity, and record digest; append requires a fresh read-only receipt, validates deterministic v2 replay and the immutable byte prefix, writes once with append/exclusive creation, fsyncs file and directory, and reports pre/post-boundary uncertainty without rewriting. Added a recovery-only receipt-bound API, explicit reboot/relocation assumptions, the narrow .gb/forbin/ ignore rule, and nine focused filesystem/crash tests. Coverage classification: add/update. Focused production ledger, v1 store, v2 protocol, and host-boundary suites pass 44/44; pnpm check and pnpm typecheck pass.

Final validation: production ledger focused suite passes 10/10, including same-process concurrent append rejection at the store boundary and per-run corruption containment; combined ledger/v1-store/v2-protocol/host suites pass 44/44; full pnpm test passes 578/578; pnpm check, pnpm typecheck, pnpm build, and git diff --check pass. The final extra unrelated-run containment test also passes focused after the full run. No direct UI check was requested or run. No optional gb-reviewer was invoked. Documentation drift: no-durable-drift — decision-1, doc-3, and doc-4 already state the approved per-run .gb/forbin append-only safety ledger, authority exclusions, recovery boundary, and milestone-level map-repo deferral; exact encoding, filesystem identity, and crash mechanics are code/test-owned detail. map-repo was not run.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added the production-v2 append-only Forbin ledger under the narrowly ignored repository-root .gb/forbin subtree while preserving all TASK-88.1 prototype APIs and avoiding controller cutover. The store validates the physical Git root, tracked/ignored/private path safety, symlink-resistant anchored custody, relocation-stable filesystem repository identity, exact read receipts, deterministic protocol replay, canonical digest-chained NDJSON append records, fsync durability, crash uncertainty, recovery-only append authority, per-run corruption containment, and new-clone rejection. Added 10 focused crash/filesystem regressions and the narrow .gitignore rule. Verified focused production ledger 10/10, combined dependent suites 44/44, full tests 578/578, pnpm check, pnpm typecheck, pnpm build, and git diff --check. Documentation drift: no-durable-drift; existing decision-1/doc-3/doc-4 remain accurate, and map-repo stays deferred until TASK-88 completes.
<!-- SECTION:FINAL_SUMMARY:END -->
