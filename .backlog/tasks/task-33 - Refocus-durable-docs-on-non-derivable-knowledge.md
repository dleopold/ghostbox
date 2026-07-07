---
id: TASK-33
title: Refocus durable docs on non-derivable knowledge
status: In Progress
assignee:
  - '@claude'
created_date: '2026-07-07 04:11'
updated_date: '2026-07-07 05:44'
labels:
  - docs
  - scribe
dependencies:
  - TASK-28
references:
  - 'https://claude.ai/code/artifact/6d37f841-cdd5-4e60-8a7d-864c0282ac77'
priority: medium
ordinal: 25000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Phase P5 of the 2026-07-06 workflow review plan (decision D4). Durable Backlog docs should record what code cannot show: decisions and rationale, glossary, risk register, invariants, non-goals. Repo maps are re-derivable on demand and go stale expensively. Suggested branch: workflow/p5-docs-refocus.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Scribe's document-type list in scribe.ts becomes: core goal, decisions/rationale, glossary, risk register, invariants/non-goals; repo-map generation becomes an explicit-request-only behavior of /map-repo rather than a default doc type.
- [ ] #2 In this repo, doc-2's non-derivable facts are folded into doc-3/doc-4 and doc-2 is retired through the Backlog CLI; Evidence sections in remaining docs are trimmed to entries that aid rediscovery.
- [ ] #3 /map-repo dry run on this repo proposes no repo-map doc; backlog search spot-checks still surface glossary and risk content.
- [ ] #4 Structural template tests updated for the new doc-type list; full suite passes.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Carry-over from the p0+p1 code review (2026-07-07): doc-4 (glossary/risks) line ~123 attributes gb-builder/gb-tester delegation justification jointly to Icculus and Forbin guidance; after TASK-29, icculus is permission-denied from spawning builder/tester, so that sentence is stale. Fix it during this docs refocus (or fold doc-4 content updates into the pruned doc set).
<!-- SECTION:NOTES:END -->
