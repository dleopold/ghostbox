---
id: TASK-60
title: Audit and align Backlog write permissions across Ghostbox agents
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-20 21:45'
updated_date: '2026-07-20 22:12'
labels:
  - permissions
  - backlog
  - agents
  - init
dependencies: []
references:
  - TASK-54
  - TASK-57
  - src/features/permissions.ts
  - src/features/icculus.ts
  - src/features/scribe.ts
  - src/features/forbin.ts
  - src/features/frontend.ts
  - src/features/tools.ts
  - .opencode/agent
  - test/init.test.ts
priority: high
type: bug
ordinal: 49000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Audit every managed Ghostbox agent and command path that can read, write, or delegate durable Backlog work, then align effective OpenCode permissions with workflow ownership. Authorized writers must not encounter a second runtime ask or deny after the workflow obtains required owner approval: Icculus owns task planning writes; Scribe owns document and decision writes; Forbin and gb-task-runner own assigned-task lifecycle, validated split materialization, and the existing Direct UI Check configuration document path. Icculus, Forbin, and Tela may hand approved durable-context work to Scribe without a separate delegation prompt. The loop controller, tactical/read-only roles, and unrelated execution workers remain non-writers. Keep external-directory access ask-gated because it is a separate workspace boundary, and keep destructive, administrative, interactive, and unknown Backlog mutation surfaces denied. Include fresh-repository generation and restart behavior so the reported Scribe initialization prompt is either reproduced and fixed or correctly attributed.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A version-aware audit inventories Backlog mutation-capable command families, aliases, interactive surfaces, and every generated Ghostbox role, and records a testable writer/non-writer permission matrix.
- [x] #2 Icculus can run direct non-interactive backlog task create and backlog task edit commands with explicit arguments under allow after workflow-required owner approval, while its other Backlog writes remain denied.
- [x] #3 Scribe can run its documented direct in-repository backlog doc create/update and backlog decision create/update commands under allow, including from freshly generated Scribe agent configuration in a newly initialized repository.
- [x] #4 Main Forbin and gb-task-runner can perform their documented task lifecycle and validated split-materialization writes under allow; their existing Direct UI Check document persistence path remains usable without a runtime Backlog-write prompt.
- [x] #5 Approved Scribe delegation from Icculus, main Forbin, and Tela is allowed without a second OpenCode task-permission prompt, while roles without an explicit Scribe handoff contract do not gain that delegation capability.
- [x] #6 The gb-forbin-loop controller, reviewer, scout, librarian, oracle, builder, tester, Tela, commit roles, and other non-writer roles cannot directly mutate Backlog despite any broader execution fallback; appropriate Backlog reads remain available.
- [x] #7 Task archive/complete, milestone mutation, backlog init/config/cleanup, doctor repair, instruction updates, completion installation, export, browser/TUI write surfaces, MCP mutation paths, and unknown future Backlog write verbs remain denied unless a separately approved workflow explicitly owns them.
- [x] #8 External-directory access remains ask-gated and guidance distinguishes that workspace-boundary prompt from Backlog-write authorization; generated-agent changes document that OpenCode must restart before new permissions take effect.
- [x] #9 Permission rules use effective last-match-wins ordering, direct top-level command shapes, and one mutation per command; tests cover exact and argument-bearing allows, aliases and malformed or wrapped forms, cross-role denials, generated artifact synchronization, and fresh-repository installation.
- [x] #10 Verification passes focused permission and init-template tests, pnpm check, pnpm typecheck, pnpm test, and pnpm build.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Before finalization, record validation evidence and include a one-line documentation-drift assessment in the final summary; note that OpenCode must restart to load regenerated agent permissions.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Audit Backlog CLI v1.48.0 mutation families and generated role ownership, then encode ordered direct-command writer allowlists over the execution fallback. 2. Apply role-specific task-delegation and Bash permissions in managed template sources without widening non-writer access. 3. Add matrix, ordering, malformed/wrapped-form, and fresh-install regression coverage; run focused and full verification.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Audited Backlog CLI v1.48.0 command families. Test disposition: update existing init-template coverage with a parser-faithful writer/non-writer matrix, direct-argument, alias, wrapped-command, and fresh-Scribe-install assertions. Regenerated managed frontend, Icculus, Forbin, and Scribe artifacts. Validation passed: focused pnpm vitest run test/init.test.ts (168/168), pnpm check, pnpm typecheck, pnpm test (201/201), pnpm build, and git diff --check.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Aligned generated Backlog permissions to role ownership: direct argument-bearing writer allows for Icculus, Scribe, Forbin, and gb-task-runner; allowed Scribe handoffs only from Icculus, Forbin, and Tela; and ordered denials for all other Backlog mutations. Regenerated managed agent artifacts and verified focused init templates (168/168), pnpm check, pnpm typecheck, pnpm test (201/201), pnpm build, and git diff --check. Documentation drift: permission/workflow guidance changed; recommend /map-repo after the milestone. Restart OpenCode to load regenerated agent permissions.
<!-- SECTION:FINAL_SUMMARY:END -->
