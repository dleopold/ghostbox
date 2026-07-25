---
id: TASK-78.3
title: bounded-finalization-agents-update
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-25 15:09'
updated_date: '2026-07-25 15:50'
labels: []
dependencies: []
parent_task_id: TASK-78
ordinal: 98000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Split manifest lineage: rootTaskId=TASK-78; immediateParentTaskId=TASK-78; splitDepth=1; manifestChildId=bounded-finalization-agents-update. Outcome: Constrain automatic task-finalization Scribe handoffs to the exact authorized factual AGENTS.md update without whole-file cleanup or restructuring. Exclusive parent criterion: 6. Scope exclusions: Do not implement normal explicit map-repo reconciliation. Do not change init migration behavior. Do not update README or durable workflow documentation. Verification: Run focused Forbin/Scribe finalization-boundary tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Automatic task-finalization Scribe handoffs may make only the exact bounded factual AGENTS.md update authorized by the current handoff and cannot perform unrelated whole-file cleanup or restructuring
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Correct only the finalization sender and managed-agents-drift/deferral wording to require the exact bounded AGENTS.md requestedOutputs update while retaining managed-agents-drift and /map-repo behavior. 2. Add focused sender/receiver agreement assertions. 3. Run the named Vitest, typecheck, check, and diff validation; record remediation evidence for re-review.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Constrained final-phase Scribe handoffs to the exact AGENTS.md update named in requestedOutputs; automatic task-finalization handoffs now reject inexact factual scope and explicitly cannot invoke map-repo-style reconciliation, cleanup, restructuring, or unrelated edits. Added focused template contract coverage. Verification: pnpm vitest run test/init.test.ts (201 passed); pnpm typecheck; pnpm check; git diff --check. Coverage classification: update — extended existing generated Scribe-template contracts because this changes a finalization safety boundary.

Remediation attempt 1 addressed task-78.3-finalization-sender-managed-block-conflict in src/features/forbin.ts, src/features/forbin-policy.ts, and test/init.test.ts. The loop sender now matches Scribe's exact bounded AGENTS.md requestedOutputs/factual-update/no-reconciliation contract; managed-agents-drift and deferral wording retain the identifier while requiring that bounded output. Verification: targeted sender/receiver Vitest passed; pnpm typecheck, pnpm check, and git diff --check passed. Full pnpm vitest run test/init.test.ts: 200 passed, 1 pre-existing failure from checked-in .opencode template synchronization with unrelated src/features/agents.ts and src/features/scribe.ts changes; not modified by this remediation. Coverage: update — extended the existing finalization-boundary test to compare sender and receiver. Documentation classification refreshed: source-generated-sync implementation-owned; no durable drift or documentation-required proposal.

Finalization validation: focused boundary Vitest passed (1/1); pnpm typecheck, pnpm check, and git diff --check passed. Re-review passed with no findings. Full test/init.test.ts remains deferred: 200 passed and 1 generated-template synchronization failure first reporting stale .opencode/agent/forbin.md; TASK-78.4 owns artifact synchronization and full-suite resolution. Documentation drift: no durable drift; source/generated sync is implementation-owned. Recommend milestone-level /map-repo after TASK-78 completes.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Finalized bounded automatic AGENTS.md handoff guardrails. Focused boundary test, typecheck, Biome check, and diff check passed; TASK-78.4 owns the known generated-template/full-suite synchronization failure. No durable documentation drift; recommend /map-repo at the TASK-78 milestone.
<!-- SECTION:FINAL_SUMMARY:END -->
