---
id: TASK-78
title: Keep shared AGENTS.md guidance portable
status: To Do
assignee: []
created_date: '2026-07-25 05:02'
labels: []
dependencies: []
ordinal: 92000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Ghostbox initialization no longer injects Backlog, Forbin, or Scribe operational policy into the shared root AGENTS.md. Scribe retains bounded ownership of a portable, repo-native project-guidance block, while specialized Ghostbox artifacts remain self-contained. Preserve the repository invariant that unmanaged and foreign-managed content is user-owned. Relevant current surfaces include src/features/agents.ts, src/features/scribe.ts, test/init.test.ts, README.md, AGENTS.md, and generated .opencode artifacts. Existing unrelated worktree changes must be preserved.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 New initialization does not add Ghostbox Backlog, Forbin, or Scribe operational blocks to root AGENTS.md
- [ ] #2 Rerunning initialization removes only exact retired Ghostbox-managed operational blocks while preserving unmanaged and foreign-managed content exactly
- [ ] #3 Scribe may inspect the complete AGENTS.md for context but can modify only the explicitly marked portable project-guidance block
- [ ] #4 Ambiguous, duplicated, or malformed ownership markers fail safely with a diagnostic rather than triggering whole-file reconstruction
- [ ] #5 The portable project block remains repo-native and its Ghostbox markers serve only as bounded ownership metadata
- [ ] #6 Specialized Ghostbox agents, commands, and skills remain self-contained, and no gb instructions command is introduced by this task
- [ ] #7 Initialization is idempotent after migration
- [ ] #8 Automated tests cover new files, mixed human and foreign-managed content, exact managed-block migration, malformed ownership markers, and repeated initialization
- [ ] #9 README, affected generated artifacts, and durable workflow context are reconciled with the portable AGENTS.md contract
- [ ] #10 Finalization includes a one-line documentation-drift note and recommends milestone-level /map-repo when appropriate
<!-- AC:END -->
