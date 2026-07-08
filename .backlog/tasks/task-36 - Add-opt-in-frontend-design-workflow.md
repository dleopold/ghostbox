---
id: TASK-36
title: Add default frontend design workflow
status: To Do
assignee: []
created_date: '2026-07-08 18:03'
updated_date: '2026-07-08 18:04'
labels:
  - frontend
  - workflow
dependencies: []
priority: medium
ordinal: 28000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Add first-class frontend/UI design support to Ghostbox as part of the default `gb init` workflow. The workflow should install a managed primary UI/design agent and reusable frontend design skill for design-intensive web UI work, while preserving Ghostbox safety conventions: no unmanaged overwrites, no default provider-specific model choice, and Playwright/browser inspection only when explicitly useful for visual verification or debugging.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A new opt-in `frontend` init target is available and is not included in default `gb init` targets unless intentionally decided during implementation.
- [ ] #2 The frontend target installs managed `.opencode/agent/designer.md` and `.opencode/skills/gb-frontend-design/SKILL.md` artifacts with `ghostbox.managed` frontmatter and unmanaged-file overwrite protection.
- [ ] #3 The designer agent is a primary UI/frontend implementation and refinement workflow that loads `gb-frontend-design` for design-intensive UI work and uses `gb-ui-debug`/Playwright only for browser verification, interaction debugging, screenshots, console/network inspection, or explicit user/task requirements.
- [ ] #4 The designer workflow asks before launching dev servers, logging into accounts, or taking stateful/browser actions, and it distinguishes visual design work from browser debugging.
- [ ] #5 No provider-specific model is hardcoded in generated templates; README or workflow docs explain that users can set a stronger design model with `gb model set designer <provider/model>`.
- [ ] #6 Init wiring, Commander help text, README, relevant Backlog docs/glossary, generated template tests, and init target parsing tests are updated for the new target.
- [ ] #7 Verification includes focused init/template tests plus normal project checks appropriate for workflow-template changes (`pnpm test`, `pnpm typecheck`, `pnpm check`, and `pnpm build` if CLI/init surface changes require it).
- [ ] #8 Verification includes focused init/template tests plus normal project checks appropriate for workflow-template changes (`pnpm test`, `pnpm typecheck`, `pnpm check`, and `pnpm build` because the default CLI/init surface changes).
<!-- AC:END -->
