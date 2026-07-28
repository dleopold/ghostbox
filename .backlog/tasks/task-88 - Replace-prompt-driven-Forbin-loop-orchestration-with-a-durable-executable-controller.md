---
id: TASK-88
title: >-
  Replace prompt-driven Forbin loop orchestration with a durable executable
  controller
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 05:42'
updated_date: '2026-07-28 04:30'
labels:
  - forbin
  - loop
  - architecture
  - reliability
dependencies:
  - TASK-87
references:
  - TASK-18
  - TASK-52
  - TASK-75
  - TASK-82
  - TASK-85
  - TASK-86
  - TASK-87
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - src/commands/forbin-split-lifecycle.ts
  - src/commands/forbin-materialization-bundle.ts
  - src/commands/forbin-remediation.ts
  - 'https://ghuntley.com/ralph/'
  - 'https://github.com/SWE-agent/SWE-agent/blob/main/sweagent/agent/agents.py'
  - >-
    https://github.com/code-yeongyu/oh-my-openagent/tree/dev/packages/omo-codex/plugin/components/ulw-loop
priority: high
type: enhancement
ordinal: 111000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Eliminate the recurring brittleness caused by primary Forbin reconstructing and advancing loop state through prompt contracts. Introduce a machine-owned, durable control plane that executes authorized ordered Backlog task queues, supports bounded dynamic task splitting as a fail-closed saga, and coordinates review, remediation, documentation, and finalization without making an LLM responsible for transition bookkeeping. Preserve Ghostbox value: explicit current-user authority, exact root order, dependency and parent fan-in semantics, fresh single-task workers, unrelated dirty-worktree preservation, concrete-overlap stops, bounded recovery, independent review, owner decisions, write-boundary authorization, deterministic child provenance, and no automatic repair of partial or conflicting writes. Apply the proven lessons from Ralph-style fresh-context slices, SWE-agent executable steps, and UWL durable state, evidence, no-progress, and restart handling without adopting infinite continuation, completion promises, ambient execution, broad subagent fan-out, or unsafe Git automation. This is a parent architectural task and should be decomposed into reviewable dependent subtasks only after the host-dispatch boundary and durable-state design are proven against the current code. TASK-87 contracts are prerequisites and should be reused rather than replaced speculatively.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A supported host integration proves that executable code can launch, observe, correlate, and cancel exactly one fresh role-scoped OpenCode worker; after cutover the visible Forbin host may execute typed effects but cannot independently choose loop transitions.
- [x] #2 A versioned durable run model records immutable ordered roots and effective modes, queue and active phase, dependency and generated-child lineage, run/generation/effect identities, authorization and write-boundary state, retry and no-progress budgets, review/remediation state, pauses, skips, cleanup, and terminal outcomes; replay of the same accepted events produces byte-identical state and next effects.
- [x] #3 Atomic persistence, schema validation, single-controller leasing or locking, and restart inspection prevent concurrent dispatch and unsafe replay; crashes with an outstanding or write-capable effect never infer that no write occurred or automatically redispatch from missing results.
- [x] #4 Every implementation, split, reconciliation, review, remediation, documentation, and finalization request and result uses a typed versioned contract bound to the exact run, effect, task, role, generation, and canonical payload identity; missing, duplicate, stale, out-of-order, or mismatched observations fail closed without prompt reconstruction.
- [x] #5 Ordered multi-root queues preserve explicit root order, dependency expansion, downstream skips, generated-child insertion, parent fan-in barriers, fresh per-task context, and one-active-worker serial execution across interruption and restart.
- [x] #6 Dynamic splitting remains pre-edit and bounded, preserves exclusive criterion ownership and acyclic child scope, honors automatic and owner-approved modes, consumes authorization only at the first creation write, reuses current manifest/lifecycle/materialization helpers, continues only from an exact complete known-child provenance set, never rolls back or silently repairs partial or conflicting children, and recomputes the queue only after verified materialization.
- [x] #7 Review, bounded remediation, independent re-review, documentation routing, and finalization are runtime-owned phases that retain current owner gates, finding and task budgets, TASK-87 machine-bound remediation contracts, no-progress and regression stops, and review invalidation when implementation meaning changes.
- [x] #8 The runtime observes fresh Backlog relationships and statuses, Git/worktree state, worker lifecycle, changed paths, approvals, helper attempts, bundle acknowledgements, and cleanup where technically available instead of accepting controller assertions; unrelated dirty changes remain allowed while concrete overlap, unknown writes, ambiguity, and unsafe scope remain blocking.
- [x] #9 A no-write pre-authorization transport or formatting defect may reacquire canonical state and recover only within a small generation-keyed budget, while post-write uncertainty, stale or changed relevant state, semantic or owner uncertainty, repeated equivalent failure, exhausted budgets, and unsafe evidence retain visible fail-closed outcomes.
- [x] #10 A read-only shadow mode compares legacy prompt-controller decisions with runtime decisions without dispatching or writing; production cutover has one transition authority, provides an explicit compatibility and rollback policy, preserves supported loop helper command contracts during migration, and never converts an in-flight runtime journal back into prompt-driven state.
- [x] #11 Integration and crash-injection tests cover deterministic replay, concurrent-controller rejection, ordered independent tasks, external dependencies, dirty unrelated changes and concrete overlap, every dispatch and acknowledgement boundary, automatic and approved splitting, complete and partial child creation, worker failure and cancellation, no-progress, review and remediation, owner pauses, finalization, restart, and orphaned private-bundle cleanup.
- [x] #12 Source templates, generated OpenCode artifacts, README, compact guidance, and durable workflow/risk context describe the executable authority boundary and recovery model consistently; focused tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass, and finalization records documentation drift and recommends milestone-level /map-repo when appropriate.
- [x] #13 Before any follow-up chooses or changes production storage location, retention, lease or fencing recovery, server ownership, state boundaries, authority handoff, compatibility, rollback, or cutover behavior, it conducts a visible owner interview one unresolved decision at a time, presents minimal alternatives and tradeoffs, records explicit approval in the task, and treats prototype defaults or prior text as evidence rather than authorization
- [x] #14 The accepted architecture follows KISS: every persisted field, process, lock or lease, contract, recovery path, and background component is justified by a named observed failure mode or acceptance requirement; Backlog remains authoritative for task plans and progress, Git for repository state, text chat for clarification and owner decisions, and the controller journal stores only the minimum safety-critical execution facts that cannot remain reliable in chat
- [x] #15 Every future TASK-88 child repeats its applicable owner-decision gates, explicit non-assumptions, source-of-truth boundaries, and simplicity budget in its description or acceptance criteria; implementation pauses rather than inferring architecture from TASK-88.1, and final review rejects duplicated state, speculative generality, unnecessary event or service layers, and mechanisms that are more complex than the demonstrated problem requires
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Reconcile the 13 completed direct children and their recorded verification, owner-decision, review, cutover, and documentation evidence against TASK-88 acceptance criteria without changing implementation scope. 2. Run fresh milestone verification from the clean integrated repository: pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check. 3. Record the aggregate evidence and documentation-impact classification, complete only objectively supported criteria, write the parent final summary, and move TASK-88 to Done without archiving it.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Owner architecture directive (2026-07-26): work interactively with the owner to formalize consequential control-plane details; do not turn TASK-88.1 prototype choices into blanket production assumptions. Preserve text chat as the flexible human clarification, negotiation, and approval interface while removing only the safety-critical transition bookkeeping that has proven brittle when held exclusively in chat. Prefer the smallest flexible framework that solves observed failures. Future child creation must explicitly name: decisions already approved; decisions still requiring one-at-a-time owner interview; what remains authoritative in chat, Backlog, Git, and the journal; the exact failure modes justifying new persistent state or machinery; rejected simpler alternatives; and a stop condition against speculative generalization. No production storage root, retention period, stale-lease policy, fencing design, daemon or server ownership, event granularity, queue representation, or cutover mechanism is approved merely because the spike implemented a prototype.

