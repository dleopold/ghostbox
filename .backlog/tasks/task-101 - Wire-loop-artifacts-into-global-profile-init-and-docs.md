---
id: TASK-101
title: 'Wire loop artifacts into global profile, init, and docs'
status: To Do
assignee: []
created_date: '2026-08-14 18:41'
updated_date: '2026-08-14 20:09'
labels: []
dependencies:
  - TASK-100
priority: medium
ordinal: 159000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Give the loop artifacts the standard Ghostbox managed lifecycle: global-profile install/remove/diagnose coverage for the gb-loop skill and plugin, .gb/loop gitignore handling in the forbin init target, README and AGENTS.md guidance updates, and retirement or reclamation of the stale empty gb-forbin-loop and gb-forbin-remediation skill directories left over from the decision-1 teardown.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Global profile install and remove manage the new artifacts with manifest hash verification like existing managed files
- [ ] #2 gb init handles .gb/loop gitignore state idempotently and conservatively
- [ ] #3 Stale gb-forbin-loop and gb-forbin-remediation remnants are removed locally and from the global profile
- [ ] #4 README and AGENTS.md describe loop mode, its charter gate, and its proposed status until decision-2 acceptance
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Draft Plan (advisory — written at planning time from the decision-2 design discussion; verify against current code at activation).

Findings:
- Global profile currently manages 21 artifacts with manifest hash verification through src/commands/global-profile.ts; the gb-loop skill and plugin join that lifecycle (install, remove, diagnose).
- Stale empty gb-forbin-loop and gb-forbin-remediation skill directories exist both locally (.opencode/skills/) and in the global profile (~/.config/opencode/skills/) — leftovers from the decision-1 teardown. Retire them, or reclaim the gb-forbin-loop name if the new skill keeps it; check the managed-file safety rules before removal.
- The forbin init target already handles the retired .gb/forbin gitignore rule; .gb/loop gitignore handling belongs in the same area and must stay idempotent and conservative per the init safety rules.
- Docs: README and AGENTS.md describe loop mode, the charter gate, and its proposed status until decision-2 acceptance; keep AGENTS.md compact per existing conventions.
<!-- SECTION:PLAN:END -->
