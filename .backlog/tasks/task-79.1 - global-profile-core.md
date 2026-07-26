---
id: TASK-79.1
title: global-profile-core
status: In Progress
assignee: []
created_date: '2026-07-26 01:50'
updated_date: '2026-07-26 04:37'
labels: []
dependencies:
  - TASK-78
parent_task_id: TASK-79
ordinal: 104000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Forbin split child ID: global-profile-core
Root task ID: TASK-79
Immediate parent task ID: TASK-79
Deterministic provenance: forbin-split:v1:64b7ceb9e44f8b07372494c8d83f3ffa6c3770ce2b7cbbfd7fa09bc74431828f

Outcome: Implement the supported global-profile command, managed ownership/version metadata, complete managed agent artifacts, global-only universal defaults, exclusions, and restart guidance.

Delegated parent criteria: #1, #3, #4, #6, #8.

Scope exclusions:
- Do not change repository-specific Backlog, CodeGraph, AGENTS.md, UI-check, or project override behavior.
- Do not add model-only or promptless agents.

Verification expectations:
- Run focused global-profile command and generated-artifact tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Parent criterion #1: supported managed global profile command and universal defaults without becoming default agent.
- [x] #2 Parent criterion #3: managed ownership and version metadata for idempotent install, conservative upgrade, and safe removal.
- [x] #3 Parent criterion #4: complete prompted representative agents retain prompts, modes, visibility, permissions, and safety contracts.
- [x] #4 Parent criterion #6: repository-specific Backlog, CodeGraph, AGENTS.md, UI-check, and overrides excluded.
- [x] #5 Parent criterion #8: restart guidance after global configuration-time changes.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Validate existing global-profile ownership metadata, including exact path coverage and recorded artifact hashes, before any install write. 2. Preserve unmanaged-collision and symlink protections while refusing conservative upgrades whose recorded artifacts changed. 3. Add focused no-overwrite regression coverage and run the required verification suite.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented the global-profile install/remove command with a versioned artifact-hash ownership manifest, complete reusable agent/command/skill templates, conservative unmanaged-collision and changed-artifact refusal, and restart guidance. Added focused install/idempotence/removal coverage; verified pnpm check, pnpm typecheck, pnpm vitest run test/global-profile.test.ts, and pnpm build.

Remediation pass 1 addressed global-profile-default-path-xdg, global-profile-manifest-duplicate-paths, and global-profile-symlink-boundary in src/commands/global-profile.ts, src/program.ts, and test/global-profile.test.ts. Added XDG empty/relative, CLI help, duplicate-manifest, valid removal, and install/remove symlink-boundary coverage. Passed pnpm vitest run test/global-profile.test.ts, pnpm check, pnpm typecheck, pnpm test (486 tests), pnpm build, and git diff --check. Task remains In Progress for independent re-review.

Remediation pass 2 addressed global-profile-conservative-upgrade-hash in src/commands/global-profile.ts and test/global-profile.test.ts. Before any install write, recorded artifacts now must match their manifest SHA-256 hashes; changed marker-bearing artifacts are refused and the focused regression confirms no overwrite. Passed pnpm vitest run test/global-profile.test.ts (8/8), pnpm check, pnpm typecheck, pnpm test (487/487), pnpm build, and git diff --check. Documentation drift: no durable drift; source/test coverage is implementation-owned. Task remains In Progress for independent re-review.

Execution revalidation: inspected committed global-profile implementation and focused coverage; no additional task-owned defect found, so no source edit was needed. Passed pnpm vitest run test/global-profile.test.ts (8/8), pnpm check, pnpm typecheck, pnpm test (496/496), pnpm build, and git diff --check. Documentation drift: no durable drift; source/test coverage remains implementation-owned. Task remains In Progress for independent re-review.

Execution revalidation (current generation): inspected src/commands/global-profile.ts, src/program.ts, and test/global-profile.test.ts; no additional task-owned defect or edit was needed. Passed focused global-profile tests (8/8), pnpm check, pnpm typecheck, pnpm test (496/496), pnpm build, and git diff --check. TASK-78 remains Done. Documentation drift: no durable drift; source/test coverage is implementation-owned. Task remains In Progress for independent re-review.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Finalized managed global-profile install/remove with conservative ownership validation, complete reusable artifacts, repository-specific exclusions, and restart guidance. Passed independent review; verified focused tests (8/8), pnpm check, pnpm typecheck, pnpm test (496/496), pnpm build, and git diff --check. Documentation drift: no durable drift; source/test coverage is implementation-owned. Recommend /map-repo after the milestone.
<!-- SECTION:FINAL_SUMMARY:END -->
