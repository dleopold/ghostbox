---
id: TASK-27
title: Remove primary forbin and icculus command shims
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-05 05:21'
updated_date: '2026-07-05 14:27'
labels:
  - workflow
  - opencode
  - forbin
  - icculus
dependencies: []
references:
  - TASK-23
documentation:
  - doc-3
  - doc-4
modified_files:
  - src/features/forbin.ts
  - src/features/icculus.ts
  - test/init.test.ts
  - README.md
  - AGENTS.md
  - .opencode/command/forbin.md
  - .opencode/command/icculus.md
priority: high
ordinal: 19000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Ghostbox users should rely on the selectable primary forbin and icculus agents directly instead of the /forbin and /icculus slash-command shims, while keeping /interrogate for deeper planning interviews and preserving special command-mediated subagent workflows. Update the generated init workflow so Ghostbox stops installing the primary-agent command shims and safely removes only Ghostbox-managed stale command files in existing initialized repositories.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The forbin init target no longer generates .opencode/command/forbin.md, while preserving the primary forbin agent, worker agents, /forbin-loop, /commit, /commit-push, and gb-ui-debug behavior.
- [x] #2 The icculus init target no longer generates .opencode/command/icculus.md, while preserving the primary icculus agent and the /interrogate command.
- [x] #3 gb init removes existing .opencode/command/forbin.md and .opencode/command/icculus.md only when each file contains its expected Ghostbox managed marker, leaves missing files alone, and refuses or preserves unmanaged user-created files.
- [x] #4 Command subtask metadata remains intentional: /forbin-loop keeps subtask: false, /commit and /commit-push keep subtask: true, and /interrogate has no subtask override.
- [x] #5 README.md, AGENTS.md managed/project guidance, and template assertions describe direct forbin/icculus agent usage instead of /forbin and /icculus command usage.
- [x] #6 Tests cover removal of managed stale command shims, preservation of unmanaged files, continued installation of /interrogate and special subagent commands, and unchanged primary-agent/worker-agent generation.
- [x] #7 Verification includes focused icculus/forbin template tests plus pnpm check, pnpm typecheck, pnpm test, and pnpm build.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Preflight: ready. Scope is bounded to the icculus/forbin init installers, managed-template cleanup utility, README/AGENTS guidance, installed managed artifacts, and init template tests. Executable plan:
1. Ask gb-scout for a read-only blast-radius check covering obsolete /forbin and /icculus command shims, generated artifact source-of-truth, and relevant tests.
2. Add a managed stale-template removal path that deletes obsolete command files only when they contain the expected Ghostbox managed marker, leaves missing files alone, and preserves unmanaged files.
3. Remove .opencode/command/forbin.md and .opencode/command/icculus.md from forbin/icculus installers while preserving primary agents, /forbin-loop, /commit, /commit-push, /interrogate, workers, and gb-ui-debug.
4. Update tests for install outputs, managed cleanup, unmanaged preservation, command subtask metadata, and direct-agent guidance.
5. Update README.md, AGENTS.md project guidance/source guidance, and regenerate installed managed artifacts in this repo.
6. Run focused icculus/forbin template tests, pnpm check, pnpm typecheck, pnpm test, and pnpm build; then perform Scribe assessment and finalization.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Planning context: user reported trouble using /forbin and /icculus and wants to rely on agents directly, while keeping /interrogate. Context7 opencode docs indicate command agent targets that are subagents run as subtasks by default and subtask: false disables that behavior; therefore subtask overrides should remain only on special command-mediated subagent workflows, not primary-agent shims. Adjacent TASK-23 covers /forbin-loop hidden-controller behavior and should be preserved rather than reopened by this task.

Preflight classification: ready. Reviewed TASK-27, TASK-23, doc-3/doc-4, README/AGENTS guidance, CodeGraph output, and relevant src/features/test sections. The change is bounded to generated init workflow templates, obsolete managed command cleanup, and template/docs assertions; no split or blocker identified before implementation.

Implemented primary command-shim removal. Added removeManagedTemplate to src/lib/managed-template.ts; installIcculus/installForbin no longer write .opencode/command/icculus.md or .opencode/command/forbin.md and remove only stale files containing the matching managed marker, preserving unmanaged files. Updated source templates/guidance, README, AGENTS.md, tests, and regenerated current repo .opencode artifacts. Initial pnpm command was unavailable, so verification uses corepack pnpm; two attempted pnpm-dev invocations with an extra -- treated --force as a target, then corepack pnpm dev init --force icculus forbin succeeded.

Verification so far: focused template tests passed with corepack pnpm vitest run test/init.test.ts -t "icculus templates|forbin templates" (53 passed, 83 skipped); corepack pnpm check passed after formatting fixes; corepack pnpm typecheck passed; corepack pnpm test passed (136 tests); corepack pnpm build passed. Scribe read-only assessment recommends updating doc-3 Forbin/Icculus workflow sections and doc-4 forbin/icculus glossary entries to remove /forbin and /icculus shim language; no decision record needed. No Backlog doc writes performed without explicit approval.

Durable docs updated with explicit approval: doc-2 repo map, doc-3 workflows/conventions, and doc-4 glossary/risks now describe direct primary icculus/forbin agent usage, preserved /interrogate and special command-mediated workflows, and managed stale shim removal. No decision record was created because Scribe assessment found this was docs alignment rather than a durable architecture decision.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Removed generated primary /forbin and /icculus command shims in favor of direct primary agent selection. Added managed-marker-only stale shim cleanup, preserved /interrogate, /forbin-loop, /commit, /commit-push, primary agents, workers, and gb-ui-debug, updated README/AGENTS/template assertions, regenerated installed artifacts, and refreshed doc-2/doc-3/doc-4 with approval. Verified with corepack pnpm vitest run test/init.test.ts -t "icculus templates|forbin templates", corepack pnpm check, corepack pnpm typecheck, corepack pnpm test, and corepack pnpm build.
<!-- SECTION:FINAL_SUMMARY:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Before finalizing, Scribe assesses whether durable Backlog workflow/glossary docs should be updated; write docs or decisions only with explicit approval.
<!-- DOD:END -->
