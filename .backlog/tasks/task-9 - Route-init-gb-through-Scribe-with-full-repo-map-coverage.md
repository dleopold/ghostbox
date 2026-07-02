---
id: TASK-9
title: Route /init-gb through Scribe with full repo-map coverage
status: Done
assignee:
  - '@forbin'
created_date: '2026-07-02 17:01'
updated_date: '2026-07-02 17:15'
labels: []
dependencies: []
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Route the Ghostbox-aware context refresh through Scribe instead of a separate hidden gb-init agent, while preserving /init-gb as an expanded /map-repo workflow: it must perform all /map-repo Backlog documentation duties and additionally update the compact AGENTS.md managed project guidance.

Context: /map-repo currently targets Scribe and documents core purpose, architecture/repo map, entry points, command surface, workflows, conventions, glossary, risks, verification commands, evidence, and open questions. /init-gb currently targets a separate gb-init subagent with AGENTS.md edit permission plus overlapping Backlog doc instructions. The desired model is one documentation owner: Scribe. AGENTS.md is the compact auto-loaded agent guidance file; durable details remain in Backlog docs.

Scope: update generated workflow templates and tests only; do not change implementation behavior outside Ghostbox workflow generation unless required for Scribe permissions/routing.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 /init-gb generated command routes to Scribe rather than a separate gb-init agent, or otherwise makes Scribe the authoritative executor for the workflow.
- [x] #2 /init-gb instructions explicitly state it is /map-repo plus compact AGENTS.md managed project guidance, and include every /map-repo documentation requirement: core purpose, architecture/repo map, entry points, command surface, workflows, conventions, glossary, risks, verification commands, evidence, suggested search terms, open questions, and dry-run behavior.
- [x] #3 Scribe instructions clearly permit AGENTS.md updates only for the /init-gb workflow, limited to the managed project block, while preserving the default /map-repo behavior of not updating AGENTS.md.
- [x] #4 The separate gb-init agent template is removed, retired, or made unnecessary so generated installs do not leave two divergent sources of repo-documentation instructions.
- [x] #5 Tests cover generated artifacts for /map-repo and /init-gb routing, Scribe permission/safety boundaries, AGENTS.md managed-block constraints, and shared documentation coverage to prevent future drift.
- [x] #6 Verification includes pnpm vitest run test/init.test.ts and pnpm check.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Refactor Scribe templates so one shared repo-mapping instruction block powers both /map-repo and /init-gb documentation requirements.
2. Route /init-gb to Scribe, remove the generated gb-init agent file, and retire any existing managed .opencode/agent/gb-init.md during install.
3. Update Scribe instructions to allow AGENTS.md edits only in the /init-gb workflow and only inside the Ghostbox managed project block, while preserving /map-repo docs-only behavior.
4. Update init tests to cover routing, permission/safety boundaries, AGENTS.md constraints, shared documentation coverage, and retired gb-init cleanup.
5. Run pnpm vitest run test/init.test.ts and pnpm check, then update acceptance criteria and final notes.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented Scribe-owned /init-gb workflow: removed generated gb-init agent from install, made /init-gb route to Scribe, added shared repo-mapping coverage text used by Scribe and /init-gb, limited AGENTS.md edits to /init-gb managed project block, and added retired managed gb-init cleanup. Updated tests for routing, documentation coverage, safety boundaries, and cleanup. Verification: bare pnpm was not on PATH, so ran equivalent commands through corepack: corepack pnpm vitest run test/init.test.ts (80 passed) and corepack pnpm check (passed). Also formatted .opencode/opencode.json to satisfy Biome check.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Routed /init-gb to Scribe and removed the separate generated gb-init agent path. Scribe now owns both /map-repo and /init-gb, with shared repo-map documentation coverage and /init-gb-only AGENTS.md managed project block rules. Added install cleanup for managed .opencode/agent/gb-init.md and tests covering routing, cleanup, permission/safety boundaries, documentation coverage, and dry-run guidance. Verified with corepack pnpm vitest run test/init.test.ts and corepack pnpm check.
<!-- SECTION:FINAL_SUMMARY:END -->
