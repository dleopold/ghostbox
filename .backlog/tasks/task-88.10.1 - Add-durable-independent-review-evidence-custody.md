---
id: TASK-88.10.1
title: Add durable independent-review evidence custody
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 03:42'
updated_date: '2026-07-27 04:40'
labels:
  - forbin
  - loop
  - controller
  - review
dependencies: []
references:
  - src/commands/forbin-production-run-protocol.ts
  - src/commands/forbin-production-controller.ts
  - src/commands/opencode-production-worker-host.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88.10
priority: high
type: enhancement
ordinal: 127000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Make each post-implementation or post-fan-in review a fresh independent runtime-owned phase whose request and result are durably bound to the exact run, generation, task, review pass, repository observation, and implementation evidence. Reject stale, malformed, mismatched, or self-review evidence before it can authorize remediation or progression. Preserve serial execution, current review-mode owner gates, Backlog and Git authority, and the no-cutover boundary.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Each review launch uses one fresh independent reviewer and records exact run, generation, task, review-pass, repository-observation, implementation-evidence, and reviewer-identity bindings
- [x] #2 Review results are accepted only when they match the active request and reviewer independence requirements; stale, malformed, mismatched, replayed, or self-review evidence fails closed
- [x] #3 Clean review, must-fix review, reviewer failure, stale evidence, replay, self-review, and crash/restart boundaries have focused protocol and controller regression coverage
- [x] #4 Review-mode owner gates and serial worker guarantees remain intact without granting reviewers transition authority
- [x] #5 Required focused checks pass and finalization records one-line documentation drift while deferring map-repo until TASK-88
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Reconcile the current review-custody diff and retained stable findings against the clean-resume reducer and controller worktree adapter. 2. Normalize a clean named resume at an unlaunched review boundary through a fresh review worktree observation without altering unresolved reconciliation or owner gates. 3. Add acceptance-complete focused coverage for reviewer failure, replay across passes, second-pass identity/pass sequencing, review-boundary restart, and legacy request-less fail-closed behavior. 4. Run focused protocol/controller tests, check, typecheck, full tests, and diff-check; then complete required independent review and finalization.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented durable review request/result custody: launch intents now bind run, generation, task, pass, worktree observation, implementation evidence, and source worker identity; review results bind the retained request and a fresh non-self reviewer identity. Replay rejects stale/self/malformed review evidence before progression. Added protocol/controller regression coverage; pnpm check, pnpm typecheck, focused 66/66 tests, and git diff --check pass. Coverage: add—new durable state and fail-closed branches require regression tests.

Remediation pass 1 addressed task88-10-1-review-observation-is-pre-implementation, task88-10-1-reviewer-independence-uses-untrusted-incomparable-identities, and task88-10-1-required-review-boundary-coverage-incomplete. Added a fresh pre-review worktree observation, controller-bound reviewer launch identity matching, and protocol/controller sequencing coverage. Verified: pnpm check; pnpm typecheck; pnpm vitest run test/forbin-production-run-protocol.test.ts test/forbin-production-controller.test.ts (67/67).

Remediation pass 2 addressed task88-10-1-review-observation-is-pre-implementation and task88-10-1-required-review-boundary-coverage-incomplete. Approved ask-mode review and successful remediation cleanup now require a fresh controller worktree observation before review dispatch; added protocol regression coverage. Verified: pnpm vitest run test/forbin-production-run-protocol.test.ts test/forbin-production-controller.test.ts (68/68); pnpm check; pnpm typecheck; git diff --check. Coverage: update—existing protocol/controller suites cover the changed review-routing branches.

Resume preflight classification: ready. The prior loop stopped before remediation attempt 3 created a bundle or crossed a write boundary. Oracle validated the two retained findings and recommended a bounded correction in the existing protocol/controller test scope. Existing source/test edits are preserved; no unrelated worktree changes are present. Coverage classification: update, because the remaining reducer branch and explicit acceptance boundaries require focused regression tests.

Resume correction completed: clean named resume and owner-pause continuation at an unlaunched review boundary now normalize through observe-review-worktree before deriving a new-generation review request. Added focused protocol/controller coverage for clean review-boundary restart with a fresh generation-2 observation, accepted reviewer failure routing, pass-1 evidence replay rejection on pass 2 with fresh identity/pass numbering, and legacy request-less review intent failure. Verification: focused protocol/controller 73/73; pnpm check; pnpm typecheck; full pnpm test 672/672; git diff --check. The only failed check during this slice was a formatter diagnostic, corrected mechanically and rerun successfully. Coverage: update, because the resume reducer and explicit review custody boundaries now have direct regression defenses. Documentation classification remains no-durable-drift; defer map-repo until TASK-88.

Final bounded review correction strengthened the clean custody test to independently compare every request field with the originating review effect, implementation result, and worktree observation, and repaired the legacy request-less intent fixture so the absent custody fields are its sole invalid contract change. Focused 73/73, pnpm check, pnpm typecheck, and git diff --check pass.

Fresh independent final review passed with no findings. All retained review keys are resolved. Final evidence: exact review request/result custody and every active/clean-resume route inspected; focused protocol/controller 73/73; pnpm check; pnpm typecheck; full suite 672/672 before assertion-only tightening; post-tightening focused/check/typecheck/diff-check pass. Documentation drift: no-durable-drift; decision-1, doc-3, and doc-4 already cover the authority, seriality, durable journal, and no-cutover boundaries. Map-repo remains deferred until TASK-88 completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added durable independent-review custody to the production run protocol. Every review request now binds exact run, generation, task, pass, fresh repository observation, implementation evidence and identity, and a controller-owned reviewer identity; results fail closed on malformed, stale, mismatched, replayed, reused, or self-review evidence. Automatic, approved ask-mode, post-remediation, owner-pause, and clean-resume paths refresh worktree evidence before review while preserving serial owner gates. Regression coverage now includes clean and must-fix paths, reviewer failure, exact custody, replay across passes, legacy request-less evidence, and review-boundary restart. Verified with focused tests 73/73, pnpm check, pnpm typecheck, full suite 672/672, git diff --check, and a final independent review with no findings. No durable documentation drift; map-repo deferred until TASK-88.
<!-- SECTION:FINAL_SUMMARY:END -->
