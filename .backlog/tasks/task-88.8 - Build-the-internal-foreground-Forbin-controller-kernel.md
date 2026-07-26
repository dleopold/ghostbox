---
id: TASK-88.8
title: Build the internal foreground Forbin controller kernel
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 16:02'
updated_date: '2026-07-26 23:26'
labels:
  - forbin
  - loop
  - controller
  - runtime
dependencies:
  - TASK-88.5
  - TASK-88.6
  - TASK-88.7
references:
  - src/commands/forbin-run-protocol.ts
  - src/commands/forbin-run-store.ts
  - src/commands/opencode-worker-host.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88
priority: high
type: enhancement
ordinal: 119000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Integrate the production protocol, ledger, repository ownership, direct-child worker executor, and fresh authoritative observations into an internal foreground controller kernel. The kernel owns only active-run sequencing, typed effects, authorization consumption, worker lifecycle, retries, pauses, cleanup, and outcomes; it never directly edits code, Backlog, or Git and never accepts worker output as transition authority. Implement fresh-run and explicitly named-resume execution with one active controller, one outstanding effect, and one serial write-capable worker or effect. Later split, review, remediation, documentation, and finalization phase ports may block until their dedicated tasks integrate them; they must not silently skip or use prompt fallback. This task does not expose the production default CLI, run a daemon, add parallel writers, automatically resume or take over, infer uncertain results, or authorize cutover.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A fresh kernel invocation acquires repository process ownership, creates a new run and journal from normalized owner authorization, compiles current authoritative state, and advances only reducer-derived typed effects.
- [x] #2 A named resume selects one exact run, preserves its roots, modes, contract version, authorization and effect history, refreshes only untouched pending structure, and performs no automatic work on process or application restart.
- [x] #3 Every write-capable effect is preceded by durable intent and fresh relevant Backlog, Git, host, and prior-history checks; incomplete, stale, conflicting, mismatched, corrupt, or ambiguous evidence produces a visible fail-closed pause or terminal disposition without redispatch.
- [x] #4 The kernel enforces one active worker and serial write effects, exact retry and no-progress budgets, downstream skip and parent-barrier outcomes, owner pause and recovery gates, and cleanup acknowledgement tracking across interruption and restart.
- [x] #5 Unavailable later lifecycle phase adapters stop explicitly at their typed boundary, and the kernel has no prompt-controller fallback, direct Backlog or Git mutation, controller-managed server, background mode, or second source of truth.
- [x] #6 Integration and subprocess tests cover fresh runs, named resume, repository ownership conflict, interruption at every intent and acknowledgement boundary, worker failure and cancellation, stale observations, retries, no-progress, owner pauses, skips, and unrelated dirty changes; required project checks pass.
- [x] #7 Finalization records a one-line documentation-drift assessment and defers map-repo until TASK-88 completion.
- [x] #8 After each accepted transition that may change eligibility, the kernel obtains the freshly recomputed ready set before selecting another task; a newly unlocked task may be selected before remaining members of an earlier parallel-safe group when no explicit dependency, root-order, fan-in, owner, effect, overlap, or safety barrier prevents it.
- [x] #9 When multiple tasks are ready, selection is deterministic and auditable under the approved root-order and tie-break policy, executes exactly one write-capable task at a time, and never treats wave membership itself as a reason to wait for all peers.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add a production-v2 foreground controller kernel that acquires one repository ownership handle, creates fresh journals from normalized authorization or loads one exact named run, appends only identity-bound reducer-derived intents/events, and releases authority on every exit. 2. Integrate fresh Backlog graph/worktree observation, deterministic ready-task selection, prior-journal mutation-footprint overlap checks, and per-write fresh preflight evidence without persisting a graph or mutating Backlog/Git. Preserve touched and uncertain execution records on named resume while refreshing only pending structure. 3. Integrate the direct-child OpenCode host for compatibility, session creation, canonical handoff dispatch, reconciliation, abort, and decoded worker results; add a read-only compatibility revalidation seam needed by a new process resuming an existing worker without trusting stale in-memory host state. 4. Execute controller-owned recovery dispositions, owner-visible pauses, reducer-derived termination, serial outstanding effects, and cleanup acknowledgements. Return an explicit typed unavailable-phase observation for split, materialization, review, remediation, documentation, finalization, or cleanup adapters not yet integrated; never fall back to prompt orchestration. 5. Add focused integration and subprocess coverage for fresh and named-resume runs, repository ownership conflict/crash release, interruption around intent and acknowledgement boundaries, stale/dirty/ambiguous observations, worker failure/cancellation/indeterminate outcomes, deterministic refreshed selection, retries/no-progress, pauses, skips, unrelated changes, and unavailable later-phase stops. 6. Run focused production protocol/store/host/graph/controller suites, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check; then classify documentation drift and finalize while deferring map-repo until TASK-88 completion.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. The task is safety-critical and spans protocol/store/host/graph seams, so exploration used gb-scout, but implementation remains bounded to one new internal kernel, one narrow host revalidation seam, and focused tests; dedicated later lifecycle phase adapters, public default CLI cutover, server management, prompt fallback, Backlog/Git mutation, and parallel writers remain explicitly excluded. Dependencies TASK-88.5, TASK-88.6, and TASK-88.7 are Done, the worktree is clean, and decision-1/doc-3/doc-4 confirm the foreground single-owner/serial-effect authority boundary. Coverage classification: add/update because the new orchestration and restart/interruption safety boundaries require direct integration and subprocess regression defense.

