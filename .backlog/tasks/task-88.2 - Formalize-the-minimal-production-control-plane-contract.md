---
id: TASK-88.2
title: Formalize the minimal production control-plane contract
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 14:33'
updated_date: '2026-07-26 15:42'
labels:
  - forbin
  - loop
  - architecture
  - kiss
  - owner-decision
dependencies:
  - TASK-88.1
references:
  - TASK-88
  - TASK-88.1
  - src/commands/forbin-run-protocol.ts
  - src/commands/forbin-run-store.ts
  - src/commands/opencode-worker-host.ts
documentation:
  - doc-3
  - doc-4
parent_task_id: TASK-88
priority: high
type: spike
ordinal: 113000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Before any production controller implementation or further TASK-88 decomposition, work visibly and interactively with the owner to define the smallest control-plane contract that solves the demonstrated failures. Resolve one upstream decision at a time, requirements before mechanisms, and treat a negative decision such as not required as valid when paired with a concrete activation trigger. TASK-88.1 is evidence only and does not approve its prototype host, journal, storage root, lease model, event granularity, or component boundaries for production. Preserve text chat as the flexible clarification and approval interface, Backlog as task-plan and progress authority, and Git as repository-state authority unless the owner explicitly approves a narrower change. The outcome is one concise owner-approved contract and activation map sufficient for Icculus to create only the implementation tasks that are actually justified. Do not implement code, select technology prematurely, or create implementation children from this task.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The visible interview resolves and records explicit owner approval for source-of-truth boundaries during current, transition, and final operation across text chat, Backlog, Git, and any controller-owned state
- [ ] #2 After source-of-truth approval, the interview resolves write authority, the condition for any authority cutover, who may authorize rollback, and which state must never be reconstructed from chat; no cutover is implied by TASK-88.1
- [ ] #3 After authority approval, the contract classifies candidate state as owner-authored, externally authoritative, derived, or transient and identifies only the minimum safety-critical facts that require machine custody
- [ ] #4 After state boundaries are approved, the owner decides runtime and server ownership plus permitted controller and writer topology; a new daemon, server, multi-writer model, failover path, or background service is not assumed
- [ ] #5 Lease, locking, or fencing is selected only if the approved writer topology requires it; otherwise the contract records not required plus the exact future condition that would activate reconsideration
- [ ] #6 Durability and recovery requirements are approved before storage mechanics, explicitly distinguishing process crash, application restart, machine reboot, temporary-file cleanup, repository relocation, and manual recovery; only then is the smallest acceptable storage mechanism or no-persistence decision recorded
- [ ] #7 Retention, cleanup, deletion, observability, and operator-inspection requirements are either explicitly approved or marked not applicable with concrete activation triggers; the prototype temporary path establishes no production default
- [ ] #8 Every checkpoint is decided sequentially in the visible conversation, records alternatives and tradeoffs with the recommended minimal option first, and returns to the earliest affected checkpoint when a later answer contradicts an earlier decision; unresolved production-blocking choices keep the task unfinished
- [ ] #9 The approved contract follows KISS: every activated component, persisted field, contract, recovery path, and lifecycle mechanism maps to a named observed failure or parent acceptance criterion, considers an existing simpler authority or mechanism first, and rejects speculative generality and duplicated sources of truth
- [ ] #10 The final output lists activated and explicitly non-activated implementation branches, unresolved research needs, source-of-truth ownership, and simplicity constraints for later task creation; it creates no implementation tasks and performs no implementation
- [ ] #11 Finalization records the approved contract in the Backlog task, classifies documentation impact, routes only established non-derivable facts through a bounded Scribe handoff when required, and recommends returning to Icculus for evidence-based implementation decomposition
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Establish the prototype-only baseline from TASK-88.1, TASK-88, doc-3/doc-4, and current source contracts; classify this task before any implementation work. 2. Conduct a visible owner interview one checkpoint at a time: source-of-truth boundaries; write authority/cutover/rollback; state classification and minimum machine custody; runtime/server/writer topology; conditional locking or fencing; durability/recovery before storage; retention/cleanup/deletion/observability. At each checkpoint present the recommended minimal option first, alternatives and tradeoffs, and record explicit approval before advancing. 3. If a later answer contradicts an earlier approval, return to the earliest affected checkpoint and revise it visibly. 4. Synthesize one concise control-plane contract and activation map covering activated/non-activated branches, observed-failure or parent-criterion justification, unresolved research, authority ownership, and KISS constraints; request explicit final owner approval. 5. Record the approved contract in TASK-88.2 only, perform no code changes or child-task creation, classify documentation impact, use one bounded Scribe handoff only if exact non-derivable durable drift is established, then follow task-finalization guidance and recommend Icculus for evidence-based decomposition.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. This is a bounded architecture-contract interview with no implementation, technology selection, or child creation. TASK-88.1 is Done and supplies prototype evidence only. Current durable guidance confirms the visible prompt controller remains authoritative until separately approved cutover; Backlog owns task plans/progress, Git owns repository state, chat owns clarification/owner decisions, and the prototype journal/host/store defaults are not production authorization. Decisions list is empty, so each production checkpoint requires fresh explicit owner approval. Coverage classification: none, because this task changes no code; verification will be the sequential approval record, task reread, contract-to-criteria mapping, and bounded documentation classification.

