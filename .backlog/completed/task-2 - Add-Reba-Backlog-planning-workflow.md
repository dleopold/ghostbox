---
id: TASK-2
title: Add Reba Backlog planning workflow
status: Done
assignee:
  - '@opencode'
created_date: '2026-06-28 15:32'
updated_date: '2026-06-28 15:36'
labels: []
dependencies: []
ordinal: 2000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Install a custom opencode workflow named Reba. Reba is a planning-focused agent and /reba command that can formalize substantial work into Backlog.md tasks while normal plan/build agents remain conservative about creating or editing backlog tasks.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 gb init installs Reba by default along with codegraph and backlog
- [x] #2 gb init reba installs .opencode/agent/reba.md and .opencode/command/reba.md
- [x] #3 Reba templates are managed idempotently and do not overwrite unmanaged existing files
- [x] #4 Reba agent can use the backlog CLI for task planning but must not edit implementation files
- [x] #5 AGENTS.md guidance tells normal agents to suggest Reba for significant planning instead of writing backlog tasks by default
- [x] #6 Tests cover Reba target parsing, default selection, template installation, and unmanaged file protection
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add a reba init target to the existing feature registry and include it in default gb init targets. 2. Implement managed template writing for .opencode/agent/reba.md and .opencode/command/reba.md with protection for unmanaged existing files. 3. Extend AGENTS.md guidance to describe normal-agent Backlog restraint and Reba escalation. 4. Add tests for target parsing, template installation/idempotency, unmanaged collision behavior, and AGENTS guidance. 5. Run format, typecheck, tests, and build.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented Reba as a default gb init target. Added managed opencode agent and command templates with frontmatter-first layout, safe unmanaged-file protection, and tests. Installed Reba into this repo with node dist/main.js init reba. Verification passed: pnpm test, pnpm typecheck, pnpm check, pnpm build.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added Reba as a default Ghostbox init target and installed a managed opencode agent plus /reba command for Backlog.md planning. Reba can use the backlog CLI to create planning tasks, cannot edit implementation files, and normal agents are guided to suggest Reba for substantial planning. Verified with pnpm test, typecheck, check, build, and dogfooded node dist/main.js init reba.
<!-- SECTION:FINAL_SUMMARY:END -->
