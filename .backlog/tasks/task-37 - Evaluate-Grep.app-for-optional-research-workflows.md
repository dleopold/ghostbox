---
id: TASK-37
title: Evaluate Grep.app and Exa for optional research workflows
status: To Do
assignee: []
created_date: '2026-07-08 18:12'
updated_date: '2026-07-08 18:42'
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
- [ ] #1 Evaluate Grep.app reliability, access model, and documented or observable usage constraints enough to decide whether Ghostbox should rely on it only as optional non-blocking research.
- [ ] #2 Evaluate Exa access modes, API-key/cost/rate-limit implications, hosted MCP behavior, and privacy expectations enough to decide whether Ghostbox should recommend or configure it only as optional non-blocking research.
- [ ] #3 Define the recommended source roles: Exa for current web search such as docs, changelogs, issues, discussions, and vendor pages; Grep.app for public GitHub implementation examples; Context7 remains preferred for official library documentation when available.
- [ ] #4 Define the recommended agent scope: likely gb-librarian and planning research workflows, not local repo scouting or required task execution.
- [ ] #5 Require citations to canonical upstream sources: GitHub or upstream permalinks for code examples, and official docs, changelogs, issues, or discussion URLs for web findings; tool results alone are not authoritative.
- [ ] #6 If adoption is recommended, identify the exact template, configuration, documentation, and test updates needed; if not, document the rationale and leave workflow behavior unchanged.
- [ ] #7 Verification includes focused template, configuration, or documentation tests if generated workflow guidance changes; otherwise the final summary explains why no code changes were required.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
User preference captured during planning: Ghostbox is currently a personal tool, so default-on optional research MCPs are acceptable if privacy/cost/failure behavior is explicit and the tools remain disableable.

Observed OMO pattern to evaluate: Exa and Grep.app are not installed locally in the default OMO-style setup. They are configured as remote MCP servers by URL. Grep.app uses a remote endpoint like https://mcp.grep.app with no OAuth. Exa uses a remote endpoint like https://mcp.exa.ai/mcp?tools=web_search_exa and may add an Authorization bearer header only when EXA_API_KEY is present. Without EXA_API_KEY, behavior depends on Exa hosted/unauthenticated remote MCP policy, quota, availability, and rate limits.

Operational direction to evaluate: default-on for personal Ghostbox may be reasonable, but scope tool access primarily through gb-librarian/research workflows, keep primary-agent prompt impact to a compact routing rule, require canonical upstream citations, avoid sending proprietary/local code snippets to external services unless explicitly approved, and provide a clear disable path.

Additional planning decision to evaluate: do not restrict Exa/Grep.app exclusively to gb-librarian. Local opencode session history showed gb-librarian has been used rarely (2 subagent sessions found), so librarian-only routing may leave the tools mostly unused.

Preferred operational model to evaluate is hybrid direct + delegated usage. Icculus may make bounded direct Exa/Grep.app lookups when current external evidence affects planning, task boundaries, provider/CLI semantics, or public implementation patterns. Forbin may make more constrained bounded direct lookups only when external dependency/API/provider/CLI behavior blocks or materially changes execution. Both should delegate to gb-librarian for multi-query research, ecosystem comparisons, public implementation surveys, or citation-heavy synthesis.

Context-bloat guardrail remains: primary agents should not paste raw search dumps into the conversation or task notes. They should use compact findings, cite canonical upstream URLs, and stop/delegate after a small search budget.
<!-- SECTION:NOTES:END -->
