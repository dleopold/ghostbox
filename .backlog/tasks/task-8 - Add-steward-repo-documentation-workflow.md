---
id: TASK-8
title: Add steward repo documentation workflow
status: Done
assignee:
  - '@opencode'
created_date: '2026-06-30 19:23'
updated_date: '2026-06-30 19:29'
labels:
  - opencode
  - backlog
  - docs
dependencies: []
modified_files:
  - src/commands/init.ts
  - src/features/agents.ts
  - src/features/steward.ts
  - src/program.ts
  - test/init.test.ts
  - README.md
  - CONTEXT.md
priority: medium
ordinal: 8000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Install a Ghostbox steward workflow that curates durable repository knowledge in Backlog docs and decisions. The workflow should document repository structure, architecture, goals, conventions, and planning critiques without turning AGENTS.md into the project encyclopedia.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 gb init supports a steward target and includes it in the default target set
- [x] #2 The steward target installs managed opencode templates for gb-steward, /map-repo, /grill-docs, and /project-charter
- [x] #3 Steward templates require Backlog CLI document/decision operations and forbid direct .backlog markdown edits
- [x] #4 README and CONTEXT describe the steward workflow and commands
- [x] #5 Relevant init tests cover steward target parsing and managed template installation
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add a steward feature module that installs managed gb-steward and command templates. 2. Wire steward into init target parsing, defaults, and agent guidance. 3. Update init tests for target parsing and template installation. 4. Update README and CONTEXT to explain the repo documentation workflow. 5. Run available tests/typecheck/build checks and finalize acceptance criteria.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented steward as a default init target with managed gb-steward, /map-repo, /grill-docs, and /project-charter templates. Verification: npm test passed (47 tests); npm run typecheck passed; npx biome check on changed source/test files passed. Full npm run check is blocked by pre-existing .opencode/package.json formatting outside this task.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added the steward repo documentation workflow. gb init now recognizes steward by default, installs managed Backlog-native documentation templates, patches AGENTS.md guidance, and documents the workflow in README/CONTEXT with tests covering parsing, installation, safeguards, and init behavior.
<!-- SECTION:FINAL_SUMMARY:END -->
