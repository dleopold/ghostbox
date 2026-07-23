---
id: TASK-71
title: Self-correct mechanically invalid Forbin split manifests
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-23 17:38'
updated_date: '2026-07-23 23:16'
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
modified_files:
  - src/commands/forbin-manifest.ts
  - src/features/forbin-policy.ts
  - src/features/forbin.ts
  - src/features/model-policy.ts
  - test/forbin-manifest.test.ts
  - test/init.test.ts
  - README.md
  - AGENTS.md
  - .opencode/agent/gb-forbin-loop.md
  - .opencode/agent/gb-split-reviser.md
  - .opencode/opencode.json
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
- [x] #1 Deterministic split-validation failures are classified into bounded revision-eligible and terminal categories; eligibility never claims to resolve semantic scope, owner decisions, stale state, threshold overruns, or unsafe ambiguity.
- [x] #2 For a revision-eligible failure, the controller dispatches a fresh split-revision worker with the exact parent and lineage state, rejected immutable manifest, validator result, queue context, split depth, and invocation generated-task usage.
- [x] #3 The split-revision worker may return only a replacement manifest or a conservative terminal result; it cannot edit implementation files, create or edit Backlog tasks, materialize children, mutate the queue, interview the user, commit, or push.
- [x] #4 Every replacement manifest is deterministically validated as a new exact envelope before automatic authorization or approval presentation, and a valid authorized replacement resumes normal materialization and queue execution without restarting the invocation.
- [x] #5 Revision uses a documented finite per-parent attempt budget and stops on exhaustion, repeated equivalent failures, no corrective progress, non-retryable validation errors, changed or stale task state, worktree uncertainty, scope expansion, or owner-decision requirements.
- [x] #6 Visible structured progress reports include the validator errors, revision attempt and limit, fresh-worker transition, replacement validation result, generated-task usage, and final queue or dependency implications without exposing scratch reasoning.
- [x] #7 Accepted cumulative worktree attribution, Backlog semantic rereads, split depth and child-count limits, invocation usage accounting, approval boundaries, parent reconciliation, direct UI authorization, serial one-active-worker execution, and commit or push restrictions remain unchanged.
- [x] #8 Tests cover automatic correction of mechanically unambiguous manifest defects, conservative termination of cross-child multiply-mapped criteria and execution-order defects without a canonical ordering rule, successful continuation, malformed and repeated replacements, no-progress and retry exhaustion, stale queue or task state, non-eligible failures, zero implementation and Backlog writes before authorization, and downstream stop or continuation behavior.
- [x] #9 Canonical policy sources, controller and worker templates, generated artifacts, CLI and README guidance, compact AGENTS guidance, and relevant durable workflow or risk documentation remain synchronized; focused tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Final summary records retry eligibility, attempt limits, terminal safeguards, verification evidence, and a one-line documentation-drift assessment.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Task-size preflight remains ready and non-light. User-approved review correction: v1 children criteria are exclusive delegated ownership, not general contribution; cross-child multiply mappings and execution-order defects without a canonical ordering rule are terminal rather than automatically revised.\n\n1. Narrow revision eligibility to meaning-preserving duplicate-within-child criterion deduplication. Keep malformed, cross-child multiply-mapped, ordering, policy/threshold, semantic, owner-gated, stale, scope-expanding, and unsafe failures terminal.\n2. Enforce the fresh split reviser as language-only with exact OpenCode agent permission wildcard deny and no exceptions; preserve its replacement-or-terminal output contract.\n3. Keep exact rejected envelope/state handoff, two-attempt budget, no-progress/equivalent-failure gates, replacement revalidation, and unchanged authorization/materialization continuation.\n4. Update validator and generated-template tests for eligible within-child deduplication, terminal cross-child ownership and ordering ambiguity, deny-all frontmatter, continuation/stops, zero writes, and existing invariants.\n5. Regenerate managed artifacts and synchronize README, compact AGENTS guidance, and authorized durable docs with the clarified ownership model.\n6. Run focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check, then obtain a fresh blocker-focused review before finalization.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented the first focused slice. Added deterministic not-needed, eligible, or terminal revision classification to the v1 manifest result, with a narrow allowlist and policy/threshold blockers; set a two-attempt per-parent budget; added a dedicated tool-free/read-only gb-split-reviser agent and controller transition carrying rejected envelope, validator evidence, lineage/queue/depth/usage/worktree/attempt state; added no-progress, equivalent-error, exhaustion, stale-state, semantic/unsafe/owner and unchanged authorization/materialization safeguards. Updated README, compact generated guidance, model policy, managed artifacts, and manifest/template tests. Test disposition: update existing regression suites because validator and generated workflow contracts changed. Verification: manifest tests 39/39, focused Forbin template tests 54/54, pnpm typecheck, and git diff --check passed. Regeneration required pnpm run dev init forbin; two earlier argument-forwarding forms failed without repository writes before an oracle diagnosed the forwarded separator behavior.

