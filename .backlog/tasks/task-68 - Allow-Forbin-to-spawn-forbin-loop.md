---
id: TASK-68
title: Resume an interrupted Forbin loop by explicit user handoff
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-22 23:41'
updated_date: '2026-07-23 20:45'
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
1. Re-read TASK-66 and TASK-70 output plus the current loop state taxonomy, worktree policy, permissions, and generated Forbin templates. Define the smallest identity-bound correction-plus-resume authorization envelope and eligible terminal state.
2. Update normal Forbin guidance so it can recognize only an explicit current-user correction-plus-resume request, complete its one corrective task, and hand off rather than attempting loop orchestration itself.
3. Update the fresh loop controller to validate the authorization envelope, re-read queue and dependency state, run required semantic rereads and deterministic worktree evaluation, then either resume the exact eligible queue or report a conservative block.
4. Preserve the existing stop, skip, review, remediation, Scribe, direct UI, split, commit, and serial-execution contracts; synchronize templates, permissions, README, AGENTS, and durable workflow/risk guidance.
5. Add focused transition and template tests for success and every refusal boundary, run required verification, and finalize with documentation-drift evidence.
<!-- SECTION:PLAN:END -->
