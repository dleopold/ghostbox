---
id: TASK-71
title: Self-correct mechanically invalid Forbin split manifests
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-23 17:38'
updated_date: '2026-07-23 23:03'
labels:
  - forbin
  - loop
  - split
  - validation
  - remediation
dependencies:
  - TASK-66
references:
  - TASK-56
  - TASK-66
  - TASK-67
  - src/features/forbin.ts
  - src/commands/forbin-manifest.ts
  - test/forbin-manifest.test.ts
  - test/init.test.ts
priority: high
type: feature
ordinal: 80000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Allow /forbin-loop to recover from mechanically invalid split proposals without requiring the user to restart the entire invocation. When deterministic manifest validation reports a bounded, correctable structural failure, the controller should dispatch a fresh revision worker with the exact rejected envelope and validator evidence, revalidate the replacement, and continue only when the normal authorization and materialization rules are satisfied. Semantic ambiguity, unsafe scope changes, stale state, and exhausted retries must remain fail-closed.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Deterministic split-validation failures are classified into bounded revision-eligible and terminal categories; eligibility never claims to resolve semantic scope, owner decisions, stale state, threshold overruns, or unsafe ambiguity.
- [ ] #2 For a revision-eligible failure, the controller dispatches a fresh split-revision worker with the exact parent and lineage state, rejected immutable manifest, validator result, queue context, split depth, and invocation generated-task usage.
- [ ] #3 The split-revision worker may return only a replacement manifest or a conservative terminal result; it cannot edit implementation files, create or edit Backlog tasks, materialize children, mutate the queue, interview the user, commit, or push.
- [ ] #4 Every replacement manifest is deterministically validated as a new exact envelope before automatic authorization or approval presentation, and a valid authorized replacement resumes normal materialization and queue execution without restarting the invocation.
- [ ] #5 Revision uses a documented finite per-parent attempt budget and stops on exhaustion, repeated equivalent failures, no corrective progress, non-retryable validation errors, changed or stale task state, worktree uncertainty, scope expansion, or owner-decision requirements.
- [ ] #6 Visible structured progress reports include the validator errors, revision attempt and limit, fresh-worker transition, replacement validation result, generated-task usage, and final queue or dependency implications without exposing scratch reasoning.
- [ ] #7 Accepted cumulative worktree attribution, Backlog semantic rereads, split depth and child-count limits, invocation usage accounting, approval boundaries, parent reconciliation, direct UI authorization, serial one-active-worker execution, and commit or push restrictions remain unchanged.
- [ ] #8 Tests cover automatic correction of mechanically unambiguous manifest defects, conservative termination of cross-child multiply-mapped criteria and execution-order defects without a canonical ordering rule, successful continuation, malformed and repeated replacements, no-progress and retry exhaustion, stale queue or task state, non-eligible failures, zero implementation and Backlog writes before authorization, and downstream stop or continuation behavior.
- [ ] #9 Canonical policy sources, controller and worker templates, generated artifacts, CLI and README guidance, compact AGENTS guidance, and relevant durable workflow or risk documentation remain synchronized; focused tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Final summary records retry eligibility, attempt limits, terminal safeguards, verification evidence, and a one-line documentation-drift assessment.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Task-size preflight: ready (non-light). The work spans a bounded split-validation workflow contract and generated surfaces but stays within one focused execution context; no runtime materialization subsystem is being introduced.\n\n1. Extend the canonical split policy and manifest validator with a narrow revision-eligible error classification and a finite per-parent revision budget. Keep malformed envelopes, policy/threshold failures, semantic or owner-gated uncertainty, stale state, scope expansion, and unsafe ambiguity terminal.\n2. Add a fresh read-only split-revision agent contract and controller transition. Pass the exact rejected manifest, validator result, parent/root lineage, queue snapshot, depth, usage, attempt state, and accepted worktree evidence; forbid implementation/Backlog writes, materialization, queue mutation, interviews, commits, and pushes.\n3. Require each replacement to be a new immutable v1 envelope, re-read task/queue/worktree state before dispatch and after return, reject exact or equivalent no-progress/repeated failures, re-run deterministic manifest validation, and resume the existing authorization/materialization path only for a valid fresh replacement.\n4. Update generated Forbin templates, controller permissions/model policy only where required, compact AGENTS/README guidance, and generated .opencode artifacts. Preserve worktree attribution, semantic rereads, split limits/usage, approval boundaries, parent reconciliation, direct UI rules, one-worker serial execution, and Git restrictions.\n5. Update regression coverage (disposition: update existing manifest/template tests and add dedicated assertions for the new revision agent/transition) for eligible multiply mapped criteria, successful continuation, malformed/repeated/no-progress/exhausted/stale/non-eligible outcomes, zero writes before authorization, and downstream stop/continuation semantics.\n6. Run focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check. Resolve required durable documentation synchronization through the repository's authorized Scribe workflow before finalization, then follow task-finalization guidance.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented the first focused slice. Added deterministic not-needed, eligible, or terminal revision classification to the v1 manifest result, with a narrow allowlist and policy/threshold blockers; set a two-attempt per-parent budget; added a dedicated tool-free/read-only gb-split-reviser agent and controller transition carrying rejected envelope, validator evidence, lineage/queue/depth/usage/worktree/attempt state; added no-progress, equivalent-error, exhaustion, stale-state, semantic/unsafe/owner and unchanged authorization/materialization safeguards. Updated README, compact generated guidance, model policy, managed artifacts, and manifest/template tests. Test disposition: update existing regression suites because validator and generated workflow contracts changed. Verification: manifest tests 39/39, focused Forbin template tests 54/54, pnpm typecheck, and git diff --check passed. Regeneration required pnpm run dev init forbin; two earlier argument-forwarding forms failed without repository writes before an oracle diagnosed the forwarded separator behavior.

Authorized durable documentation handoff completed: current user approved exact updates to doc-3 and doc-4; fresh Scribe updated only those documents, and Forbin re-read both outputs. Backlog autoCommit created documentation commits under the repository's existing configuration. Final verification passed: focused manifest tests 40/40, focused Forbin template tests 54/54, full suite 423/423, pnpm check, pnpm typecheck, pnpm build, and git diff --check. Documentation drift assessment: none identified after synchronized source/generated artifacts, README, AGENTS guidance, doc-3, and doc-4.

User-approved final gb-reviewer returned must-fix. Finding TASK71-ELIG-MULTIMAP: blanket multiply-mapped eligibility cannot choose criterion ownership without semantic authority, so AC 1 and AC 8 need a deterministic pre-existing ownership signal or conservative terminalization. Finding TASK71-REVISER-TOOL-CONTAINMENT: partial named denials do not enforce the tool-free claim. Official OpenCode v1.1.1 documentation confirms agent frontmatter permission wildcard deny is the bounded deny-all form; tests can assert the exact permission map, with runtime custom-tool containment remaining version-dependent. Finalization is paused pending owner direction for multiply-mapped correction semantics and remediation of both blockers.
<!-- SECTION:NOTES:END -->