Authorized durable documentation handoff completed: current user approved exact updates to doc-3 and doc-4; fresh Scribe updated only those documents, and Forbin re-read both outputs. Backlog autoCommit created documentation commits under the repository's existing configuration. Final verification passed: focused manifest tests 40/40, focused Forbin template tests 54/54, full suite 423/423, pnpm check, pnpm typecheck, pnpm build, and git diff --check. Documentation drift assessment: none identified after synchronized source/generated artifacts, README, AGENTS guidance, doc-3, and doc-4.

User-approved final gb-reviewer returned must-fix. Finding TASK71-ELIG-MULTIMAP: blanket multiply-mapped eligibility cannot choose criterion ownership without semantic authority, so AC 1 and AC 8 need a deterministic pre-existing ownership signal or conservative terminalization. Finding TASK71-REVISER-TOOL-CONTAINMENT: partial named denials do not enforce the tool-free claim. Official OpenCode v1.1.1 documentation confirms agent frontmatter permission wildcard deny is the bounded deny-all form; tests can assert the exact permission map, with runtime custom-tool containment remaining version-dependent. Finalization is paused pending owner direction for multiply-mapped correction semantics and remediation of both blockers.

Implemented the user-approved review correction. Clarified v1 children criteria as exclusive delegated ownership; narrowed automatic revision eligibility to meaning-preserving duplicate criterion IDs within one child; made cross-child multiply mapping and execution-order defects terminal without explicit ownership or canonical-order signals; preserved ask-mode approval after valid correction. Enforced gb-split-reviser as language-only with exact OpenCode permission wildcard deny and no exceptions, based on official v1.1.1 permission documentation. Updated source, generated artifacts, README, compact AGENTS guidance, and regression assertions. Verification passed: focused manifest 41/41, focused Forbin templates 54/54, full suite 424/424, pnpm check, pnpm typecheck, pnpm build, and git diff --check. Durable doc-3 and doc-4 now require a bounded correction to remove their earlier multiply-map eligibility claims.

Second user-authorized Scribe correction updated and reread doc-3 and doc-4 to the exclusive-ownership, same-child-only eligibility, terminal cross-child/order, and wildcard-deny contract; Backlog autoCommit created the documentation commits under existing repository configuration. Fresh independent gb-reviewer re-review passed with no must-fix or should-fix findings and confirmed AC 1-9 finalizable. Residual non-blocking risks: orchestration remains prompt-contract enforced; wildcard deny is declared policy rather than sandbox containment and depends on compatible OpenCode behavior; restart OpenCode before relying on newly generated agent permissions. Documentation drift: none identified.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented bounded self-correction for mechanically invalid Forbin split manifests. V1 child criteria now explicitly represent exclusive delegated ownership; only meaning-preserving duplicate criterion IDs within one child are revision-eligible, while cross-child ownership and execution-order defects without explicit rules remain terminal. Added a fresh language-only split reviser with exact OpenCode wildcard-deny permissions, exact rejected-envelope and state handoff, two attempts per parent, no-progress/equivalent-failure/stale/unsafe/owner gates, deterministic replacement revalidation, preserved ask-mode approval, normal materialization continuation, and structured queue-impact reporting. Synchronized source policy, controller/reviser templates, generated artifacts, model policy/config, README, compact AGENTS guidance, doc-3, doc-4, and regression tests. Verification passed: focused manifest 41/41, focused templates 54/54, full suite 424/424, pnpm check, pnpm typecheck, pnpm build, git diff --check, and fresh independent reviewer pass. Documentation drift: none identified after authorized durable-doc synchronization. Remaining non-blocking risks: orchestration is prompt-contract enforced, wildcard deny is not sandbox containment, and OpenCode must be restarted to load generated permission changes.
<!-- SECTION:FINAL_SUMMARY:END -->
