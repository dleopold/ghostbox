---
id: TASK-68
title: Resume an interrupted Forbin loop by explicit user handoff
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-22 23:41'
updated_date: '2026-07-23 21:59'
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
- [x] #1 Normal Forbin remains single-task by default and never impersonates the loop controller, starts an additional task, or restarts a queue without an explicit current-user request.
- [x] #2 A user can explicitly authorize a correction-plus-resume handoff in the same conversation, and the authorization binds the repaired task plus the exact original queue or run identity rather than granting a generic future restart permission.
- [x] #3 The handoff is eligible only after the named corrective task reaches Done with its normal finalization evidence; it dispatches a fresh loop controller that re-reads the requested queue, dependency closure, task statuses, and approval-bound state.
- [x] #4 Before continuation, the fresh controller runs the existing deterministic worktree policy and required Backlog semantic rereads; stale, changed, ambiguous, or unsupported queue, dependency, approval, or worktree state blocks continuation rather than being adopted.
- [x] #5 Unsafe, blocked, failed, unresolved-review, scope-expanding, exhausted-remediation, declined-documentation, and otherwise non-eligible results do not gain an implicit retry path; they retain existing stop and downstream-skip behavior and require a new explicit user workflow.
- [x] #6 Structured reports show authorization evidence, original and repaired task or queue identity, fresh-controller handoff, revalidation outcome, and any pause or downstream implications without exposing scratch context.
- [x] #7 Controller and worker templates, permission boundaries, compact AGENTS guidance, README, durable workflow and risk documentation, generated artifacts, and tests remain synchronized; commit and push restrictions and serial one-active-worker execution remain unchanged.
- [x] #8 Focused tests cover absent authorization, authorized same-conversation handoff, wrong or stale identity, corrective task not Done, dependency and worktree changes, every rejected terminal class, successful fresh-controller resume, and downstream skips; pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Final summary records the authorization and identity model, rejected-state safeguards, verification evidence, and a one-line documentation-drift assessment.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Retain the strict v1 correction-plus-resume envelope bound to the corrective task, ordered original requestedTaskIds, and explicit effective reviewMode, splitMode, and repairMode; keep the validator structural/read-free/write-free and authorization/queue/worktree proof outside its authority. 2. Remediate review findings by adding a mandatory post-correction handoffWorktreeBaseline companion token: normal Forbin must obtain a fresh accepted worktree result immediately before its one dispatch, and fresh gb-forbin-loop entry must evaluate from that exact token rather than tokenless startup; missing, stale, invalid, or changed evidence blocks. 3. Define exact secondary controller entry only for the validated correction-plus-resume dispatch, while ordinary entry remains /forbin-loop; normal Forbin stays the visible same-conversation parent and reports the fresh controller result without impersonating it or retrying. 4. Add a resume-specific structured reporting contract covering authorization evidence/consumption, correction and ordered queue identities/options, handoff, semantic/worktree revalidation, continuation or pause, and downstream skips. 5. Strengthen focused validator/template/README tests for missing authorization, malformed or mismatched identity handling, mandatory baseline, rejected terminal classes, successful reconstruction/continuation, and downstream skips; correct README envelope labeling. 6. Regenerate managed artifacts, run focused and full verification, obtain a fresh independent blocker review, handle newly identified durable doc drift only through exact current-user-authorized Scribe, then finalize.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implementation slices complete before durable documentation handoff. Added strict stateless gb loop validate-resume v1 validator, CLI wiring, exact controller Bash permission, normal-Forbin-only gb-forbin-loop task permission, exact ordered-root/effective-options queue identity, same-conversation authorization, Done/finalization gate, one consumed fresh-controller dispatch with no implicit retry/replay claim, and fresh-controller full semantic/worktree reconstruction. No new worker result. Regenerated Forbin artifacts and compact AGENTS operational guidance; synchronized README. Coverage disposition: add/update—new test/forbin-resume.test.ts has 20 structural/CLI/no-write/limitation cases and test/init.test.ts adds permission, envelope, rejection, budget, and generated-sync assertions. Verification so far: full init suite 191/191, focused resume 20/20, pnpm check, pnpm typecheck, and git diff --check passed. Durable drift identified for doc-3/doc-4 and possibly the managed AGENTS project block; awaiting exact current-user Scribe authorization.

