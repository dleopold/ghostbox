---
id: TASK-88.3
title: Define the production Forbin run protocol and authority contracts
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 16:01'
updated_date: '2026-07-26 16:30'
labels:
  - forbin
  - loop
  - controller
  - reliability
dependencies:
  - TASK-88.2
references:
  - src/commands/forbin-run-protocol.ts
  - test/forbin-run-protocol.test.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88
priority: high
type: enhancement
ordinal: 114000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Define the minimal versioned production event, effect, observation, result, and reducer contracts that later executable-controller slices must implement. Translate TASK-88.1 prototype evidence through decision-1 rather than promoting it unchanged. Chat remains authoritative for owner decisions, Backlog for task state and relationships, and Git/worktree for repository truth; the protocol may retain only safety-critical run sequencing and effect evidence. Cover every activated lifecycle phase up front so later slices do not invent incompatible authority or journal semantics. No storage, host I/O, CLI wiring, production cutover, daemon, database, second index, multi-writer, distributed lease or fencing, automatic resume, prompt fallback, or duplicated Backlog/Git state is in scope. Any need for a non-activated branch or broader authority must stop for an owner decision.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Versioned contracts bind every accepted event, typed effect, observation, worker result, recovery disposition, and cleanup acknowledgement to the exact run, generation, task, role, effect, and canonical payload identity.
- [ ] #2 The pure reducer models fresh runs, named resumes, serial execution, owner pauses, retries and no-progress budgets, split, review, remediation, documentation, finalization, and terminal outcomes without treating worker prose as transition authority.
- [ ] #3 Fresh runs compile current Backlog state, while named resumes preserve recorded effects and refresh only untouched pending structure; completed, partial, or uncertain effects cannot be replayed or reinterpreted.
- [ ] #4 Persistable state is limited to normalized authorization, identities, event order and phase, observation digests, intent and outcome uncertainty, write boundaries, worker correlation, budgets, cleanup, and outcomes; queue and relationship evidence does not become a second authoritative Backlog graph.
- [ ] #5 Deterministic replay yields byte-identical derived state and next effects, and rejects malformed, duplicate, stale, out-of-order, mismatched, post-terminal, and authority-invalid inputs with explicit fail-closed dispositions.
- [ ] #6 Focused tests cover every transition family and authority class, including correction-plus-resume, split approval, abort, remediation decisions, and unresolved effects; required project checks pass.
- [ ] #7 Finalization records a one-line documentation-drift assessment and leaves milestone-level map-repo work until the TASK-88 implementation sequence is complete.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Replace the TASK-88.1 prototype-only lifecycle model in src/commands/forbin-run-protocol.ts with a production protocol contract that remains pure and versioned: exact run/generation/task/role/effect/payload identities; typed worker results, recovery dispositions, owner decisions, observations, and cleanup acknowledgements; no store, host, CLI, or external I/O. Preserve compatibility only where it does not weaken decision-1, and make any protocol-generation boundary explicit. 2. Implement a deterministic reducer over fresh acceptance, named resume, effect intent/observation, owner pause/decision, recovery, cleanup, and terminal events. Derive serial lifecycle effects for backlog/worktree compilation, worker execution, split/materialization, review/remediation, documentation, finalization, and cleanup; retain only execution evidence and digests, never a copied Backlog graph or Git state. 3. Enforce fresh-run current-state compilation and resume-only pending refresh while retaining completed, partial, uncertain, and write-crossed effect history as non-replayable; reject invalid authority, identities, sequence/digest order, duplicates, stale generations, post-terminal events, and exhausted/no-progress retries with explicit fail-closed issues. 4. Add focused protocol tests for every transition and authority family, including correction-plus-resume, split approval, abort, remediation, owner pauses, cleanup, unresolved effects, deterministic byte-identical replay, and malformed/stale/out-of-order inputs; update only dependent prototype fixtures required by the production contract shape, without changing store or host behavior. 5. Verify focused protocol and dependent host/store tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check; then classify documentation drift and finalize per Backlog guidance.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. The task is high-risk contract work but bounded to one pure protocol module plus focused/dependent tests; TASK-88.2 and decision-1 resolve authority choices, TASK-88.2 is Done, the worktree is clean, and storage/host I/O/CLI/cutover remain excluded. Coverage classification: update/add because production event/reducer semantics require direct regression coverage across every lifecycle and authority family. Initial research found the current v1 prototype fully defends host dispatch/reconciliation but only names later loop effects without reducing them; the production delta is fresh-versus-resume semantics, typed lifecycle results/authority, complete phase transitions, minimal persisted evidence, and explicit fail-closed recovery/cleanup behavior.
<!-- SECTION:NOTES:END -->
