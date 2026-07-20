---
id: TASK-60
title: Remove redundant Icculus permission prompts for task writes
status: To Do
assignee: []
created_date: '2026-07-20 21:45'
labels:
  - icculus
  - permissions
  - backlog
  - agents
dependencies: []
references:
  - TASK-54
  - src/features/permissions.ts
  - src/features/icculus.ts
  - .opencode/agent/icculus.md
  - test/init.test.ts
priority: high
type: bug
ordinal: 49000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Let Icculus perform explicitly approved Backlog task creation and maintenance without a second OpenCode runtime permission prompt. Icculus remains a planning-only, default-deny agent: its conversational owner-approval gate stays mandatory, trusted Backlog reads stay available, and document, decision, milestone, implementation, and unrelated shell writes remain prohibited. Scope the correction to direct non-interactive task create/edit command forms, generated permission guidance, and parser-faithful coverage.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 After Icculus obtains the workflow-required owner approval, direct top-level backlog task create commands with explicit arguments run under an allow permission rather than ask.
- [ ] #2 After Icculus obtains the workflow-required owner approval, direct top-level backlog task edit commands with explicit arguments run under an allow permission rather than ask.
- [ ] #3 The permission change does not allow Icculus to write Backlog documents, decisions, milestones, implementation files, or unrelated shell commands, and existing trusted read behavior remains unchanged.
- [ ] #4 Icculus guidance continues to require explicit owner approval before task creation or maintenance and accurately distinguishes that workflow gate from OpenCode runtime permissions.
- [ ] #5 Permission source, generated Icculus agent artifacts, and parser-faithful tests remain synchronized and verify the allow and deny boundaries using OpenCode last-match-wins semantics.
- [ ] #6 Verification passes the focused permission/template tests, pnpm check, pnpm typecheck, pnpm test, and pnpm build.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Before finalization, record validation evidence and include a one-line documentation-drift assessment in the final summary; note that OpenCode must restart to load regenerated agent permissions.
<!-- DOD:END -->
