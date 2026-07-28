---
id: TASK-88.13
title: Cut over future Forbin loop runs to production-v2
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 23:11'
updated_date: '2026-07-28 01:25'
labels:
  - forbin
  - loop
  - controller
  - cutover
dependencies:
  - TASK-88.12
references:
  - src/program.ts
  - src/commands/forbin-production-controller.ts
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - .opencode/agent/forbin.md
  - .opencode/command/loop.md
  - .opencode/skills/gb-forbin-loop/SKILL.md
  - test/forbin-production-controller.test.ts
  - test/forbin-production-run-controls.test.ts
  - test/init.test.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88
priority: high
type: enhancement
ordinal: 139000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Cut over future fresh and named-resume Forbin loop-mode runs from prompt transition bookkeeping to the existing durable production-v2 controller through the smallest typed execution adapter and synchronized canonical routing. Ordinary single-task Forbin remains unchanged. TASK-88.12 owner review authorizes creation of this task only; assignment or execution preparation does not authorize the authority-changing write. Immediately before that write, require a fresh visible exact owner Yes bound to this task, exact repository/worktree and candidate digests, target paths, bounded compatibility evidence, quiescence/no-active evidence, and the one transaction; changed evidence invalidates confirmation and the first attempted authority write consumes it regardless of outcome. Preserve decision-1: one foreground controller, one serial write-capable effect, Backlog/Git/Chat authority boundaries, append-only journals, explicit retention, no prompt fallback or takeover, and future-run-only rollback with no journal-to-prompt conversion. Existing uncommitted changes remain allowed and untouched when unrelated. Do not redesign protocols, migrate journals, broaden compatibility, activate daemons or parallel writers, perform live model/server exercises without separate authorization, commit/push, or claim deployment, reboot, cross-machine, or already-loaded-session guarantees.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Authority gates remain distinct: TASK-88.12 authorizes task creation only; an explicit request may start non-authoritative preparation; and a later fresh visible exact owner Yes bound to task ID, repository/worktree and candidate digests, target paths, compatibility evidence, quiescence evidence, and one transaction is required immediately before the first authority-changing write, which consumes that confirmation regardless of outcome
- [x] #2 Immediately before handoff, fresh evidence proves no active legacy loop, production controller ownership, write-capable worker/effect, or new dispatch; the local production journal root is either proven absent or contains no active, unresolved, uncertain, corrupt, stale, or ambiguous run, and the no-new-dispatch window remains in force through the transaction
- [x] #3 Fresh non-mutating compatibility preflight requires canonical >=1.18.5 <1.19.0 membership plus health/version, gb-task-runner role, endpoint/response-shape, staged lifecycle-contract, and current durable-attestation evidence; any missing, malformed, stale, changed, mismatched, or unsupported evidence blocks, and no live model/server behavior is inferred
- [x] #4 An exact pre-handoff worktree baseline preserves unrelated uncommitted changes; every target-file change is attributable to reconciled prerequisites or the cutover delta, while overlap, ownership ambiguity, unknown writes, or baseline drift stops for fresh preflight and owner confirmation without reset, stash, clean, revert, overwrite, commit, or push
- [x] #5 One bounded serial transaction exposes one typed production execution route outside the read-only runs namespace and synchronizes canonical future loop fresh-start and named-resume routing across source templates, managed Forbin agent, loop command, loop skill, and applicable profile output; no prompt transition path, hidden activation, synthetic authorization, fallback, or second writer remains reachable for new loop runs
- [x] #6 Focused execution-route, controller, run-control, init/generated-parity, and profile tests prove fresh-start and named-resume routing, malformed/stale refusal, unchanged shadow/compare inspection, one transition authority, and no fallback; pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass without creating a workspace production run or exercising a live model
- [x] #7 Before the write boundary, refusal leaves prompt loop routing unchanged; after it, failed, partial, or ambiguous verification freezes new loop starts, preserves exact evidence, never falls back or converts journals to prompt state, and requires a separate visible owner decision for any future-run-only routing change
- [x] #8 Final evidence records the owner confirmation, pre/post worktree identities, exact changed paths, compatibility and quiescence results, source/generated parity, verification output, and unchanged or no-new journal inventory; README, AGENTS.md, doc-3, and doc-4 describe production-v2 authority for future loops and retain limitations without claiming commit, deployment, retirement of already-loaded sessions, live behavior, reboot, or cross-machine guarantees
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Resolve the typed production execution adapter contract for endpoint and parent-session inputs without changing authority.\n2. Prepare the exact cutover candidate outside target paths, including route wiring, synchronized source/generated guidance, tests, README/AGENTS, and bounded durable docs.\n3. Seal fresh repository/worktree, candidate, compatibility, quiescence, journal, and no-new-dispatch evidence and present the exact owner-confirmation envelope.\n4. Only after a fresh literal Yes and unchanged rereads, consume confirmation at the first authority-write attempt and apply the one bounded serial transaction with prompt routing disabled before the production route is enabled.\n5. Keep new loop starts frozen through focused and full verification; finalize only on complete success, otherwise preserve evidence and stop without fallback.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: blocked pending one owner decision on the public adapter contract, followed later by the separate fresh exact cutover Yes required by the task. Read-only scout/oracle review found a clean worktree and no local .gb journal root, but current program wiring exposes only inspection/shadow/compare routes and does not define how a production execution adapter receives the credential-free OpenCode endpoint or active parent-session identity. Coverage classification: add the typed execution-route tests; update init/generated-parity/profile/documentation assertions; retain controller, protocol, host, shadow, compare, and crash coverage. No implementation files were edited and no live model/server behavior was exercised.