Current-user authorization granted for one fresh bounded Scribe handoff. Authorized durable scope: update doc-3 and doc-4 for TASK-68's correction-plus-resume identity, authorization, validator limits, consumption, and safety-revalidation contract; update only the managed AGENTS project block if verified evidence warrants it. No decisions, tasks, code, README/tests/generated artifacts, unrelated docs, or broader AGENTS edits are authorized.

Independent review returned five must-fix findings (worktree baseline, secondary-entry contradiction, resume report contract, AC #8 matrix, README envelope labeling). Remediated in owned scope: established authorization-time worktree token plus final accepted handoffWorktreeBaseline token and token-required fresh entry; defined the sole validated secondary controller dispatch while normal Forbin remains visible parent; added resume-specific structured report fields; expanded missing-authorization/malformed-identity and explicit contract branch coverage; relabeled the README split-manifest envelope. Coverage disposition remains add/update: focused structural tests plus generated-contract assertions and existing executable worktree evaluator tests. Regenerated Forbin artifacts. Focused verification after remediation: 245/245 across resume, init, and worktree suites; pnpm check passed.

Fresh independent review passed after fixing tab-indented controller YAML permission entries and adding a no-tab frontmatter regression. Final verification: pnpm check, pnpm typecheck, pnpm build, and git diff --check passed; full pnpm test passed 420/420 before the final whitespace-only permission correction, then a later full rerun passed 419 tests with one unrelated SIGTERM cleanup timeout; the exact timed-out test passed on the single user-approved rerun in 352ms. Current durable-doc-drift: doc-3 and doc-4 need the reviewed mandatory authorization-time/final handoff worktree baseline, sole secondary controller entry, and structured resume-report safeguards before finalization.

Authorized fresh Scribe updated and reread only doc-3 and doc-4 with the final baseline, secondary-entry, validator-limit, and reporting contract; independent reread confirmed synchronization. Post-Scribe deterministic worktree evaluation returned version 1, valid true, action accept. Final blocker review verdict: pass with no findings. All eight acceptance criteria are supported by implementation, focused tests, generated-sync checks, durable-doc rereads, and verification evidence.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented an identity-bound correction-plus-resume workflow while preserving normal Forbin single-task behavior: the strict v1 envelope binds one Done correction to ordered original queue roots and explicit review/split/repair modes, and one exact same-conversation authorization permits only one fresh controller dispatch. Added an authorization-time worktree baseline, final accepted handoffWorktreeBaseline token, sole validated secondary controller entry, semantic/dependency/approval/worktree reconstruction, consumed-first-dispatch/no-retry safeguards, and structured authorization/identity/handoff/revalidation/skip reports. Unsafe, blocked, failed, wrong/stale identity, changed dependency/worktree, unresolved review, scope expansion, remediation exhaustion, declined documentation, and other noneligible states fail closed with existing downstream skips. Added the read/write-free gb loop validate-resume command, exact permissions, synchronized source/generated agents, AGENTS guidance, README, doc-3/doc-4, and focused tests. Verification: focused resume/init/worktree 245/245; full suite 420/420 before a final whitespace-only YAML fix; the subsequent full run passed 419 with one unrelated SIGTERM cleanup timeout, whose exact user-approved rerun passed; pnpm check, pnpm typecheck, pnpm build, and git diff --check passed. Independent blocker review passed. Documentation drift: no known remaining durable drift; doc-3 and doc-4 were updated through an explicitly authorized fresh Scribe handoff; consider /map-repo after the milestone.
<!-- SECTION:FINAL_SUMMARY:END -->
