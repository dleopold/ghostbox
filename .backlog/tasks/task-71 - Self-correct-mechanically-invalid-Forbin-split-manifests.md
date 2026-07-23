---
id: TASK-71
title: Self-correct mechanically invalid Forbin split manifests
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-23 17:38'
updated_date: '2026-07-23 22:22'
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
- [ ] #8 Tests cover automatic correction of multiply mapped criteria, successful continuation, malformed and repeated replacements, no-progress and retry exhaustion, stale queue or task state, non-eligible failures, zero implementation and Backlog writes before authorization, and downstream stop or continuation behavior.
- [ ] #9 Canonical policy sources, controller and worker templates, generated artifacts, CLI and README guidance, compact AGENTS guidance, and relevant durable workflow or risk documentation remain synchronized; focused tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Final summary records retry eligibility, attempt limits, terminal safeguards, verification evidence, and a one-line documentation-drift assessment.
<!-- DOD:END -->
