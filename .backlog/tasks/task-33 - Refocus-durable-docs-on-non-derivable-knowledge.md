---
id: TASK-33
title: Refocus durable docs on non-derivable knowledge
status: In Progress
assignee:
  - '@claude'
created_date: '2026-07-07 04:11'
updated_date: '2026-07-07 05:55'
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
- [x] #1 Scribe's document-type list in scribe.ts becomes: core goal, decisions/rationale, glossary, risk register, invariants/non-goals; repo-map generation becomes an explicit-request-only behavior of /map-repo rather than a default doc type.
- [x] #2 In this repo, doc-2's non-derivable facts are folded into doc-3/doc-4 and doc-2 is retired through the Backlog CLI; Evidence sections in remaining docs are trimmed to entries that aid rediscovery.
- [x] #3 /map-repo dry run on this repo proposes no repo-map doc; backlog search spot-checks still surface glossary and risk content.
- [x] #4 Structural template tests updated for the new doc-type list; full suite passes.
<!-- AC:END -->



## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Carry-over from the p0+p1 code review (2026-07-07): doc-4 (glossary/risks) line ~123 attributes gb-builder/gb-tester delegation justification jointly to Icculus and Forbin guidance; after TASK-29, icculus is permission-denied from spawning builder/tester, so that sentence is stale. Fix it during this docs refocus (or fold doc-4 content updates into the pruned doc set).

Implementation (2026-07-06):
- scribe.ts document-type list refocused to core goal, decisions/rationale, glossary, risk register, invariants/non-goals; repo map is now "explicit request only". Renamed REPO_MAPPING_COVERAGE -> DURABLE_DOC_COVERAGE, updated /map-repo and /init-gb workflow text ("do not produce a repo-map doc by default"), and trimmed the evidence-citation guidance to rediscovery anchors. Regenerated .opencode/agent/scribe.md and .opencode/command/init-gb.md.
- Backlog CLI has no doc delete/archive, so doc-2 was retired via `backlog doc update` into a tombstone (retitled "Ghostbox Repo Map (Retired)", type=other, tags ghostbox,retired,repo-map) that redirects to doc-1/doc-3/doc-4. Its non-derivable facts (CLI entry flow, init-target registry, single test file) were folded into a new doc-3 "Repo Structure Is Re-Derivable" section.
- Evidence sections in doc-1/doc-3/doc-4 trimmed from exhaustive file inventories to a few rediscovery anchors plus a `backlog search` pointer.
- Fixed the stale doc-4 delegation sentence (carry-over note): gb-builder/gb-tester are now attributed to Forbin only; Icculus justifies only read-only planning workers (gb-scout/gb-librarian/gb-oracle), since TASK-29 permission-denies Icculus from spawning builder/tester.
- Updated AGENTS.md project block to drop the doc-2 reference.

AC#3 validation:
- /map-repo dry run: reasoned from the regenerated scribe.md, which lists repo map as explicit-request-only and instructs "do not produce a repo-map doc by default", so a no-arg dry run proposes only the durable non-derivable doc set (doc-1/doc-3/doc-4) and no repo-map doc. (Scribe is an opencode agent; not invocable from this CLI session, validated by template semantics.)
- Search spot-checks: `backlog search "glossary" --type document` -> doc-4 top (0.715); `backlog search "risk register" --type document` -> doc-4 top (0.047). Reworded the doc-2 tombstone so it no longer outranks doc-4 for those queries.

Verification: pnpm typecheck, pnpm check, pnpm test (113 passing) all green.
<!-- SECTION:NOTES:END -->
