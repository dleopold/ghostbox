---
id: TASK-93
title: Allow unrelated symlinks in global profile config
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-10 15:32'
updated_date: '2026-08-10 15:35'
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
- [x] #1 gb global-profile install succeeds when an unrelated node_modules/.bin symlink exists under the config root
- [x] #2 Installation and removal still refuse symlinks at the config root, managed artifact paths, manifest path, managed configuration path, or any managed-path ancestor
- [x] #3 Regression tests cover the allowed unrelated symlink and retained managed-path refusals
- [x] #4 The approved global-profile install, project migration, and final readiness probe complete successfully in this repository
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Replace whole-config recursive symlink traversal with a bounded check over the config root and the ancestors/final paths Ghostbox may read or write: the manifest, current managed artifacts, supported global configuration candidates, and any manifest-recorded historical artifact/configuration paths. 2. Add regression coverage proving unrelated node_modules/.bin symlinks are ignored while root, managed artifact, manifest, configuration, and managed ancestor symlinks still fail before writes. 3. Run focused and normal verification, rebuild/relink the CLI, rerun the exact approved global-profile install and gb init target list, then confirm gb start --json is ready and finalize TASK-93.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. This is a focused safety bug in global-profile path validation plus one test suite. The worktree is clean apart from Backlog's task-creation commit behavior; no implementation files are currently modified. Current failure is reproducible at /home/mockingbird/.config/opencode/node_modules/.bin/download-msgpackr-prebuilds before any install write.

Implemented bounded global-profile symlink validation: install/remove now inspect only the config root plus the manifest, supported configuration files, current managed artifacts, manifest-recorded artifacts/configuration, and every ancestor of those paths. Unrelated config-tree symlinks are ignored. Added regression coverage for an unrelated node_modules/.bin symlink surviving install/removal and retained refusals at root, manifest, configuration, and managed artifact ancestors. Verification passed: focused global-profile 33/33; full suite 822/822 with NODE_OPTIONS=--no-deprecation; pnpm check; pnpm typecheck; pnpm build; git diff --check. The exact approved operational sequence then succeeded: global profile installed with 27 artifacts, gb init codegraph backlog tools frontend icculus forbin scribe completed, and gb start --json returned version 1 ready=true with ready Git/profile/Backlog/Context7/CodeGraph state. Restart OpenCode remains required to load the updated global profile.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Fixed global-profile installation and removal so symlink checks remain fail-closed on every Ghostbox-managed path and ancestor without recursively rejecting unrelated OpenCode config contents. Regression coverage proves ordinary node_modules/.bin symlinks survive install/removal while root, manifest, configuration, and managed-artifact boundaries still refuse traversal. Verified focused tests 33/33, full suite 822/822, check, typecheck, build, and diff-check. Installed the 27-artifact global profile, completed full repository migration, and confirmed gb start v1 ready=true. Documentation drift: none; existing global-profile safety documentation remains accurate. Restart OpenCode to load the installed profile.
<!-- SECTION:FINAL_SUMMARY:END -->
