---
id: TASK-3
title: Add forbin agent set and MCP tools init
status: Done
assignee:
  - '@opencode'
created_date: '2026-06-28 22:18'
updated_date: '2026-06-28 22:29'
labels: []
dependencies: []
modified_files:
  - AGENTS.md
  - CONTEXT.md
  - README.md
  - src/commands/init.ts
  - src/features/agents.ts
  - src/features/forbin.ts
  - src/features/icculus.ts
  - src/features/tools.ts
  - src/lib/managed-template.ts
  - src/program.ts
  - test/init.test.ts
ordinal: 3000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Extend gb init so Ghostbox can install the forbin execution orchestrator, gb-* worker agents, an opt-in UI debugging skill, and default opencode MCP tool configuration for Playwright and Context7.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 gb init defaults include codegraph, backlog, tools, icculus, and forbin in a stable order
- [x] #2 The tools target safely creates or updates .opencode/opencode.json with managed Playwright and Context7 MCP entries while preserving unrelated config
- [x] #3 The forbin target installs managed forbin command/agent templates, gb-* worker agents, and an opt-in gb-ui-debug skill without overwriting unmanaged files
- [x] #4 README and glossary document the new targets and workflow roles
- [x] #5 Tests cover target parsing, template installation safeguards, config patching, and selected init behavior
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add reusable managed template and opencode config patching helpers. 2. Implement tools init target for Playwright and Context7 MCP entries. 3. Implement forbin, gb-* worker agent, command, and gb-ui-debug skill templates. 4. Wire new targets into gb init defaults, CLI help, AGENTS guidance, README, and glossary. 5. Add tests and run test, typecheck, check, and build.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented tools target with conservative .opencode/opencode.json MCP patching for Playwright and Context7. Implemented forbin target with orchestrator command/agent, gb-* worker agents, and gb-ui-debug skill templates using managed overwrite guards. Updated init defaults, CLI help, AGENTS guidance, README, glossary, and tests. Verification passed: corepack pnpm format, corepack pnpm test, corepack pnpm typecheck, corepack pnpm check, corepack pnpm build, codegraph sync.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added Ghostbox tools and forbin init targets. Defaults now install codegraph, backlog, tools, icculus, and forbin; tools manages Playwright/Context7 MCP entries conservatively; forbin installs orchestrator, worker agents, and opt-in UI debug skill templates. Documentation and tests were updated, and the full pnpm verification pipeline passed.
<!-- SECTION:FINAL_SUMMARY:END -->