Owner-approved Checkpoint 1 — source-of-truth boundaries (visible approval: yes). Current: chat owns owner decisions, approvals, clarification, and prompt-driven loop control; Backlog owns task scope, plans, dependencies, criteria, progress, and status; Git/worktree owns repository state; TASK-88.1 controller artifacts are non-authoritative prototype evidence. Transition: those three authorities remain unchanged and controller output is read-only shadow evidence until a separately approved cutover. Final: chat retains owner intent/approval/pause/clarification authority, Backlog retains task authority, Git retains repository authority, and controller-owned state becomes authoritative only for safety-critical active-run execution sequencing, effects, authorization consumption, worker lifecycle, retries, pauses, cleanup, and terminal outcomes. It must not duplicate task content or Git state. Clarification accepted: only this execution-bookkeeping authority is changing.

Owner-approved Checkpoint 2 — write authority, cutover, rollback, and no-chat reconstruction (visible approval: yes). Before cutover, the executable controller may evaluate shadow decisions but has no production dispatch or transition authority. After cutover, it may write only private execution state and invoke approved typed effects through scoped writers; it cannot directly edit code, Backlog, or Git. Cutover requires no active legacy loop, passed required shadow/crash/restart evidence, verified host compatibility, and explicit owner approval; TASK-88.1 implies no cutover. Only the owner may authorize rollback, and rollback affects future runs only. Active or unresolved runtime journals stay under controller/manual recovery and never become prompt-derived state. In-flight run identity, accepted event order, effect intent/outcome, authorization/write-boundary state, active phase, outstanding work, retry accounting, and terminal/cleanup evidence must never be reconstructed from chat. Hybrid transition authority, automatic cutover, and prompt fallback from unresolved journals are rejected as split-brain or unsafe.

Owner-approved Checkpoint 3 — state classification and minimum machine custody (explicit approval after clarification). Owner-authored: normalized roots/modes and execution/pause/resume/split/remediation approvals, without surrounding chat. Externally authoritative: Backlog relationships/status/criteria, Git/worktree state, and host observations; retain only boundary identities/digests, not full copies. Derived: expanded in-scope execution graph, parent barriers, active phase/next effect, generated-child placement, and retry disposition. Transient: explanatory/UI prose, raw chat, full task bodies/diffs/repository snapshots, caches, and reconciled streams. Minimum machine custody is run/generation/effect identity; accepted authorization; accepted event order/phase; boundary observation identities/digests; intent-before-I/O and acknowledgement/uncertainty; authorization/write-boundary state; worker/session/message correlation; retry/pause/terminal/cleanup evidence. Clarification: the controller compiles a run-specific ordered dependency graph/view from Backlog; Backlog remains authoritative for task relationships/status. Controller node state is run-local execution state, not replacement task status, and no graph database or persisted graph representation is selected.

