---
id: TASK-24
title: Consolidate Backlog agent guidance and doc-view commands
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-04 18:37'
updated_date: '2026-07-04 18:39'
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
priority: high
ordinal: 16000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Consolidate duplicated Ghostbox Backlog instruction snippets so generated agents consistently use agent-readable Backlog CLI commands, especially `backlog doc view <doc-id> --plain`. The current guidance is split across `src/features/agents.ts`, `src/features/icculus.ts`, `src/features/forbin.ts`, and `src/features/scribe.ts`, which allowed Scribe to drift from Icculus, Forbin, AGENTS.md, and generated worker agents. Prefer a shared source module for common Backlog context lookup and command-hygiene text, while keeping role-specific planning, execution, and documentation policy local to each agent.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Common Backlog read guidance is centralized in a shared source location and reused by agent templates where practical, rather than duplicated independently across Icculus, Forbin, Scribe, and generic AGENTS guidance.
- [ ] #2 All generated and source guidance that tells agents how to read Backlog docs uses `backlog doc view <doc-id> --plain`.
- [ ] #3 Stale guidance implying `backlog doc view` lacks `--plain`, or telling agents to use plain-less `backlog doc view <doc-id>` for captured doc reads, is removed from source templates, installed managed artifacts, and template tests.
- [ ] #4 Role-specific guidance remains local: Icculus keeps planning/task-creation policy, Forbin keeps task-execution policy, and Scribe keeps documentation/decision creation policy.
- [ ] #5 Template tests assert the shared Backlog context lookup includes document search, decision search, doc list, doc view with `--plain`, task view with `--plain`, raw `.backlog/` read-only fallback, and no raw markdown edits.
- [ ] #6 A repository-wide search confirms no stale `backlog doc view <doc-id>` guidance remains except as part of `backlog doc view <doc-id> --plain`.
- [ ] #7 Focused verification passes with `corepack pnpm vitest run test/init.test.ts -t "backlog|icculus|forbin|scribe|agent guidance"` or a justified narrower command covering the changed templates.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 If generated Ghostbox workflow templates or AGENTS.md managed guidance change, request a read-only review unless the change is purely mechanical and fully covered by focused template tests.
<!-- DOD:END -->
