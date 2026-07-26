---
id: decision-1
title: Adopt the minimal production Forbin control-plane contract
date: '2026-07-26 15:46'
status: accepted
---
## Context

TASK-88.2 owner interview approved the production boundary needed before TASK-88 implementation decomposition. TASK-88.1 remains prototype evidence only and does not authorize its host, journal, store, lease, or topology choices for production.

Evidence: TASK-88.2 final owner-approved contract (2026-07-26); TASK-88.1 (Done); doc-3/doc-4 baseline reread (2026-07-26).

## Decision

Adopt a minimal, non-cutover production control-plane contract. Chat retains owner intent, approval, clarification, pauses, and recovery decisions; Backlog retains task authority; Git/worktree retains repository authority. The controller may own only active-run execution sequencing, effects, authorization consumption, worker lifecycle, retries, pauses, cleanup, and outcomes.

A default invocation creates a fresh run/journal and compiles current Backlog state. A named resume continues one recorded run without replaying or reinterpreting completed, partial, or uncertain effects; it refreshes only untouched pending structure. Prior journals remain continuous safety history and block only mechanically relevant or ambiguous overlap.

The controller is an explicitly invoked foreground gb process using a compatibility-gated, externally owned OpenCode server. One live process owns one repository; ownership releases on process exit/crash and stale sessions, journals, or markers never retain it. There is one serial write-capable worker/effect. New role workers are direct children of the active Forbin session for navigation only, inherit no conversation context or transition authority, and cross-session resume binds only newly launched workers to the new parent.

Runtime history lives only in the untracked repository-root .gb/forbin/ subtree: one versioned append-only durable file journal per run, intent committed before external I/O, corruption detection, and append-only recovery dispositions. Do not create a second index, database, service, or persisted graph. Active, blocked, uncertain, or unresolved journals are never automatically deleted; terminal reconciled unreferenced journals require an explicit previewed operator deletion. Read-only inspection exposes run state, effects/blockers, worker/parent identities, and recovery evidence.

Production cutover is not authorized by this decision. Prompt Forbin remains authoritative until required shadow/crash/restart and compatibility evidence passes, no legacy loop is active, and the owner explicitly approves cutover. Rollback is owner-only, affects future runs, and unresolved runtime journals never revert to prompt-derived state.

## Consequences

Later TASK-88 decomposition must preserve fresh-graph versus named-resume behavior, continuous relevant safety history, live-process crash release, serial effects, direct-child per-invocation workers, .gb/forbin/ durable journals, retention/inspection, and the stated authority boundaries. It must stop for ambiguous relevant overlap, uncertain effects, corrupt relevant history, or an inactive-branch requirement requiring owner approval.

No implementation, controller activation, source/generated synchronization, or authority cutover occurs from this decision.

## Alternatives

Rejected or non-activated: controller-managed or per-run servers; daemon/background scheduler; multiple controllers, parallel writers, failover, distributed leases, heartbeats, or fencing; graph database, SQLite, broker, global registry, or second journal index; automatic takeover, resume, pruning, or session deletion; prompt fallback or journal import/merge; remote backup/cross-machine resume; dashboards/telemetry; and duplicated Chat, Backlog, or Git state. Reconsider only under the owner-approved activation triggers recorded in TASK-88.2.
