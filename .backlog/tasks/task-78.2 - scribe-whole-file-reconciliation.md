---
id: TASK-78.2
title: scribe-whole-file-reconciliation
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-25 15:08'
updated_date: '2026-07-25 15:33'
labels: []
dependencies: []
parent_task_id: TASK-78
ordinal: 97000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Split manifest lineage: rootTaskId=TASK-78; immediateParentTaskId=TASK-78; splitDepth=1; manifestChildId=scribe-whole-file-reconciliation. Outcome: Make explicit map-repo reconcile portable whole-file AGENTS.md guidance using verified evidence, preserving human and foreign-managed content and safely reporting unresolved ownership or contradictions. Exclusive parent criteria: 3, 4, 5, 7, 8. Scope exclusions: Do not restore init-installed operational blocks. Do not alter automatic finalization handoff bounds. Do not update README or durable workflow documentation. Verification: Run focused Scribe/map-repo template and safety tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 An explicitly invoked /map-repo may create or reconcile the complete AGENTS.md rather than being limited to a Ghostbox managed project block
- [x] #2 Whole-file reconciliation preserves verified current human-authored guidance, preserves foreign-managed sections exactly, and changes or removes existing guidance only when repository or durable-context evidence shows it is stale, duplicated, contradictory, or misplaced
- [x] #3 Scribe reports material removals, policy changes, unresolved contradictions, and content it declined to reconcile; ambiguous ownership or unresolved owner decisions fail safely rather than being silently resolved
- [x] #4 AGENTS.md remains concise, operational, and repo-native, while detailed rationale, glossary, risks, decisions, and other durable non-boot context remain in Backlog documents or decisions
- [x] #5 Ghostbox markers are not required for ordinary project guidance, Ghostbox workflow references are omitted unless they are actual product concepts, and no gb instructions command is introduced by this task
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Inspect the current Scribe and /map-repo templates plus existing contract tests, preserving TASK-78.1 work. 2. Replace managed-project-block-only AGENTS guidance with explicit, evidence-bound whole-file reconciliation while leaving bounded finalization safeguards unchanged. 3. Add focused template assertions for preservation, ambiguity reporting, concise repo-native guidance, idempotence, and no forbidden operational instructions. 4. Run focused Scribe/init tests and static checks; record evidence.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented evidence-bound complete AGENTS.md reconciliation in the Scribe /map-repo template, preserving verified human and exact foreign-managed content, limiting changes to evidenced stale/duplicate/contradictory/misplaced guidance, failing safely on ambiguity, and requiring outcome reporting. Added focused template contract assertions. Verified: pnpm vitest run test/init.test.ts (200 passed); pnpm check; pnpm typecheck; git diff --check.

Coverage classification: update — extended existing Scribe template contract tests because this changes generated workflow guidance; full test/init.test.ts verifies the new assertions alongside preserved TASK-78.1 initialization behavior.

Remediation attempt 1: resolved map-repo-explicit-invocation-not-propagated by making the generated command prompt explicitly identify itself as an invocation of /map-repo, with a focused assertion. Changed: src/features/scribe.ts; test/init.test.ts. Verified: pnpm vitest run test/init.test.ts (200 passed); pnpm check; pnpm typecheck; git diff --check. Risk: requires independent re-review; no UI check requested.

Final validation: fresh passed re-review with no findings; pnpm vitest run test/init.test.ts (200 passed), pnpm check, pnpm typecheck, and git diff --check passed. Documentation drift: no durable drift; recommend /map-repo at the next milestone.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented evidence-bound /map-repo whole-file AGENTS.md reconciliation. Fresh re-review passed without findings; verified by 200 focused init tests, pnpm check, pnpm typecheck, and git diff --check. Documentation drift: no durable drift; recommend /map-repo at the next milestone.
<!-- SECTION:FINAL_SUMMARY:END -->