Owner contract decision: current user answered exactly Yes to the recommended single public adapter gb loop execute --input <exact-v1-json>. The version-1 JSON will explicitly carry a credential-free OpenCode base URL, parent session ID, and one typed fresh or named-resume controller request; execution remains outside gb loop runs, uses no ambient endpoint/session discovery, and provides no prompt fallback. This approves candidate preparation only and is not the later authority-changing cutover confirmation.

Cutover transaction executed after the current user replied exactly Yes to the complete confirmation envelope. The confirmation bound TASK-88.13, repository /home/mockingbird/Projects/ghostbox, HEAD 55b7c2ef78e8ef743ba0c23d2a68f29f21069ba2, worktree digest b61b1c5144620af31c835520db3ced5dcc07c117a603ca87620c08ebaed682d3, candidate digest 54c1cb6b046c50575bb5be206bc97549b0631465119600ac2aa4c112ab4d8d3b, the ten ordered target paths, compatibility attestation 6a790bb683d799a7e1e1177d4e1df5ff3cf648be8cb0206f983a814ac5d5dc01, absent production journal inventory, current-session-only busy status, and the one serial copy transaction. Unchanged rereads passed immediately before the write; confirmation was consumed at the first copy attempt regardless of outcome. The transaction completed and post-copy target digest exactly matched the candidate. Added the typed gb loop execute route, production host/controller adapter and canonical task handoff, fresh/named-resume validation with canonical digest derivation, no-fallback exit policy, synchronized source/managed/profile guidance, README/AGENTS routing, and regression coverage. Preserved the unrelated Scout step-limit changes in .opencode/agent/gb-scout.md, src/features/forbin.ts, and test/init.test.ts. Verification passed: focused 276/276, pnpm check, pnpm typecheck, pnpm build, full pnpm test 754/754, and git diff --check. No workspace .gb production journal or live model/session execution was created.

Durable documentation completed through the bounded final-phase Scribe handoff and correction of two stale authority lines. Reread digests: doc-3 521b00c9607622a9c9b2b11414323025c225ddf703b1c4d9c092cba2ddd0b21e; doc-4 a240a3b9b4f7dcb4a68b6b5b9318b0baef53904f3950b8373366fc9229573b60. Both now state production-v2 authority for future fresh/named-resume loops through the foreground execution route, prompt Forbin's Chat-only transport role, retained shadow/compare/retention behavior, future-run-only rollback, and unsupported deployment/reboot/cross-machine/already-loaded-session/live-semantic guarantees. Final post-documentation evidence: HEAD 9e5da000cc41586c8d3910e18dff0841f9d4f15d, worktree digest 90d29b7023dd86c9eabbb25aabf60776a2af5318493da80133496736c51c8a92, target digest unchanged at 54c1cb6b046c50575bb5be206bc97549b0631465119600ac2aa4c112ab4d8d3b, git diff --check passed, only this visible session was busy, and no workspace .gb journal existed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Cut over future fresh and named-resume Forbin loops to the sole foreground production-v2 route gb loop execute. Added a strict version-1 execution adapter with explicit credential-free server and parent-session identity, canonical authorization/material digest derivation, production host/controller wiring, canonical task handoffs, typed refusal outcomes, and no prompt fallback; synchronized source templates, managed Forbin/loop artifacts, README, AGENTS.md, profile parity, doc-3, and doc-4 while preserving unrelated Scout changes. The exact owner-confirmed transaction retained no production journal and matched candidate digest 54c1cb6b046c50575bb5be206bc97549b0631465119600ac2aa4c112ab4d8d3b. Verified focused 276/276, full 754/754, pnpm check, pnpm typecheck, pnpm build, git diff --check, fresh OpenCode 1.18.5 compatibility attestation, and final absent .gb inventory. No live model/session execution, commit/push, deployment, restart, reboot, cross-machine, or already-loaded-session guarantee was performed or claimed.
<!-- SECTION:FINAL_SUMMARY:END -->
