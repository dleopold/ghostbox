---
id: TASK-78
title: Keep shared AGENTS.md guidance portable
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-25 05:02'
updated_date: '2026-07-25 17:16'
labels: []
dependencies: []
ordinal: 92000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Ghostbox initialization no longer injects Backlog, Forbin, or Scribe operational policy into the shared root AGENTS.md. AGENTS.md becomes one portable, repo-native collaboration document rather than a Ghostbox-owned project block. During an explicit /map-repo workflow, Scribe may create or reconcile the complete file using verified repository and Backlog evidence, following the native OpenCode /init model while applying the distinction between compact auto-loaded guidance and durable Backlog context. Automatic task-finalization handoffs remain narrowly scoped. Preserve foreign-managed ownership and existing unrelated worktree changes.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 New initialization does not add Ghostbox Backlog, Forbin, or Scribe operational blocks to root AGENTS.md
- [x] #2 Rerunning initialization removes only exact retired Ghostbox-managed operational blocks and safely migrates useful repo-native content from the former managed project block into the shared document
- [x] #3 An explicitly invoked /map-repo may create or reconcile the complete AGENTS.md rather than being limited to a Ghostbox managed project block
- [x] #4 Whole-file reconciliation preserves verified current human-authored guidance, preserves foreign-managed sections exactly, and changes or removes existing guidance only when repository or durable-context evidence shows it is stale, duplicated, contradictory, or misplaced
- [x] #5 Scribe reports material removals, policy changes, unresolved contradictions, and content it declined to reconcile; ambiguous ownership or unresolved owner decisions fail safely rather than being silently resolved
- [x] #6 Automatic task-finalization Scribe handoffs may make only the exact bounded factual AGENTS.md update authorized by the current handoff and cannot perform unrelated whole-file cleanup or restructuring
- [x] #7 AGENTS.md remains concise, operational, and repo-native, while detailed rationale, glossary, risks, decisions, and other durable non-boot context remain in Backlog documents or decisions
- [x] #8 Ghostbox markers are not required for ordinary project guidance, Ghostbox workflow references are omitted unless they are actual product concepts, and no gb instructions command is introduced by this task
- [x] #9 Repeated initialization and repeated /map-repo reconciliation against unchanged evidence are idempotent
- [x] #10 Automated tests cover absent and existing files, mixed human and foreign-managed content, retired managed-block migration, verified stale or duplicate guidance, unresolved contradictions, bounded automatic handoffs, and repeated reconciliation
- [x] #11 README, affected generated artifacts, and durable workflow context are reconciled with the shared whole-file AGENTS.md contract
- [x] #12 Finalization includes a one-line documentation-drift note and recommends milestone-level /map-repo when appropriate
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Correct the stale integrated assertion so root AGENTS.md is required to omit compact Forbin worker-result guidance. 2. Run the focused init/template suite and full check, typecheck, test, build, and diff verification. 3. Reconcile all parent criteria against completed child evidence, classify documentation impact, and finalize TASK-78 if verification passes.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Corrected the stale parent regression assertion: root AGENTS.md must omit compact Forbin worker-result operational guidance, matching criterion #8 and the retired-block implementation. Coverage classification: update. Focused verification passed: pnpm vitest run test/init.test.ts (202/202).

Parent final validation passed after the regression correction: pnpm vitest run test/init.test.ts (202/202), pnpm check, pnpm typecheck, pnpm test (419/419), pnpm build, and git diff --check. All four child tasks remain Done and collectively evidence parent criteria #1-#12. Documentation drift: no remaining durable drift; source/generated contract coverage is implementation-owned. Recommend milestone-level /map-repo after TASK-78 completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Finalized portable shared AGENTS.md guidance across initialization retirement, explicit /map-repo whole-file reconciliation, bounded finalization handoffs, integrated regressions, generated artifacts, README, and durable context. Corrected the stale parent assertion so root AGENTS.md must omit compact Forbin operational guidance. Verified with init tests 202/202, full tests 419/419, pnpm check, pnpm typecheck, pnpm build, and git diff --check. Documentation drift: none remaining; recommend milestone-level /map-repo.
<!-- SECTION:FINAL_SUMMARY:END -->
