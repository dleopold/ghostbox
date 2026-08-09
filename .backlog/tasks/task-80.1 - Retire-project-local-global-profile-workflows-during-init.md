---
id: TASK-80.1
title: Retire project-local global-profile workflows during init
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-09 21:50'
updated_date: '2026-08-09 22:22'
labels: []
dependencies: []
parent_task_id: TASK-80
ordinal: 143000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Reduce gb init to repository-specific enrollment and feature state once the managed global Ghostbox profile supplies reusable agents, commands, skills, permissions, and universal defaults. Conservatively migrate existing Ghostbox-managed project artifacts without changing unmanaged or foreign-managed files, unrelated configuration, or unrelated worktree changes.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Fresh initialization installs only repository-specific Ghostbox state and does not copy globally owned workflow artifacts or universal defaults into the project
- [x] #2 Existing project-local Ghostbox-managed workflow artifacts are retired or migrated through explicit ownership checks while unmanaged, foreign-managed, changed, and ambiguous files are preserved exactly or fail safely
- [x] #3 Migration behavior is idempotent and remains Git-root guarded
- [x] #4 Selected optional targets, including Backlog and CodeGraph, retain their repository-specific behavior and partial target selection does not cause unrelated project mutation
- [x] #5 Automated tests cover fresh repositories, legacy managed installations, unmanaged and foreign-managed collisions, partial target selections, configuration preservation, and repeated initialization
- [x] #6 Affected generated-artifact and user-facing init guidance is synchronized without broadening model-management behavior
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Replace repository-local workflow installation for tools, frontend, icculus, forbin, and scribe targets with target-scoped retirement of only Ghostbox-managed current and legacy artifacts, preserving unmanaged and foreign-managed files. 2. Keep repository-specific Context7 MCP and retired-router cleanup under tools, remove only the complete recognizable local Build/Plan task-policy signature now owned globally, and stop writing the globally owned runtime tool. 3. Stop init-time repository model-policy seeding and retire the now-obsolete --update-model-policy init flag while preserving standalone gb model behavior for TASK-80.2. 4. Update focused init/config/migration tests, remove checked-in project-local generated workflow artifacts now inherited globally, and synchronize README plus exact durable init/global-profile context. 5. Run focused init and global-profile tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check; then reconcile acceptance criteria and documentation impact.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented repository-enrollment migration slice. Workflow targets now retire only matching Ghostbox-managed local agents, commands, skills, and the runtime tool; unmanaged and foreign-managed overrides are preserved, and retirement remains target-scoped. The tools target retains repository Context7 and legacy router cleanup, removes only a complete recognizable local Build/Plan policy signature, and preserves partial/conflicting policy as ambiguous. gb init no longer seeds repository model defaults or exposes --update-model-policy; standalone gb model behavior is unchanged. Removed checked-in repository copies now inherited from the global profile and synchronized README. Coverage classification: update existing init/template/config tests and add fresh-repository, selected-target isolation, foreign-managed preservation, global-owned policy retirement, and idempotence regressions. Focused evidence passed: init 205/205, tools runtime plus global-profile 39/39, and pnpm typecheck; pnpm check has only one formatting diagnostic pending correction.

Final validation supersedes the earlier focused note. Current-path managed artifacts now require byte-identical current-template content before retirement; changed matching managed files fail before writes and remain intact, while known legacy paths retain marker-based retirement. Verification passed: pnpm vitest run test/init.test.ts (208/208); tools runtime plus global-profile tests (39/39); pnpm check; pnpm typecheck; env NODE_OPTIONS=--no-deprecation pnpm test (802/802); pnpm build; git diff --check. The unsuppressed full suite produced only the repository's known Node DEP0190 stderr warning in two agent-browser preflight assertions, so the established no-deprecation invocation supplied the trustworthy full-suite result. Documentation classifications: source-generated-sync, durable-doc-drift, and managed-agents-drift. README, removed repository-local generated artifacts, AGENTS.md, doc-1, doc-3, and doc-4 are synchronized and re-read; no durable decision drift. Recommend milestone-level /map-repo after the TASK-80 parent completes.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Converted gb init from project-local workflow installation to target-scoped repository enrollment after global-profile setup. Fresh init now retains only repository-specific Backlog, Context7, and optional CodeGraph state; current workflow copies retire only when byte-identical, changed/unmanaged/foreign-managed files are preserved or fail safely, and complete recognizable local Build/Plan policy is removed without touching ambiguous configuration. Removed obsolete --update-model-policy seeding and checked-in local workflow copies while preserving standalone gb model behavior. Verified init 208/208, tools/global-profile 39/39, full suite 802/802 with the established Node deprecation suppression, pnpm check, pnpm typecheck, pnpm build, and git diff --check. Documentation drift: README, AGENTS.md, doc-1, doc-3, and doc-4 are synchronized; no decision drift, and milestone-level /map-repo is recommended after TASK-80 completes.
<!-- SECTION:FINAL_SUMMARY:END -->
