---
id: TASK-93
title: Allow unrelated symlinks in global profile config
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-10 15:32'
updated_date: '2026-08-10 15:32'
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

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Replace whole-config recursive symlink traversal with a bounded check over the config root and the ancestors/final paths Ghostbox may read or write: the manifest, current managed artifacts, supported global configuration candidates, and any manifest-recorded historical artifact/configuration paths. 2. Add regression coverage proving unrelated node_modules/.bin symlinks are ignored while root, managed artifact, manifest, configuration, and managed ancestor symlinks still fail before writes. 3. Run focused and normal verification, rebuild/relink the CLI, rerun the exact approved global-profile install and gb init target list, then confirm gb start --json is ready and finalize TASK-93.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. This is a focused safety bug in global-profile path validation plus one test suite. The worktree is clean apart from Backlog's task-creation commit behavior; no implementation files are currently modified. Current failure is reproducible at /home/mockingbird/.config/opencode/node_modules/.bin/download-msgpackr-prebuilds before any install write.
<!-- SECTION:NOTES:END -->
