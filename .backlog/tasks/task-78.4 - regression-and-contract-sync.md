---
id: TASK-78.4
title: regression-and-contract-sync
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-25 15:09'
updated_date: '2026-07-25 16:33'
labels: []
dependencies:
  - TASK-78.1
  - TASK-78.2
  - TASK-78.3
parent_task_id: TASK-78
ordinal: 99000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Split manifest lineage: rootTaskId=TASK-78; immediateParentTaskId=TASK-78; splitDepth=1; manifestChildId=regression-and-contract-sync. Outcome: Add integrated regression coverage and synchronize README, generated artifacts, and durable workflow context with the portable whole-file AGENTS.md contract, including idempotence and final drift guidance. Exclusive parent criteria: 9, 10, 11, 12. Scope exclusions: Do not redesign the previously implemented init, map-repo, or finalization behaviors. Do not create unrelated Backlog tasks or documents. Verification: Run focused init/template tests. Run pnpm check. Run pnpm typecheck. Run pnpm test. Run pnpm build. Run git diff --check.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Repeated initialization and repeated /map-repo reconciliation against unchanged evidence are idempotent
- [x] #2 Automated tests cover absent and existing files, mixed human and foreign-managed content, retired managed-block migration, verified stale or duplicate guidance, unresolved contradictions, bounded automatic handoffs, and repeated reconciliation
- [x] #3 README, affected generated artifacts, and durable workflow context are reconciled with the shared whole-file AGENTS.md contract
- [x] #4 Finalization includes a one-line documentation-drift note and recommends milestone-level /map-repo when appropriate
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Bind a corrected exact documentation-required proposal to the unchanged verified implementation generation and fresh task, dependency, doc-1/doc-3/doc-4, and AGENTS.md baselines. 2. Obtain independent review of the aggregate implementation evidence and exact proposal; resolve only bounded documentation-proposal issues without changing source or tests. 3. Dispatch one fresh bounded Scribe handoff for doc-1, doc-3, doc-4, and AGENTS.md, then re-read every output. 4. Follow task-finalization guidance, verify criteria #1-#4 against implementation, review, documentation, and validation evidence, record the final drift note, and move TASK-78.4 to Done.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Integrated portable AGENTS.md contract coverage and synchronized README plus managed Scribe/Forbin/task-runner/map-repo artifacts. Added repeatable evidence-bound reconciliation assertions covering preservation, stale/duplicate/contradictory guidance, unresolved ownership, idempotent no-op behavior, and outcome reporting. Focused verification: pnpm vitest run test/init.test.ts (202 passed); known checked-in .opencode/agent/forbin.md synchronization failure is resolved. Coverage classification: update — existing init/template integration tests are the correct regression boundary for generated workflow contracts.

Full verification passed after one transient signal-cleanup retry: pnpm check; pnpm typecheck; pnpm test (419 passed); pnpm build; git diff --check. Fresh rereads confirm TASK-78.1/.2/.3 are Done. Durable baseline establishes task-local durable-doc-drift (doc-1/doc-3/doc-4 stale managed-block wording) and managed-agents-drift (root AGENTS.md retains retired project/backlog/forbin/scribe blocks); source/generated sync is complete. Proposed bounded final-phase outputs will update only those exact stale facts and retire only those exact root markers while preserving project content.

Remediation pass 1 addressed finding task-78.4-duplicate-retired-block-idempotence only. src/features/agents.ts now globally unwraps every selected retired project wrapper and repeatedly removes every selected retired operational block; test/init.test.ts covers duplicate project/backlog/forbin/scribe blocks and a byte-identical second init. Passed: focused duplicate regression; pnpm vitest run test/init.test.ts (202 passed); pnpm check; pnpm typecheck; pnpm test (419 passed); pnpm build; git diff --check. Coverage classification: update — the existing managed-block integration test is the precise regression boundary. Remaining risk: independent re-review must validate all prior task criteria and preserved integrated source/generated/README changes.

Final effective generation adds duplicate legacy steward coverage, so every selected retired operational block type plus duplicate project wrappers is exercised. Final rerun passed: focused duplicate regression (1/1); pnpm vitest run test/init.test.ts (202/202); pnpm check; pnpm typecheck; pnpm test (419/419); pnpm build; git diff --check.

Final validation: independent review passed with no findings; duplicate retirement regression 1/1, test/init.test.ts 202/202, pnpm check, pnpm typecheck, pnpm test 419/419, pnpm build, and git diff --check passed. One bounded Scribe handoff updated and reread doc-1, doc-3, doc-4, and AGENTS.md exactly as approved. Documentation drift: no remaining task-local durable drift after synchronization. Recommend milestone-level /map-repo after parent TASK-78 completes.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Completed integrated portable AGENTS.md regression and contract synchronization: initialization retires every exact duplicate operational block idempotently while preserving project and foreign content; explicit /map-repo and bounded finalization contracts are covered; README and generated workflow artifacts are synchronized; and doc-1, doc-3, doc-4, and AGENTS.md were updated through one reviewed bounded Scribe handoff. Independent review passed with no findings. Verified by duplicate regression 1/1, init tests 202/202, full tests 419/419, pnpm check, pnpm typecheck, pnpm build, and git diff --check. Documentation drift: no remaining task-local durable drift; recommend milestone-level /map-repo after TASK-78 completes.
<!-- SECTION:FINAL_SUMMARY:END -->
