---
id: TASK-24
title: Consolidate Backlog agent guidance and doc-view commands
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-04 18:37'
updated_date: '2026-07-04 18:54'
labels:
  - agents
  - backlog
  - cleanup
dependencies: []
references:
  - src/features/agents.ts
  - src/features/icculus.ts
  - src/features/forbin.ts
  - src/features/scribe.ts
  - test/init.test.ts
  - AGENTS.md
modified_files:
  - src/features/backlog-guidance.ts
  - src/features/agents.ts
  - src/features/icculus.ts
  - src/features/forbin.ts
  - src/features/scribe.ts
  - test/init.test.ts
  - AGENTS.md
  - .opencode/agent/forbin.md
  - .opencode/agent/icculus.md
  - .opencode/agent/scribe.md
  - .opencode/agent/gb-builder.md
  - .opencode/agent/gb-tester.md
  - .opencode/agent/gb-scout.md
  - .opencode/agent/gb-librarian.md
  - .opencode/agent/gb-oracle.md
  - .opencode/agent/gb-reviewer.md
priority: high
ordinal: 16000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Consolidate duplicated Ghostbox Backlog instruction snippets so generated agents consistently use agent-readable Backlog CLI commands, especially `backlog doc view <doc-id> --plain`. The current guidance is split across `src/features/agents.ts`, `src/features/icculus.ts`, `src/features/forbin.ts`, and `src/features/scribe.ts`, which allowed Scribe to drift from Icculus, Forbin, AGENTS.md, and generated worker agents. Prefer a shared source module for common Backlog context lookup and command-hygiene text, while keeping role-specific planning, execution, and documentation policy local to each agent.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Common Backlog read guidance is centralized in a shared source location and reused by agent templates where practical, rather than duplicated independently across Icculus, Forbin, Scribe, and generic AGENTS guidance.
- [x] #2 All generated and source guidance that tells agents how to read Backlog docs uses `backlog doc view <doc-id> --plain`.
- [x] #3 Stale guidance implying `backlog doc view` lacks `--plain`, or telling agents to use plain-less `backlog doc view <doc-id>` for captured doc reads, is removed from source templates, installed managed artifacts, and template tests.
- [x] #4 Role-specific guidance remains local: Icculus keeps planning/task-creation policy, Forbin keeps task-execution policy, and Scribe keeps documentation/decision creation policy.
- [x] #5 Template tests assert the shared Backlog context lookup includes document search, decision search, doc list, doc view with `--plain`, task view with `--plain`, raw `.backlog/` read-only fallback, and no raw markdown edits.
- [x] #6 A repository-wide search confirms no stale `backlog doc view <doc-id>` guidance remains except as part of `backlog doc view <doc-id> --plain`.
- [x] #7 Focused verification passes with `corepack pnpm vitest run test/init.test.ts -t "backlog|icculus|forbin|scribe|agent guidance"` or a justified narrower command covering the changed templates.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Task-size preflight: ready. The task is bounded to Ghostbox generated instruction templates, AGENTS guidance, and matching template tests.

Implementation plan:
1. Add a shared Backlog guidance source module for common context lookup and command-hygiene text, including `backlog doc view <doc-id> --plain`.
2. Refactor generic AGENTS guidance, Icculus, Forbin, and Scribe templates to reuse the shared text while keeping role-specific policy local.
3. Update installed managed artifacts in this repository by running the existing init/template generation path where practical, then inspect generated diffs.
4. Update template tests to assert the shared doc-view plain command and stale-guidance absence.
5. Verify with focused template tests and repository-wide stale guidance searches.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Started TASK-24. Marked ready after inspecting task scope, Backlog context, and current guidance templates. Existing local Scribe cleanup from the preceding discussion is in-scope and will be incorporated into this task.

Implemented shared Backlog guidance consolidation. Added `src/features/backlog-guidance.ts` for common search/doc-read/fallback/context/command-hygiene text; refactored `agents.ts`, `icculus.ts`, `forbin.ts`, and `scribe.ts` to reuse it while preserving role-specific policy. Regenerated Icculus/Forbin/Scribe managed agent artifacts with `corepack pnpm dev -- init icculus forbin scribe`; manually aligned the AGENTS.md managed Backlog block to avoid running the Backlog init target and changing unrelated Backlog config.

Verification passed: `corepack pnpm vitest run test/init.test.ts -t "backlog|icculus|forbin|scribe|agent guidance"` (73 passed, 57 skipped), `corepack pnpm typecheck`, and `corepack pnpm check`. Targeted searches found no stale doc-view guidance in `src`, `.opencode`, or AGENTS.md; only TASK-24 text still mentions the removed stale form as acceptance-criteria wording.

Review trigger noted: generated Ghostbox workflow templates and command-hygiene guidance changed, so a read-only finalization review is recommended before completion.

Read-only reviewer verdict: changes requested. Blocker: `expectBacklogContextLookup()` did not assert `backlog task view <task-id> --plain`, so AC #5 was not fully covered. Non-blocking reviewer note: Scribe intentionally retains some role-specific docs/decision search detail. Addressing blocker now.

Addressed reviewer blocker by adding `backlog task view <task-id> --plain` coverage to the shared `expectBacklogContextLookup()` helper and adding explicit task-read guidance to Scribe core rules for relevant task history. Regenerated the Scribe managed artifact. Re-verified successfully with `corepack pnpm vitest run test/init.test.ts -t "backlog|icculus|forbin|scribe|agent guidance"`, `corepack pnpm typecheck`, and `corepack pnpm check`. Final stale-guidance searches found no old doc-view/no-plain guidance in `src` or `.opencode`.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Consolidated common Backlog agent guidance into `src/features/backlog-guidance.ts` and refactored generic AGENTS, Icculus, Forbin, and Scribe template sources to reuse shared context lookup and command-hygiene text. Standardized generated guidance on `backlog doc view <doc-id> --plain`, refreshed managed Icculus/Forbin/Scribe artifacts, and aligned AGENTS.md. Updated template tests to assert document search, decision search, doc list, doc view with `--plain`, task view with `--plain`, raw `.backlog/` fallback, and no raw markdown edits.

Verification passed: focused init template tests (`corepack pnpm vitest run test/init.test.ts -t "backlog|icculus|forbin|scribe|agent guidance"`), `corepack pnpm typecheck`, `corepack pnpm check`, and targeted stale-guidance searches. A read-only reviewer found one missing test assertion; it was fixed and all checks passed again.
<!-- SECTION:FINAL_SUMMARY:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 If generated Ghostbox workflow templates or AGENTS.md managed guidance change, request a read-only review unless the change is purely mechanical and fully covered by focused template tests.
<!-- DOD:END -->
