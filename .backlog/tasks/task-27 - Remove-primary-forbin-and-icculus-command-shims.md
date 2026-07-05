---
id: TASK-27
title: Remove primary forbin and icculus command shims
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-05 05:21'
updated_date: '2026-07-05 05:24'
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
- [ ] #1 The forbin init target no longer generates .opencode/command/forbin.md, while preserving the primary forbin agent, worker agents, /forbin-loop, /commit, /commit-push, and gb-ui-debug behavior.
- [ ] #2 The icculus init target no longer generates .opencode/command/icculus.md, while preserving the primary icculus agent and the /interrogate command.
- [ ] #3 gb init removes existing .opencode/command/forbin.md and .opencode/command/icculus.md only when each file contains its expected Ghostbox managed marker, leaves missing files alone, and refuses or preserves unmanaged user-created files.
- [ ] #4 Command subtask metadata remains intentional: /forbin-loop keeps subtask: false, /commit and /commit-push keep subtask: true, and /interrogate has no subtask override.
- [ ] #5 README.md, AGENTS.md managed/project guidance, and template assertions describe direct forbin/icculus agent usage instead of /forbin and /icculus command usage.
- [ ] #6 Tests cover removal of managed stale command shims, preservation of unmanaged files, continued installation of /interrogate and special subagent commands, and unchanged primary-agent/worker-agent generation.
- [ ] #7 Verification includes focused icculus/forbin template tests plus pnpm check, pnpm typecheck, pnpm test, and pnpm build.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Inspect current forbin/icculus template installation paths and managed-template utilities.
2. Update src/features/forbin.ts and src/features/icculus.ts so /forbin and /icculus are no longer generated, /interrogate remains installed, and managed stale command files are safely removed only when owned by Ghostbox.
3. Preserve /forbin-loop, /commit, /commit-push, and /interrogate command frontmatter semantics exactly as intended.
4. Update test/init.test.ts for install behavior, cleanup safety, and subtask metadata assertions.
5. Update README.md and AGENTS.md guidance; ask Scribe during finalization whether durable Backlog docs doc-3/doc-4 should be refreshed.
6. Run focused and full verification, then finalize the Backlog task with validation notes and terminal status.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Planning context: user reported trouble using /forbin and /icculus and wants to rely on agents directly, while keeping /interrogate. Context7 opencode docs indicate command agent targets that are subagents run as subtasks by default and subtask: false disables that behavior; therefore subtask overrides should remain only on special command-mediated subagent workflows, not primary-agent shims. Adjacent TASK-23 covers /forbin-loop hidden-controller behavior and should be preserved rather than reopened by this task.
<!-- SECTION:NOTES:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Before finalizing, Scribe assesses whether durable Backlog workflow/glossary docs should be updated; write docs or decisions only with explicit approval.
<!-- DOD:END -->