Owner-approved Checkpoint 3 revision — fresh graph, continuous safety history (visible approval: yes; supersedes any implication that a rebuilt graph must remain identical). A default fresh loop creates a new run/journal and compiles current in-scope work from fresh Backlog state, accepting added tasks, changed pending goals/relationships, and completed work without importing or merging prior graphs/journals. An explicit resume continues one named run with its original identity, exact roots/modes, recorded effects, and contract version; it may refresh pending/unstarted structure from current Backlog but cannot reinterpret completed, partially executed, or uncertain effects, and resume is not replay permission. Process restart performs no work automatically. Prior journals are reference-only safety history: a new run checks them for unresolved or potentially overlapping task/Backlog/Git effects before each relevant write boundary; proven unrelated history does not block, while ambiguity or possible overlap stops for reconciliation. The ephemeral graph is not invariant durable state; custody retains authorization plus executed/uncertain effect evidence needed to prevent duplication.

Checkpoint 4 owner decision — worker session parentage approved. Each newly launched role-scoped worker is created as a direct child of the active main Forbin OpenCode session so the owner can navigate to and inspect progress/output. Parenthood is hierarchy/visibility only and must not transfer or authorize use of parent conversation context; every worker remains fresh and receives only its canonical bounded handoff, while the executable controller retains transition authority. Use per-invocation active-parent binding: after cross-session resume, existing workers remain under the original Forbin session and new workers attach to the currently active Forbin session. No reparenting is assumed or required; the journal retains worker session identities as evidence.

Owner-approved Checkpoint 4 — runtime/server/controller/writer topology (visible approval: yes). The production controller is an explicitly invoked foreground gb process for a fresh loop or named resume; it is not a daemon or background scheduler. It uses a compatibility-gated externally owned OpenCode server and owns only sessions it creates, not server installation, startup, upgrade, restart, or termination. Permit one active controller per repository and one write-capable worker/effect at a time; implementation, review, remediation, documentation, and finalization remain serial, with read-only inspection allowed concurrently. The controller writes only its execution ledger and invokes existing scoped writers. Workers use the separately approved direct-child/per-invocation parent binding. Controller-managed or per-run servers, background services, multiple controllers, parallel writers, and failover are not activated.

Owner-approved Checkpoint 5 — crash-releasing process ownership; leases/fencing not activated (visible approval: yes). Exclusive repository control belongs only to the live foreground controller process and must be released automatically by the operating system when that process exits, crashes, or is terminated. OpenCode sessions, workers, runs, journals, and stale filesystem markers never retain the repository lock. Loss/cancellation of the launching Forbin invocation must stop controller transition authority and release ownership. A successor may then start and inspect prior journals. Released ownership does not erase possible prior effects: unresolved evidence blocks only mechanically relevant or ambiguous overlapping work, not unrelated new work or the whole repository. Distributed leases, heartbeat renewal, fencing, failover, and cross-machine/shared-filesystem control remain non-activated; reconsider only if writer authority can outlive process ownership or automatic/multi-host takeover is introduced.

Owner-approved Checkpoint 6A — durability and recovery requirements (visible approval: sure). Process crash preserves accepted transitions and pre-I/O effect intent, releases process ownership, and performs no automatic continuation. OpenCode/application restart preserves independent controller history and reconciles exact evidence without inferred completion or redispatch. Machine reboot preserves safety history and waits for a fresh-loop or named resume. Routine temporary cleanup cannot remove authoritative history. A move/rename of the same working tree cannot silently lose unresolved history; a new clone is a new repository instance and cannot auto-resume old runs. Manual recovery begins read-only and appends evidence-bound disposition without rewriting history. Missing/corrupt history fails closed only for potentially overlapping work, while proven unrelated work may proceed. No backup, replication, cross-machine resume, or disaster-recovery service is initially required.

Owner-approved Checkpoint 6B — production storage mechanism and location (visible approval: yes, with owner-specified path). Store runtime state under repository-root .gb/forbin/, not Git metadata. The controller owns only that subtree; it must remain untracked and excluded from normal Git status without claiming unrelated .gb content. Use one versioned append-only durable file journal per run, commit safety-critical intent before external I/O, detect incomplete/truncated/reordered/corrupt records, and append recovery dispositions without rewriting history. Keep process ownership separate so files cannot become stale locks. Use simple files with no database, service, event broker, or second authoritative index; exact encoding/atomic-write implementation remains open. The store follows a moved/renamed working tree, is absent from a new clone, survives routine OS temp cleanup, and must fail safely on symlink or ownership conflict.
<!-- SECTION:NOTES:END -->
