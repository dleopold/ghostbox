---
id: TASK-93
title: Allow unrelated symlinks in global profile config
status: To Do
assignee: []
created_date: '2026-08-10 15:32'
labels: []
dependencies: []
priority: high
type: bug
ordinal: 146000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Global profile installation currently traverses the entire OpenCode config directory and refuses ordinary unrelated symlinks such as node_modules/.bin entries. Limit symlink safety checks to Ghostbox-managed artifacts, manifest/configuration paths, and their ancestors so normal unmanaged package symlinks do not block installation while managed-path traversal remains fail-closed.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 gb global-profile install succeeds when an unrelated node_modules/.bin symlink exists under the config root
- [ ] #2 Installation and removal still refuse symlinks at the config root, managed artifact paths, manifest path, managed configuration path, or any managed-path ancestor
- [ ] #3 Regression tests cover the allowed unrelated symlink and retained managed-path refusals
- [ ] #4 The approved global-profile install, project migration, and final readiness probe complete successfully in this repository
<!-- AC:END -->
