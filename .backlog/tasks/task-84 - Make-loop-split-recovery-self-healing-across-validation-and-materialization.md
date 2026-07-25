---
id: TASK-84
title: Make loop split recovery self-healing across validation and materialization
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-25 19:02'
updated_date: '2026-07-25 19:38'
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
- [x] #1 Every split-lifecycle failure is reported with a machine-readable issue code and one explicit disposition: controller-fixable, split-reviser-fixable, owner-required, or terminal.
- [x] #2 Materialization freshness checks consider only the parent, lineage, prerequisites, generated children, and downstream dependency barriers relevant to the split; unrelated active tasks cannot invalidate an otherwise current split.
- [x] #3 Stable relevant-state evidence or digests distinguish meaningful task or dependency drift from unrelated queue activity, and changed relevant state remains fail-closed.
- [x] #4 When no writes occurred and relevant state is unchanged, controller transport omissions, incomplete snapshots, and other deterministic preflight defects can be repaired and retried once without depending on worker-chosen terminal wording.
- [x] #5 The split reviser can receive exact rejected manifests and validator issue evidence for bounded proposal repairs, replacements are fully revalidated, and equivalent failures, no progress, ambiguity, scope expansion, or exhausted attempts stop safely.
- [x] #6 A materialization attempt is consumed only at the write boundary; pre-write failures do not consume write authorization, while partial, mismatched, or conflicting writes are never silently retried.
- [x] #7 Generated children have deterministic split provenance or an equivalent idempotent identity that allows exact inspection and safe continuation after known materialization state without duplicating tasks.
- [x] #8 Regression coverage reproduces the TASK-79 failure with unrelated active TASK-37 and TASK-58, no-write envelope correction, bounded proposal revision, stale relevant state, partial-write refusal, repeated failure, and successful queue continuation.
- [x] #9 Source policy, controller and worker templates, generated artifacts, README, compact guidance, and durable workflow and risk context consistently document the corrected self-healing boundary.
- [x] #10 Focused tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass; finalization records remaining non-healable cases and a one-line documentation-drift assessment.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Preflight: ready (non-light). The defect is broad but coherent within the existing loop split policy, pure support-command evaluators, managed Forbin templates, generated artifacts, and their focused regressions; execute serially in one context. 1. Define a versioned split-lifecycle preflight/evaluation contract with machine-readable issue codes and controller-fixable, split-reviser-fixable, owner-required, or terminal dispositions; bind freshness to canonical relevant parent/lineage/prerequisite/generated-child/downstream-barrier evidence rather than all active tasks. 2. Implement deterministic relevant-state digesting, one no-write controller repair, bounded reviser routing with exact rejected manifest/validator evidence and progress checks, write-boundary attempt consumption, and deterministic child provenance/idempotent inspection while retaining stale-state, ambiguity, safety, partial-write, conflict, and exhausted-budget stops. 3. Wire the pure evaluator into gb loop support commands and update manifest/recovery policy guidance without introducing Backlog I/O or hidden write authority. 4. Update controller, split-reviser, and task-runner source templates plus focused lifecycle/manifest/init regressions covering TASK-79 with unrelated TASK-37/TASK-58, successful correction/continuation, stale relevant state, bounded revision, partial writes, repeated failures, and known materialization continuation. 5. Regenerate managed Forbin artifacts; synchronize README, compact AGENTS guidance, and established durable doc-3/doc-4 facts through the required bounded documentation handoff. 6. Run focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check; obtain blocker-focused review if required before finalization.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented the core self-healing split lifecycle. Added a pure versioned gb loop evaluate-split-lifecycle helper with stable relevant-state digests excluding unrelated active tasks, machine issue codes and controller-fixable/split-reviser-fixable/owner-required/terminal dispositions, one deterministic no-write controller repair, exact bounded revision evidence and replacement revalidation, semantic/owner/safety/no-progress/equivalent/exhaustion gates, write-boundary authorization consumption, partial/conflict/mismatch refusal, and deterministic child provenance for known-state continuation. Manifest validation now emits disposition-enriched issues. Updated recovery policy, CLI wiring, controller/reviser/materializer templates, README, generated Forbin artifacts, and focused regressions including TASK-79 with unrelated TASK-37/TASK-58. Test disposition: add a dedicated lifecycle suite and update manifest/recovery/template suites because a new executable support contract and generated workflow behavior are introduced. Focused verification passes: 290 tests, pnpm check, pnpm typecheck, and git diff --check.

Final-phase documentation handoff completed and was independently reread: doc-3 now records the executable relevant-only split lifecycle; doc-4 adds evaluator/digest/disposition/write-boundary/provenance glossary and non-healable risks; AGENTS.md has one compact workflow bullet. Backlog's configured document workflow left these durable outputs current. Final verification: focused 290/290, pnpm check, pnpm typecheck, full pnpm test 459/459, pnpm build, and git diff --check pass. One concurrent full-suite run transiently missed the existing SIGTERM cleanup fixture marker while focused tests and build were running in parallel; the exact focused test then passed 1/1 and a serial full-suite rerun passed 459/459, with no TASK-84 source change needed. Documentation classification is now no-durable-drift after source/generated sync and the bounded doc-3/doc-4/AGENTS handoff.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented an executable, versioned split-lifecycle recovery gate and synchronized the complete Forbin contract. Manifest and lifecycle failures now expose stable issue codes with controller-fixable, split-reviser-fixable, owner-required, or terminal dispositions; freshness hashes only parent/lineage/prerequisite/generated-child/downstream-barrier state, so unrelated TASK-37/TASK-58 activity cannot stale TASK-79. Added one unchanged no-write controller repair, exact bounded reviser evidence and replacement revalidation, write-boundary attempt consumption, hard refusal after partial/conflicting/mismatched writes, and deterministic child provenance for exact known-state continuation without duplicates. Synchronized policy, CLI, controller/reviser/materializer templates, managed artifacts, README, AGENTS.md, doc-3, and doc-4. Verified with focused tests 290/290, pnpm check, pnpm typecheck, serial full suite 459/459, pnpm build, and git diff --check. Remaining non-healable cases are relevant-state drift, semantic ambiguity, owner decisions, unsafe or expanded scope, malformed/equivalent/no-progress/exhausted revision evidence, and partial/conflicting/mismatched or provenance-inconsistent writes. Documentation drift: none remains after source/generated synchronization and the bounded doc-3/doc-4/AGENTS handoff.
<!-- SECTION:FINAL_SUMMARY:END -->
