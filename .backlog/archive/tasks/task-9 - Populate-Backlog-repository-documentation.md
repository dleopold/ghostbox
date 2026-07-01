---
id: TASK-9
title: Populate Backlog repository documentation
status: To Do
assignee:
  - '@opencode'
created_date: '2026-06-30 23:36'
labels:
  - docs
  - backlog
  - steward
dependencies: []
references:
  - README.md
  - CONTEXT.md
  - AGENTS.md
  - package.json
  - test/init.test.ts
priority: medium
ordinal: 9000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Use the gb-steward dry-run findings to create durable Backlog docs for Ghostbox repository knowledge. Capture core purpose, architecture, command surface, workflows, conventions, glossary, risks, and verification commands so future agents can consult Backlog docs instead of expanding AGENTS.md. Assumptions: this is documentation-only work; candidate decisions from the dry run should remain proposals unless the owner explicitly approves recording them as decisions; code is authoritative where README or older docs drift.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Backlog docs exist for project charter, repository map/command surface, development and verification workflows, init safety/template conventions, glossary, and risk register.
- [ ] #2 Docs cite concrete evidence paths such as README.md, CONTEXT.md, AGENTS.md, package.json, test/init.test.ts, and relevant src/** files where useful.
- [ ] #3 Docs record known stale/open areas, including README drift around backlog --agent-instructions and CodeGraph-reported test coverage gaps, without changing implementation files.
- [ ] #4 Any Backlog decisions are omitted unless explicitly approved, or recorded only after approval using backlog decision commands.
- [ ] #5 Verification evidence includes backlog doc list --plain plus targeted backlog search results for key terms such as gb init targets, init safety, managed template, workflow agents, and verification commands.
- [ ] #6 No .backlog markdown files are edited directly; all durable updates use backlog doc or backlog decision CLI commands.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Re-run or review the gb-steward dry-run evidence and current code/docs. 2. Create the six proposed Backlog docs with concise durable content. 3. Decide whether candidate decisions require owner approval before creation. 4. Verify docs are discoverable with backlog doc list and targeted backlog search commands.
<!-- SECTION:PLAN:END -->
