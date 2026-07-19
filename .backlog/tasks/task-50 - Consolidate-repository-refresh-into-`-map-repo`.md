---
id: TASK-50
title: Consolidate repository refresh into `/map-repo`
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-19 02:17'
updated_date: '2026-07-19 04:03'
labels: []
dependencies: []
ordinal: 39000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Remove the redundant `/init-gb` workflow and make `/map-repo` the single Scribe-owned repository context refresh. By default it should reconcile durable Backlog documentation and update the compact Ghostbox-managed project block in `AGENTS.md` only when evidence shows a change is needed. This intentionally supersedes the command split established by TASK-9 while preserving managed-file safety, opencode vanilla `/init`, and the policy that re-derivable architecture/repo-map docs are generated only on explicit request.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 `gb init scribe` installs Scribe and `/map-repo` without installing `/init-gb`, and removes an existing Ghostbox-managed `.opencode/command/init-gb.md` while preserving an unmanaged file at that path.
- [x] #2 A normal `/map-repo` run reconciles the durable non-derivable Backlog doc set and updates only the `<!-- ghostbox:start project -->` through `<!-- ghostbox:end project -->` block in `AGENTS.md` when needed, preserving all surrounding user and Ghostbox operational content.
- [x] #3 `/map-repo dry run` and `dry-run` report proposed Backlog and managed `AGENTS.md` changes without writing files, docs, decisions, or tasks.
- [x] #4 Scribe guidance no longer contains `/init-gb`-only permissions or workflow branches, and continues to generate a repo-map or architecture document only when explicitly requested.
- [x] #5 Generated `.opencode` artifacts, README guidance, managed project guidance, and relevant durable Backlog docs consistently describe `/map-repo` as the single context-refresh command and preserve opencode vanilla `/init`.
- [x] #6 Tests cover command installation, managed legacy cleanup, unmanaged-file preservation, Scribe routing and safety boundaries, normal and dry-run semantics, and generated guidance without stale `/init-gb` behavior.
- [x] #7 Verification passes focused init/template tests, `pnpm check`, `pnpm typecheck`, `pnpm test`, and `pnpm build`.
- [x] #8 Finalization includes a one-line documentation-drift note and follows Backlog finalization expectations; do not archive completed work.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Consolidate Scribe around map-repo: stop installing init-gb, retire only the managed legacy command, and move durable-doc plus compact managed AGENTS refresh semantics into normal map-repo while preserving explicit-only repo maps and vanilla /init. 2. Regenerate Scribe artifacts and integrate README, managed project guidance, and durable docs with the single-command contract. 3. Add and update installation/template tests for managed cleanup, unmanaged preservation, normal and dry-run behavior, routing, safety, and stale wording. 4. Run focused tests and full check, typecheck, test, build, and diff hygiene. Test disposition: update and add because installer migration and merged command semantics require explicit regression defense.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Parallel wave and fan-in complete: Scribe now installs only /map-repo, retires a legacy /init-gb command only when managed ownership is proven, preserves unmanaged files and vanilla /init, and merges durable-doc plus evidence-gated managed AGENTS project-block refresh into normal map-repo. Dry-run modes write nothing and repo-map/architecture output remains explicit-request-only. Regenerated Scribe artifacts and updated README, AGENTS, doc-1, doc-3, and doc-4. Test disposition: update/add installer, managed/unmanaged migration, routing, dry-run, AGENTS boundary, idempotence, and stale-wording assertions; focused Forbin/Scribe tests passed 55.

Final validation: focused init/template workflow tests passed 68; full pnpm test passed 163; pnpm check, pnpm typecheck, pnpm build, and git diff --check passed. Tests objectively cover map-repo-only installation, managed legacy removal, unmanaged preservation, vanilla /init safety, merged AGENTS/dry-run semantics, explicit-only repo maps, and generated parity/idempotence. Direct UI decision: not-warranted; documentation workflow templates have no browser behavior. Documentation drift: none identified after updating README, AGENTS, doc-1, doc-3, and doc-4.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Consolidated Scribe repository refresh into /map-repo: init no longer installs /init-gb, managed legacy commands are removed safely, unmanaged files and opencode vanilla /init remain preserved, and normal/dry-run guidance now covers durable docs plus evidence-gated managed AGENTS project-block updates while keeping repo maps explicit-only. Regenerated artifacts and aligned README, AGENTS, doc-1, doc-3, and doc-4. Verified with 68 focused tests, 163 full tests, check, typecheck, build, and diff hygiene. Documentation drift: none identified.
<!-- SECTION:FINAL_SUMMARY:END -->