Implemented the internal production-v2 foreground kernel in src/commands/forbin-production-controller.ts. It acquires OS-backed repository ownership before journal creation/resume, appends only exact reducer-derived intents and identity-bound observations/results/dispositions/terminations, compiles fresh ephemeral Backlog graphs, observes Git and prior journals before writes, selects the complete deterministic ready set serially, supports explicit owner decisions, and releases ownership on every exit. Named resume preserves roots/modes/history, refreshes pending structure, reconciles unresolved worker effects without redispatch, and now safely recovers the narrow durable worker-result and cleanup-acknowledgement journal gaps. Integrated the existing direct-child host with read-only fresh compatibility revalidation for cross-process resume. Missing split/materialization/review/remediation/documentation/finalization/cleanup adapters return typed blocked observations and terminal recovery rather than prompt fallback. Coverage classification remains add/update: added 12 kernel integration tests and one host revalidation regression; existing protocol/store/graph/subprocess suites provide reducer budgets, crash release, corrupt journal, and host lifecycle coverage. Focused production controller/protocol/store/host/graph suites pass 86/86 before the final additions; final full verification passes pnpm check, pnpm typecheck, pnpm test 631/631, pnpm build, and git diff --check.

Independent gb-reviewer verdict: must-fix. Four material gaps block finalization: named resume does not yet cover every durable controller boundary; cancellation can release repository ownership before external execution stops; prior-run task evidence absent from the current graph is incorrectly marked complete and may miss shared-path overlap; and cleanup acknowledgement does not require/bind explicit post-cleanup reread evidence. Remediation remains within the owned kernel/protocol/tests; finalization is paused pending focused fixes, regression coverage, full verification, and re-review.

Remediated the four independent-review blockers with Oracle-guided fail-closed boundaries. Named resume now classifies and preserves clean observed continuations, recovery-disposition and pending-termination gaps, acknowledged session creation, worker-result reconciliation, and cleanup acknowledgement custody without replaying completed writes; pending active intents remain invalid. Cancellation no longer releases ownership via AbortSignal: the kernel waits for in-flight evidence, pauses clean pre-dispatch state, or records one abort decision and authoritative reconciliation before terminal release. Prior mutation footprints now narrow-read exact missing task evidence and remain unknown on unavailable/malformed evidence, preventing shared-path fail-open behavior. Cleanup removal requires an explicit digest-bound post-removal reread; missing reread becomes indeterminate/unknown and acknowledgement must exactly match the durable cleanup observation. Write-capable adapter exceptions likewise become indeterminate rather than no-write blocked. Added focused regressions for clean-read/session/recovery/termination resumes, cancellation ownership and active-worker abort, cross-task shared paths, unknown write exceptions, missing cleanup reread, and mismatched cleanup acknowledgement. Focused production suites pass 95/95 with check and typecheck.

Final remediation closed all subsequent review findings: cancellation abort blocked/lost-ack paths reconcile authoritatively and cannot terminalize with live worker custody; exact-but-empty prior mutation paths remain ambiguous; receipt evaluation/cleanup failures preserve custody in a named-only recovery pause; suspended recovery survives cleanup retry and resumes its original terminal disposition; correction-plus-resume is rejected before and after cleanup recovery disposition. Final independent re-review passed with no must-fix findings. Final verification: pnpm check and pnpm typecheck pass; focused production controller/protocol/store/host/graph/control suites pass; the first full pnpm test run had one unrelated agent-browser SIGTERM cleanup fixture ENOENT while 640 tests passed, the exact fixture passed in isolation, and an unchanged fresh full rerun passed 641/641; pnpm build and git diff --check pass. Documentation drift: no-durable-drift because decision-1, doc-3, and doc-4 already define the foreground single-owner, serial-effect, fresh/named-resume, continuous-history, cleanup-custody, and non-cutover boundaries; defer map-repo until TASK-88 completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Built the internal production-v2 foreground Forbin controller kernel without CLI cutover. The kernel now owns one live repository process and one reducer-derived serial effect, creates fresh journals, performs exact named resume from durable boundary classifiers, refreshes ephemeral Backlog/Git/history evidence, revalidates OpenCode compatibility, dispatches one direct-child worker, reconciles cancellation and uncertain effects without redispatch, preserves retry/no-progress/owner gates, and tracks cleanup reread/acknowledgement custody across restart. Missing later lifecycle adapters stop at explicit typed boundaries with no prompt fallback. Added 21 kernel integration tests plus protocol and host regressions for ownership conflict, clean/write/worker-result/recovery/termination interruption boundaries, active-worker cancellation, stale and ambiguous history, unrelated dirty work, deterministic refreshed selection, unknown write outcomes, cleanup retry custody, and named-only recovery. Independent review passed after bounded remediation. Verified pnpm check, pnpm typecheck, focused production suites, full pnpm test 641/641 on the final unchanged rerun, pnpm build, and git diff --check. Documentation drift: no-durable-drift; decision-1/doc-3/doc-4 remain accurate and map-repo is deferred until TASK-88 completion.
<!-- SECTION:FINAL_SUMMARY:END -->
