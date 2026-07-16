---
id: TASK-39
title: Add Scribe-managed project UI style guide contract
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-16 16:10'
updated_date: '2026-07-16 17:53'
labels:
  - frontend
  - design
  - scribe
  - docs
  - workflow
dependencies: []
priority: high
ordinal: 31000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Define a canonical, lazily created Project UI Style Guide as durable project knowledge in Backlog. Update the generated Scribe workflow so it can create and maintain that document from a structured Tela handoff while preserving Scribe ownership of documentation writes, explicit user control over material design changes, and Ghostbox managed-file safety. The style guide is user-owned project knowledge and must not be installed as a prepopulated Ghostbox-managed file. The suggested implementation approach is advisory; Forbin should validate it against the current templates and tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The workflow defines a deterministic way to discover the canonical Project UI Style Guide and creates it lazily only when a project needs durable design guidance; gb init does not create a generic or Ghostbox-managed project style guide.
- [x] #2 The documented style-guide schema covers a concise design thesis, approved direction, intended qualities and anti-goals, references, palette roles, typography, density and layout, geometry and surfaces, imagery or iconography, motion, responsive and accessibility guidance, implementation source references, exceptions, open questions, and a short change log without duplicating component APIs from code.
- [x] #3 Scribe distinguishes provisional guidance from approved guidance and distinguishes extensions, project-wide revisions, and local exceptions; project-wide revisions require explicit user approval and preserve or clearly supersede prior guidance.
- [x] #4 Scribe discovers, creates, and updates the guide through the Backlog CLI and never edits Backlog Markdown files directly.
- [x] #5 The workflow handles unavailable Backlog support gracefully by reporting that durable persistence is unavailable and returning a structured handoff rather than writing an unmanaged substitute file.
- [x] #6 Source templates and regenerated managed Scribe artifacts remain the source-of-truth pair, and existing unmanaged-file overwrite protection remains intact.
- [x] #7 Focused tests cover the Scribe style-guide contract, lazy creation expectations, generated template content, and managed-file safety; normal verification includes pnpm check, pnpm typecheck, and pnpm test.
- [x] #8 README or workflow guidance plus relevant Backlog durable docs are updated to describe style-guide ownership and lifecycle.
- [x] #9 The final summary includes a one-line documentation-drift assessment and does not instruct agents to archive completed work.
- [x] #10 The Tela-to-Scribe handoff contract includes the approved decision, rationale, status, affected screens or components, implementation source references, superseded guidance, and remaining questions, and Scribe reports the resulting document ID plus a concise update summary.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Classification: ready (bounded refinement of the existing generated Scribe contract and tests; generated-template surface means not light).

1. Keep the canonical lifecycle and schema intact while compressing duplicated Scribe instructions, clarifying provisional versus approved Tela handoffs, and retaining one authoritative result-reporting rule.
2. Restore the 230-line prompt budget and strengthen focused tests for no Backlog creation, duplicate canonical matches, provisional isolation, supersession, local exception scope, and approval semantics.
3. Remove redundant README lifecycle mentions while retaining target, safety, and Repo Documentation coverage.
4. Regenerate managed Scribe artifacts from source, run focused Scribe tests plus pnpm check, pnpm typecheck, pnpm test, and git diff --check, then update the final summary and return TASK-39 to Done.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented and focused-tested the Scribe style-guide contract in source templates and init tests. The contract now defines exact-title canonical discovery, lazy Backlog-only creation, the required schema, provisional/approved states, extension/revision/exception semantics, explicit approval for project-wide revisions, Tela handoff/result fields, unavailable-Backlog fallback, and unmanaged Scribe artifact protection. Focused verification passed: pnpm vitest run test/init.test.ts -t "scribe templates" (17 passed).

Regenerated managed Scribe artifacts with `pnpm dev -- init scribe`, which refreshed `.opencode/agent/scribe.md` and the managed Scribe block in `AGENTS.md` from source. Updated README plus durable Backlog docs doc-3 and doc-4 through the CLI with style-guide ownership, lazy lifecycle, approval/change semantics, Tela handoff, fallback behavior, and source-of-truth safety.

Final validation passed: focused Scribe template tests (17 passed), full `pnpm test` (129 passed), `pnpm typecheck`, `pnpm check`, and `git diff --check`. No build was required because CLI entrypoints, build configuration, emitted package shape, and init target/default wiring were unchanged. Final diff inspection confirmed the pre-existing `.opencode/opencode.json` modification is unrelated and excluded from TASK-39.

Applied the approved context-quality refinement: compressed the style-guide workflow, removed duplicate reporting and fallback prohibitions, clarified provisional versus approved Tela handoffs and approval evidence, restored the 230-line prompt budget, strengthened behavioral/lazy-init assertions, and removed redundant README lifecycle mentions. Focused Scribe tests passed (17).

Post-review validation passed after the context-quality refinement: generated Scribe prompt is 226 lines under the restored 230-line budget; focused Scribe tests passed (17); full `pnpm test` passed (129); `pnpm typecheck`, `pnpm check`, and `git diff --check` passed. Regenerated `.opencode/agent/scribe.md` from source and aligned doc-3/doc-4 handoff language through the Backlog CLI.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented and refined the canonical, lazily created Project UI Style Guide contract for Scribe. The final source/generated prompt pair defines exact-title Backlog discovery, complete schema, explicit provisional/approved and change-class semantics, approval evidence for approved Tela handoffs, one authoritative result-reporting rule, and a concise no-Backlog fallback without unmanaged files. Post-review cleanup removed duplicate agent and README guidance, restored the 230-line context budget (final prompt: 226 lines), and strengthened tests for lazy init, duplicate matches, approval, supersession, exception scope, and managed safety. Validation: focused Scribe tests (17), `pnpm test` (129), `pnpm typecheck`, `pnpm check`, and `git diff --check`. Documentation drift: README, managed guidance, generated Scribe artifact, doc-3, and doc-4 are aligned; no known drift remains.
<!-- SECTION:FINAL_SUMMARY:END -->
