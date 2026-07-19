---
id: TASK-48
title: Rename UI-check skill and consolidate browser instructions
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-18 23:12'
updated_date: '2026-07-19 00:29'
labels: []
dependencies:
  - TASK-44
references:
  - src/features/forbin.ts
  - src/features/agents.ts
  - test/init.test.ts
ordinal: 37000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Rename the managed gb-ui-debug skill to gb-ui-check so its name reflects verification, evidence collection, interaction checks, and debugging. Make the renamed skill the canonical detailed agent-browser contract, safely migrate only Ghostbox-managed legacy artifacts, preserve unmanaged user files, and reduce duplicated browser lifecycle and safety prose in always-on and agent-level guidance without weakening Forbin-loop enforcement.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Fresh Forbin installation writes the managed gb-ui-check skill and all generated agents reference that name
- [x] #2 Upgrade removes the legacy gb-ui-debug skill only when Ghostbox managed ownership is proven and preserves unmanaged or customized files
- [x] #3 The renamed skill remains the canonical detailed contract for agent-browser preflight, launch, readiness, isolation, approvals, evidence, ownership, cleanup, and result reporting
- [x] #4 AGENTS, Forbin-loop, task-runner, README, and durable workflow guidance retain only the minimum policy needed at their layer and avoid duplicating detailed skill mechanics
- [x] #5 Normal Forbin remains explicitly opt-in while the loop retains warranted, not-warranted, and explicitly-skipped decisions plus required-check finalization and dependency-stop semantics
- [x] #6 No Playwright MCP or agent-browser MCP default is reintroduced and Context7 plus unrelated OpenCode configuration remain unchanged
- [x] #7 Tests cover fresh installation, managed legacy removal, unmanaged legacy preservation, regenerated artifacts, renamed references, instruction-size regression, and idempotence
- [x] #8 Focused tests and normal check, typecheck, test, and build verification pass
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Rename the source template and installed path to gb-ui-check, install the new managed skill before removing only the managed legacy gb-ui-debug artifact, and update all current generated agent/frontend/planner references. 2. Consolidate detailed agent-browser lifecycle, isolation, approval, evidence, ownership, and cleanup mechanics in gb-ui-check; keep only trigger, enforcement, terminal-state, and pointer text in Forbin, loop, runner, AGENTS, README, and durable docs. 3. Update focused init/template tests for fresh install, managed legacy removal, unmanaged legacy preservation, idempotence, renamed references, generated artifacts, and instruction-size/duplication regression. 4. Regenerate managed repository artifacts and update doc-1, doc-3, and doc-4 through the Backlog CLI without rewriting historical task records. 5. Run focused tests plus pnpm check, typecheck, test, and build; request blocker-focused review because generated workflow and safety contracts changed, then finalize.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented the gb-ui-check rename and managed migration: fresh installs write the new skill before managed-only retirement of gb-ui-debug; unmanaged legacy content is preserved. Consolidated detailed agent-browser mechanics in the lazy skill and shortened Forbin-loop, runner, AGENTS, README, frontend/planner, and durable doc guidance. Test disposition: update/add focused install, migration, idempotence, renamed-reference, enforcement, and prompt-duplication/size assertions. Regenerated frontend/icculus/forbin artifacts. Focused template tests passed (51 passed). Direct UI decision: not-warranted; workflow templates/docs/tests only, browser not launched.

Final validation passed: focused template/install suite 51 passed; pnpm test 155 passed; pnpm check, pnpm typecheck, pnpm build, and git diff --check passed. Blocker-focused gb-reviewer review passed with no findings and confirmed all generated source/artifact pairs match, current old-name references are migration/history-only, and all acceptance criteria are met. Documentation drift: none; doc-1, doc-3, and doc-4 now use compact gb-ui-check ownership guidance.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Renamed the managed direct-check skill to gb-ui-check, added managed-only legacy retirement with unmanaged preservation, and regenerated all current agent/skill artifacts. Consolidated detailed agent-browser lifecycle and safety mechanics in the lazy skill while shortening AGENTS, loop, runner, README, frontend/planner, and durable docs without weakening opt-in, tri-state, finalization, or dependency-stop semantics. Verified with 51 focused tests, 155 full tests, Biome, TypeScript, build, diff hygiene, document/reference searches, source/artifact comparison, and a passing blocker-focused review.
<!-- SECTION:FINAL_SUMMARY:END -->
