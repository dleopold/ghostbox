---
id: TASK-37
title: Evaluate Grep.app and Exa for optional research workflows
status: To Do
assignee: []
created_date: '2026-07-08 18:12'
updated_date: '2026-07-08 18:23'
labels:
  - research
  - workflow
  - external-tools
dependencies: []
references:
  - 'https://grep.app/'
  - 'https://github.com/exa-labs/exa-mcp-server'
  - 'https://mcp.exa.ai/mcp'
priority: medium
ordinal: 29000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Assess whether Grep.app and Exa should be recommended or configured as optional external research sources in Ghostbox planning and research workflows. The outcome should define the role split between public-code search and current-web search, authentication/cost/rate-limit/privacy expectations, source-citation standards, and whether generated workflow templates, configuration, documentation, or tests should change.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Evaluate Grep.app reliability, access model, and any documented or observable usage constraints enough to decide whether Ghostbox should rely on it only as optional non-blocking research.
- [ ] #2 Define the recommended agent scope: likely gb-librarian and planning workflows for ecosystem examples, not local repo scouting or required task execution.
- [ ] #3 Require citations to canonical GitHub or upstream URLs when Grep.app is used to discover examples.
- [ ] #4 If adoption is recommended, identify the exact template, documentation, and test updates needed; if not, document the rationale and leave workflow behavior unchanged.
- [ ] #5 Verification includes focused template or documentation tests if generated workflow guidance changes; otherwise the final summary explains why no code changes were required.
- [ ] #6 Verification includes focused template, configuration, or documentation tests if generated workflow guidance changes; otherwise the final summary explains why no code changes were required.
<!-- AC:END -->
