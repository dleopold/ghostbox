---
id: TASK-9
title: Create durable Ghostbox repository docs
status: Done
assignee:
  - '@opencode'
created_date: '2026-07-01 00:18'
updated_date: '2026-07-01 00:25'
labels:
  - docs
  - backlog
  - steward
dependencies: []
priority: medium
ordinal: 9000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Create the initial Backlog.md durable documentation set for Ghostbox from the steward /map-repo dry-run findings. The docs should capture project purpose, init architecture, development workflows, init safety conventions, glossary terms, and known risks without turning AGENTS.md into an encyclopedia. Use gb-steward or the Backlog doc/decision CLI workflow for the actual documentation updates; do not edit .backlog markdown directly.

Context: Backlog currently has no docs or decisions. Relevant completed task history includes TASK-1 (CLI scaffold) and TASK-8 (steward repo documentation workflow). CodeGraph confirms the init path src/main.ts -> src/program.ts -> src/commands/init.ts and feature modules under src/features/.

Assumptions: create a small durable doc set rather than many narrow docs; no Backlog decisions are required unless documentation work uncovers an actual architecture decision needing approval.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Backlog docs include a project charter/core goal covering Ghostbox purpose, shipped binary gb, primary gb init command, and non-goal of making AGENTS.md encyclopedic
- [ ] #2 Backlog docs include a repository/init architecture guide covering CLI entrypoints, init targets, default target order, feature module layout, preflight behavior, and init flow
- [ ] #3 Backlog docs include development workflow and verification commands: pnpm usage, Node requirement, dev/help command, check/typecheck/test/build, focused Vitest example, and Biome formatting note
- [ ] #4 Backlog docs include init safety conventions covering Git-root guard, --force, managed templates/markers, managed AGENTS.md blocks, and structured .opencode/opencode.json patching/conflict refusal
- [ ] #5 Backlog docs include glossary and risks for Ghostbox workflow terms and known stale or fragile areas, including the README Backlog init argument mismatch and prior .opencode/package.json formatting check blocker
- [ ] #6 Documentation evidence is traceable to README.md, CONTEXT.md, AGENTS.md, src/commands/init.ts, src/features/*.ts, relevant tests, TASK-1, and TASK-8
- [ ] #7 No implementation files or .backlog markdown files are edited directly; all durable updates use backlog doc/decision CLI commands
- [ ] #8 A verification summary records backlog doc list/search evidence and any checks or commands run during documentation
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Re-run or review the steward /map-repo dry-run findings and confirm current code/docs evidence.
2. Create the core goal/project charter doc.
3. Create the repository map/init architecture doc.
4. Create the development workflows/verification doc.
5. Create the init safety/project conventions doc.
6. Create the glossary/risk register doc, splitting only if the content becomes too large.
7. Search/list Backlog docs to verify the durable documentation is discoverable and update the task with evidence.
<!-- SECTION:PLAN:END -->
