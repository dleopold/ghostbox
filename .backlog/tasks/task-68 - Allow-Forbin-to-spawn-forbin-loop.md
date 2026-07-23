---
id: TASK-68
title: Resume an interrupted Forbin loop by explicit user handoff
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-22 23:41'
updated_date: '2026-07-23 21:20'
labels:
  - forbin
  - loop
  - workflow
  - authorization
  - resume
dependencies:
  - TASK-66
  - TASK-70
references:
  - TASK-16
  - TASK-18
  - TASK-55
  - TASK-66
  - TASK-70
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - src/features/permissions.ts
  - src/commands/forbin-manifest.ts
  - test/init.test.ts
  - test/forbin-manifest.test.ts
  - test/forbin-worktree.test.ts
priority: high
type: feature
ordinal: 77000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Let a user explicitly request that Forbin correct one interrupted-loop blocker and then resume the original loop queue. The repaired task remains a normal single-task Forbin execution; only a fresh /forbin-loop controller may continue the queue after an identity-bound authorization and complete safety revalidation.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Normal Forbin remains single-task by default and never impersonates the loop controller, starts an additional task, or restarts a queue without an explicit current-user request.
- [ ] #2 A user can explicitly authorize a correction-plus-resume handoff in the same conversation, and the authorization binds the repaired task plus the exact original queue or run identity rather than granting a generic future restart permission.
- [ ] #3 The handoff is eligible only after the named corrective task reaches Done with its normal finalization evidence; it dispatches a fresh loop controller that re-reads the requested queue, dependency closure, task statuses, and approval-bound state.
- [ ] #4 Before continuation, the fresh controller runs the existing deterministic worktree policy and required Backlog semantic rereads; stale, changed, ambiguous, or unsupported queue, dependency, approval, or worktree state blocks continuation rather than being adopted.
- [ ] #5 Unsafe, blocked, failed, unresolved-review, scope-expanding, exhausted-remediation, declined-documentation, and otherwise non-eligible results do not gain an implicit retry path; they retain existing stop and downstream-skip behavior and require a new explicit user workflow.
- [ ] #6 Structured reports show authorization evidence, original and repaired task or queue identity, fresh-controller handoff, revalidation outcome, and any pause or downstream implications without exposing scratch context.
- [ ] #7 Controller and worker templates, permission boundaries, compact AGENTS guidance, README, durable workflow and risk documentation, generated artifacts, and tests remain synchronized; commit and push restrictions and serial one-active-worker execution remain unchanged.
- [ ] #8 Focused tests cover absent authorization, authorized same-conversation handoff, wrong or stale identity, corrective task not Done, dependency and worktree changes, every rejected terminal class, successful fresh-controller resume, and downstream skips; pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Final summary records the authorization and identity model, rejected-state safeguards, verification evidence, and a one-line documentation-drift assessment.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Define a v1 correction-plus-resume envelope bound to the corrective task and the exact original loop queue identity: the ordered root requestedTaskIds before dependency expansion/generated children/status filtering, plus explicit effective reviewMode, splitMode, and repairMode. Require corrective result Done and exact current-user same-conversation authorization. Do not invent a run ID or claim replay prevention. 2. Add a strict read-free/write-free gb loop validate-resume structural validator and focused tests. It proves only schema, version, unique task IDs/order, valid modes, requiredResult=done, and well-formed authorization evidence; it cannot prove authorization provenance, task status, queue existence/freshness, worktree state, one-active-worker, consumption, or replay safety. 3. Update normal Forbin so it remains single-task, recognizes only an explicit exact correction-plus-resume request, finishes/finalizes that one corrective task, validates the envelope, then invokes exactly one fresh gb-forbin-loop controller rather than continuing the queue itself. First fresh-controller invocation consumes the conversation-local authorization regardless of outcome; no implicit retry. 4. Update the fresh controller to revalidate the exact envelope, re-read original queue roots/dependency closure/statuses/parent-child/approval-bound state, run semantic rereads and deterministic worktree policy, reconstruct current runnable/skipped state, and continue only when exact and safe. Every non-Done, unsafe, unresolved-review/remediation/documentation, stale, changed, ambiguous, unsupported, or worktree-uncertain state remains blocked with existing downstream implications. 5. Add only the required normal-Forbin-to-controller task permission and controller validate-resume Bash permission; preserve serial execution, split/remediation/Scribe/UI/review/git constraints. Synchronize source templates, generated artifacts, README, compact AGENTS guidance, focused validator/template tests, and—after explicit current-user authorization—durable workflow/risk docs. 6. Run focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check; complete independent blocker review and finalization.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implementation slices complete before durable documentation handoff. Added strict stateless gb loop validate-resume v1 validator, CLI wiring, exact controller Bash permission, normal-Forbin-only gb-forbin-loop task permission, exact ordered-root/effective-options queue identity, same-conversation authorization, Done/finalization gate, one consumed fresh-controller dispatch with no implicit retry/replay claim, and fresh-controller full semantic/worktree reconstruction. No new worker result. Regenerated Forbin artifacts and compact AGENTS operational guidance; synchronized README. Coverage disposition: add/update—new test/forbin-resume.test.ts has 20 structural/CLI/no-write/limitation cases and test/init.test.ts adds permission, envelope, rejection, budget, and generated-sync assertions. Verification so far: full init suite 191/191, focused resume 20/20, pnpm check, pnpm typecheck, and git diff --check passed. Durable drift identified for doc-3/doc-4 and possibly the managed AGENTS project block; awaiting exact current-user Scribe authorization.

Current-user authorization granted for one fresh bounded Scribe handoff. Authorized durable scope: update doc-3 and doc-4 for TASK-68's correction-plus-resume identity, authorization, validator limits, consumption, and safety-revalidation contract; update only the managed AGENTS project block if verified evidence warrants it. No decisions, tasks, code, README/tests/generated artifacts, unrelated docs, or broader AGENTS edits are authorized.
<!-- SECTION:NOTES:END -->
