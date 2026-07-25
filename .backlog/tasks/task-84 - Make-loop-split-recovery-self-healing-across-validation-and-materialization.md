---
id: TASK-84
title: Make loop split recovery self-healing across validation and materialization
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-25 19:02'
updated_date: '2026-07-25 19:13'
labels:
  - forbin
  - loop
  - split
  - recovery
dependencies:
  - TASK-82
references:
  - TASK-71
  - TASK-75
  - TASK-82
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - src/commands/forbin-manifest.ts
  - test/forbin-manifest.test.ts
  - test/init.test.ts
priority: high
type: bug
ordinal: 102000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Correct the brittle Forbin split lifecycle exposed while executing TASK-79 after TASK-82 was finalized. A structurally valid split reached materialization, but a controller snapshot that omitted unrelated active TASK-37 and TASK-58 caused a no-write terminal stop; exact worker-selected status wording then prevented bounded recovery. Make split proposal validation, handoff assembly, state preflight, revision, and materialization recover mechanically safe defects without restarting the queue, while preserving fail-closed handling for semantic ambiguity, owner decisions, unsafe scope, conflicting or partial writes, stale relevant state, and exhausted budgets. The original TASK-79 -> TASK-80 -> TASK-81 queue remains unchanged and resumes only after this corrective task is Done and separately authorized.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Every split-lifecycle failure is reported with a machine-readable issue code and one explicit disposition: controller-fixable, split-reviser-fixable, owner-required, or terminal.
- [ ] #2 Materialization freshness checks consider only the parent, lineage, prerequisites, generated children, and downstream dependency barriers relevant to the split; unrelated active tasks cannot invalidate an otherwise current split.
- [ ] #3 Stable relevant-state evidence or digests distinguish meaningful task or dependency drift from unrelated queue activity, and changed relevant state remains fail-closed.
- [ ] #4 When no writes occurred and relevant state is unchanged, controller transport omissions, incomplete snapshots, and other deterministic preflight defects can be repaired and retried once without depending on worker-chosen terminal wording.
- [ ] #5 The split reviser can receive exact rejected manifests and validator issue evidence for bounded proposal repairs, replacements are fully revalidated, and equivalent failures, no progress, ambiguity, scope expansion, or exhausted attempts stop safely.
- [ ] #6 A materialization attempt is consumed only at the write boundary; pre-write failures do not consume write authorization, while partial, mismatched, or conflicting writes are never silently retried.
- [ ] #7 Generated children have deterministic split provenance or an equivalent idempotent identity that allows exact inspection and safe continuation after known materialization state without duplicating tasks.
- [ ] #8 Regression coverage reproduces the TASK-79 failure with unrelated active TASK-37 and TASK-58, no-write envelope correction, bounded proposal revision, stale relevant state, partial-write refusal, repeated failure, and successful queue continuation.
- [ ] #9 Source policy, controller and worker templates, generated artifacts, README, compact guidance, and durable workflow and risk context consistently document the corrected self-healing boundary.
- [ ] #10 Focused tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass; finalization records remaining non-healable cases and a one-line documentation-drift assessment.
<!-- AC:END -->
