---
id: TASK-36
title: Add default frontend design workflow
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-08 18:03'
updated_date: '2026-07-08 22:31'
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
- [x] #1 The `frontend` init target is available and included in the default `gb init` target set so new Ghostbox installs get the designer workflow automatically.
- [x] #2 The frontend target installs managed `.opencode/agent/designer.md` and `.opencode/skills/gb-frontend-design/SKILL.md` artifacts with `ghostbox.managed` frontmatter and unmanaged-file overwrite protection.
- [x] #3 The designer agent is a primary UI/frontend implementation and refinement workflow that loads `gb-frontend-design` for design-intensive UI work and uses `gb-ui-debug`/Playwright only for browser verification, interaction debugging, screenshots, console/network inspection, or explicit user/task requirements.
- [x] #4 The designer workflow asks before launching dev servers, logging into accounts, or taking stateful/browser actions, and it distinguishes visual design work from browser debugging.
- [x] #5 No provider-specific model is hardcoded in generated templates; README or workflow docs explain that users can set a stronger design model with `gb model set designer <provider/model>`.
- [x] #6 Init wiring, Commander help text, README, relevant Backlog docs/glossary, generated template tests, default target behavior tests, and init target parsing tests are updated for the new target.
- [x] #7 Verification includes focused init/template tests plus normal project checks appropriate for workflow-template changes (`pnpm test`, `pnpm typecheck`, `pnpm check`, and `pnpm build` because the default CLI/init surface changes).
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Classification: ready (bounded init target/template/docs/test work; generated-template surface means not light). Implementation plan: 1. Add a frontend InitFeature that writes managed designer agent and gb-frontend-design skill templates using existing managed-template safety. 2. Wire the frontend target into InitTarget, default targets, feature registry, and Commander help. 3. Update README, AGENTS project guidance, and durable Backlog docs/glossary for target behavior and designer model configuration. 4. Add tests for default target parsing, frontend target parsing, install artifacts, unmanaged overwrite protection, template content/model neutrality, CLI help, and initCommand selected-target install. 5. Verify with focused init tests, pnpm test, pnpm typecheck, pnpm check, and pnpm build before finalizing acceptance criteria.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented frontend init feature wiring and templates, updated initial tests, and ran focused vitest filter for parseInitTargets/frontend templates/initCommand/CLI successfully.

Updated README, AGENTS project guidance, and durable Backlog workflow/glossary docs for the new frontend target, designer model configuration, and browser-debug boundary.

Verification passed after implementation: focused vitest filter for parseInitTargets/frontend templates/initCommand/CLI; pnpm test; pnpm typecheck; pnpm check; pnpm build.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented the default frontend init target and managed designer workflow. Added src/features/frontend.ts templates for .opencode/agent/designer.md and gb-frontend-design skill, wired frontend into init defaults/registry/help, documented designer model opt-in and browser-debug boundaries in README/AGENTS/Backlog docs, and added parsing/install/template/default behavior tests. Verification: focused vitest filter for parseInitTargets/frontend templates/initCommand/CLI; pnpm test; pnpm typecheck; pnpm check; pnpm build. Documentation drift: durable docs were updated for this workflow change; no follow-up doc task is needed.
<!-- SECTION:FINAL_SUMMARY:END -->
