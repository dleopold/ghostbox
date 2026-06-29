---
id: TASK-1
title: Scaffold Ghostbox CLI
status: Done
assignee:
  - '@opencode'
created_date: '2026-06-28 15:08'
updated_date: '2026-06-28 15:15'
labels: []
dependencies: []
ordinal: 1000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Create the initial TypeScript CLI project for gb init. The first version initializes target repositories with CodeGraph and Backlog.md using strict repo-root guards and idempotent AGENTS.md guidance.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Project has pnpm, TypeScript, tsup, tsx, Commander, Clack, Vitest, and Biome configured
- [x] #2 gb init supports positional targets codegraph and backlog, defaulting to both
- [x] #3 gb init requires the current directory to be the Git repo root unless --force is provided
- [x] #4 Selected external tools are checked before any selected init command runs
- [x] #5 CodeGraph and Backlog.md init commands match the agreed defaults
- [x] #6 Tests cover target parsing, git guard, preflight, command args, and AGENTS.md patching
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Scaffold TypeScript package infrastructure with pnpm, ESM, Node 20, tsup, tsx, Vitest, Biome, Commander, and Clack. 2. Implement gb init target selection, strict Git-root guard, command preflight, external feature runners, and semantic AGENTS.md patching. 3. Add unit tests for parsing, guards, preflight, command arguments, and managed block updates. 4. Run format, typecheck, tests, and build.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Scaffolded pnpm TypeScript CLI with Commander, Clack, tsup, tsx, Vitest, and Biome. Implemented gb init targets, Git-root guard, command preflight, external runners, and AGENTS.md managed guidance. Verification passed: pnpm test, pnpm typecheck, pnpm check, pnpm build.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Initialized Ghostbox as a pnpm TypeScript CLI and implemented gb init for codegraph/backlog targets with strict Git-root guards, command preflight, external init runners, and idempotent AGENTS.md guidance. Verified with pnpm test, pnpm typecheck, pnpm check, pnpm build, and a CLI help smoke test.
<!-- SECTION:FINAL_SUMMARY:END -->
