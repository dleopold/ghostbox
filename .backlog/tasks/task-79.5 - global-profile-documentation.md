---
id: TASK-79.5
title: global-profile-documentation
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 01:50'
updated_date: '2026-08-09 20:48'
labels: []
dependencies:
  - TASK-78
  - TASK-79.4
parent_task_id: TASK-79
ordinal: 108000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Forbin split child ID: global-profile-documentation
Root task ID: TASK-79
Immediate parent task ID: TASK-79
Deterministic provenance: forbin-split:v1:1a421cff1491d22953b30fdff6f0048a2fcab39c118f58d4c20936da5562085c

Outcome: Document the established global-profile ownership, precedence, migration, restart, documentation-drift, and milestone /map-repo contracts in README and durable workflow context.

Delegated parent criteria: #10, #11.

Scope exclusions:
- Do not make new product or ownership decisions.
- Do not modify generated workflow source unless required by an already-established source/generated sync.

Verification expectations:
- Verify README and named durable-context updates against implemented behavior.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Parent criterion #10: README and durable workflow context document ownership, precedence, migration, and restart contracts.
- [x] #2 Parent criterion #11: finalization includes documentation-drift note and milestone /map-repo recommendation.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add a focused README global-profile section documenting supported install/diagnose/remove commands, managed ownership, repository precedence, migration/upgrade/removal safety, global exclusions, and restart/runtime-environment requirements. 2. Verify README statements against src/commands/global-profile.ts, CLI wiring, and focused global-profile tests; add documentation regression assertions only if existing behavior checks do not adequately defend the contract. 3. After implementation verification, classify durable drift and dispatch one bounded Scribe handoff for doc-3 and doc-4 to curate the established global-profile plus runtime-identity and future-run supersession contracts. 4. Re-read all outputs, run focused and normal checks, reconcile both acceptance criteria, and finalize with the required documentation-drift note and milestone /map-repo recommendation.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Established upstream runtime-identity contract for documentation: the managed gb_loop_runtime OpenCode custom tool returns version 1 with serverBaseUrl from credential-free GB_OPENCODE_SERVER_URL and parentSessionId from the active OpenCode tool context. Prompt Forbin no longer asks users to transcribe either value and must not infer identity from processes, session inventories, prior runs, or model context. Missing, malformed, or mismatched tool evidence remains fail-closed. Document one-time environment configuration and the required OpenCode restart; synchronize doc-3/doc-4 during this task's existing durable workflow-context scope.

Established upstream future-run-only supersession contract for documentation: after read-only predecessor inspection, an owner may authorize one fresh successor by naming exactly `supersede <run-id> at journal digest <digest>` in the current instruction. The v1 fresh request may then carry exactly one matching `runRelationships` entry with relation `supersedes`. Missing, malformed, multiple, self, stale, mismatched, inferred, or non-supersedes evidence blocks before successor creation. The successor never retries or mutates the predecessor, excludes only that exact current predecessor from overlap evaluation, and retains it unless the successor completes terminal Done and reconciled. Synchronize doc-3/doc-4 within this task existing durable workflow-context scope.

Task-size preflight: ready; bounded documentation-only child with established behavior and no new product decisions. Added README global-profile usage and contract guidance covering ownership metadata, precedence, incremental migration, conservative upgrade/removal, repository-specific exclusions, explicit invocation, runtime environment, and restart requirements. Coverage classification: none—existing focused behavioral tests adequately defend the documented contract; no brittle prose assertions added. Initial verification passed: global-profile tests 27/27, pnpm check, pnpm typecheck, and git diff --check.

Final validation: re-read README.md, doc-3, and doc-4 after the bounded Scribe handoff and confirmed they match implemented global-profile ownership, precedence, migration, removal/upgrade, restart, runtime-identity, and supersession behavior. Focused global-profile tests passed 27/27; pnpm check, pnpm typecheck, pnpm build, and git diff --check passed. Unsuppressed pnpm test exposed only the known Node DEP0190 stderr issue in two agent-browser preflight assertions; the established env NODE_OPTIONS=--no-deprecation pnpm test run passed all 798/798 tests. Documentation drift: README and durable doc-3/doc-4 drift resolved; no durable decision or AGENTS.md drift remains. Recommend milestone-level /map-repo after the TASK-79 global-profile sequence completes.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Documented the established global Ghostbox profile contract in README, doc-3, and doc-4: supported lifecycle commands, versioned ownership, project-over-global precedence, incremental migration, conservative upgrade/removal, repository exclusions, explicit invocation, restart/runtime identity, and exact future-run supersession boundaries. Verified the durable outputs against implementation and focused tests; global-profile tests passed 27/27, full tests passed 798/798 with the established Node deprecation suppression, and check, typecheck, build, and diff validation passed. Documentation drift: resolved; recommend milestone-level /map-repo after TASK-79 completes.
<!-- SECTION:FINAL_SUMMARY:END -->