Parent closeout preflight: ready. All 13 direct children and their serial subtasks are Done; TASK-87 is Done; the integrated worktree began clean. Fresh milestone verification initially passed pnpm check, pnpm typecheck, pnpm test 754/754, pnpm build, and git diff --check. Required parent review then found two bounded stale-authority documentation issues: source/generated delegation text still attributed loop-worker dispatch to prompt Forbin, and doc-3/doc-4 did not clearly confine no-steal leases to TASK-88.1 prototype evidence. Remediation synchronized src/features/forbin.ts and .opencode/agent/forbin.md so production-v2 exclusively dispatches loop workers, added an init regression rejecting the stale wording, and used one bounded Scribe handoff to clarify prototype lease versus production live-process ownership in doc-3/doc-4. Coverage classification: update, because existing generated-template coverage now directly defends the authority boundary. Fresh re-review passed with no findings. Post-remediation verification passed focused init forbin/loop tests 62/62, pnpm check, pnpm typecheck, pnpm test 754/754, pnpm build, and git diff --check. Documentation drift: source-generated-sync and durable-doc-drift resolved; no durable-decision or managed-agent drift remains. Milestone-level /map-repo is now appropriate after TASK-88 completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Completed the TASK-88 executable-controller milestone across 13 direct children: production-v2 now owns future fresh and named-resume loop transitions through one foreground typed route with durable append-only journals, crash-releasing repository ownership, fresh direct-child workers, authoritative Backlog/Git observations, bounded split/review/remediation/documentation/finalization sagas, read-only shadow/comparison and explicit retention controls, and no prompt fallback or journal-to-chat conversion. Parent closeout reconciled every child and owner gate, corrected stale source/generated loop-dispatch wording, clarified TASK-88.1 prototype leases versus production live-process ownership in doc-3/doc-4, added a regression for the authority wording, and passed fresh independent re-review with no findings. Final verification passed focused init coverage 62/62, pnpm check, pnpm typecheck, full tests 754/754, pnpm build, and git diff --check. Documentation drift: source-generated-sync and durable-doc-drift resolved; milestone-level /map-repo is now recommended. Remaining limitations are intentional and documented: no live model/server, deployment, reboot, cross-machine, or already-loaded-session guarantee, and bounded OpenCode patch compatibility remains necessary but insufficient.
<!-- SECTION:FINAL_SUMMARY:END -->
