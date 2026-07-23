---
id: TASK-70
title: Route durable documentation drift through Scribe
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-23 14:12'
updated_date: '2026-07-23 20:44'
labels:
  - scribe
  - forbin
  - loop
  - documentation
  - workflow
dependencies:
  - TASK-66
references:
  - TASK-32
  - TASK-55
  - TASK-66
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - src/features/scribe.ts
  - src/features/permissions.ts
  - src/features/agents.ts
  - test/init.test.ts
  - test/forbin-worktree.test.ts
priority: high
type: feature
ordinal: 79000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Ensure Forbin and /forbin-loop use Scribe when execution discovers that durable Backlog documentation, a decision record, or the managed AGENTS project block must change. Preserve ordinary executor ownership of source and generated documentation, and preserve /map-repo as the milestone-level context refresh rather than restoring mandatory Scribe ceremony for every task.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The workflow defines and reports a documentation-impact taxonomy that distinguishes source or generated documentation synchronization from durable Backlog documentation, decision, and managed AGENTS drift.
- [x] #2 A normal Forbin worker returns concise structured documentation-impact evidence and, when durable drift is required, asks for explicit current-user authorization before delegating the bounded documentation work to Scribe.
- [x] #3 A loop worker that identifies required durable documentation returns a dedicated documentation-required pause with the affected durable surface and evidence; the controller preserves the active task and dependency state, obtains explicit user authorization, and uses a fresh Scribe handoff rather than letting the task worker write durable documentation.
- [x] #4 After an authorized Scribe handoff, the loop performs the existing Backlog semantic reread and worktree-policy re-evaluation before resuming the same task or advancing the queue; declined, blocked, or ambiguous authorization does not silently continue.
- [x] #5 README, generated agents and commands, source templates, compact AGENTS guidance, and durable workflow and risk documentation remain synchronized, while Scribe retains documentation-only scope and never implements product code.
- [x] #6 Ordinary source and generated documentation changes remain part of the owning implementation task; a one-line documentation-drift note and milestone /map-repo recommendation remain the no-durable-drift default.
- [x] #7 Focused template, permission, worker-result, pause and resume, worktree, and Scribe-contract tests cover no drift, authorized durable drift, declined authorization, stale state, and source-only documentation; pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Final summary states the documentation-impact classification, Scribe authorization outcome, and one-line documentation-drift assessment.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add a canonical documentation-impact taxonomy and structured evidence envelope in Forbin policy, including none, source/generated synchronization, and durable-required surfaces for Backlog documents, decisions, and the managed AGENTS project block. 2. Update normal Forbin, loop controller, task-runner, and Scribe contracts: ordinary source/generated docs stay task-owned; durable drift requires exact current-user authorization; loop workers return documentation-required; the controller preserves the same task/dependencies, delegates a fresh bounded Scribe handoff, then performs semantic rereads and deterministic worktree re-evaluation before resume. 3. Extend only the necessary loop-to-Scribe permission and generated compact guidance while retaining Scribe's documentation-only boundary, no blanket per-task assessment, milestone-level /map-repo, serial execution, review/remediation, UI, split, and git safeguards. 4. Synchronize source templates, generated artifacts, README, AGENTS guidance, and—only after explicit current-user authorization—doc-3/doc-4 through a fresh Scribe handoff. 5. Add focused policy/template/permission/result/pause-resume/stale-state/source-only tests; run pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check; independently review before finalization.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Current-user authorization granted for one fresh bounded Scribe handoff after implementation evidence exists. Authorized durable scope: update doc-3 and doc-4, and update only the managed AGENTS project block if verified evidence warrants it. No Backlog decision creation, unrelated docs, tasks, code implementation, or broader AGENTS edits are authorized. Resume requires semantic rereads and deterministic worktree re-evaluation.

Implementation and authorized documentation slices complete. Added source-generated-sync, durable-doc-drift, durable-decision-drift, managed-agents-drift, and no-durable-drift taxonomy; normal and loop-specific authorization envelopes; documentation-required pause; controller-to-fresh-Scribe permission and stale/declined/blocked handling; semantic reread/worktree re-evaluation; and documentation-only Scribe result boundaries. Regenerated managed Forbin/Scribe artifacts and compact AGENTS guidance; synchronized README. Authorized fresh Scribe updated doc-3/doc-4 and retained the managed project block because operational Forbin guidance already carried the compact contract. Independent rereads confirmed TASK-70/TASK-66 and both docs; two deterministic worktree evaluations returned the same digest with valid=true/action=accept. Coverage disposition: update, because the new result, permission, multi-surface envelope, authorization refusal, source-only, and resume contracts extend existing template/policy defenses. Focused tests, pnpm check, pnpm typecheck, and git diff --check passed before full verification.

Review remediation authorization (2026-07-23): current user approved one additional bounded Scribe handoff to doc-3 and doc-4 only for two lifecycle corrections—required durable drift with declined/ambiguous/unavailable/blocked normal authorization remains blocked and unfinished; loop documentation-required now separates the hidden worker's immutable pre-authorization proposal from the controller-created exact authorized envelope. No AGENTS, decisions, tasks, code, or unrelated doc changes are authorized.

Independent review initially requested two lifecycle fixes: normal required durable drift must remain blocked/unfinished after declined authorization, and loop pre-authorization proposals must be distinct from authorized Scribe envelopes. Both were fixed, regenerated, tested, and re-synchronized through a second explicitly authorized doc-3/doc-4-only Scribe handoff. Final reviewer verdict: pass, no remaining must-fix findings; AC #1-#7 supported. Final verification: pnpm check passed; pnpm typecheck passed; pnpm test passed (396/396); pnpm build passed; git diff --check passed; post-Scribe worktree evaluator returned valid=true/action=accept. Repository Backlog autoCommit is enabled and created Backlog-only commits during authorized CLI updates; no manual commit/push/history rewrite was performed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented the documentation-impact taxonomy: source-generated-sync remains implementation-owned; durable-doc-drift, durable-decision-drift, and managed-agents-drift use bounded Scribe handoffs; no-durable-drift retains the one-line note plus milestone /map-repo recommendation. Normal Forbin now blocks required durable drift when authorization is declined, ambiguous, unavailable, or blocked. /forbin-loop now pauses with an immutable authorization-free documentation-required proposal, binds visible current-user approval in a separate unchanged-proposal envelope, delegates fresh documentation-only Scribe, then requires semantic rereads and deterministic worktree re-evaluation before same-task resume. The user authorized two bounded Scribe handoffs: first doc-3/doc-4 plus an evidence-warranted managed project block (retained as already sufficient), then doc-3/doc-4 only for review corrections; no decisions or unrelated surfaces changed. Source templates, generated agents, permissions, README, AGENTS operational guidance, doc-3/doc-4, and tests are synchronized. Verified by final independent review, pnpm check, pnpm typecheck, pnpm test (396/396), pnpm build, git diff --check, and accepted post-Scribe worktree evaluation. Documentation drift: none identified within TASK-70 scope.
<!-- SECTION:FINAL_SUMMARY:END -->
