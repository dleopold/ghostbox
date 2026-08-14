---
id: TASK-101
title: 'Wire loop artifacts into global profile, init, and docs'
status: Done
assignee: []
created_date: '2026-08-14 18:41'
updated_date: '2026-08-14 21:12'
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
- [x] #1 Global profile install and remove manage the new artifacts with manifest hash verification like existing managed files
- [x] #2 gb init handles .gb/loop gitignore state idempotently and conservatively
- [x] #3 Stale gb-forbin-loop and gb-forbin-remediation remnants are removed locally and from the global profile
- [x] #4 README and AGENTS.md describe loop mode, its charter gate, and its proposed status until decision-2 acceptance
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. removeEmptyDirectory helper in src/lib/managed-template.ts (empty-only, conservative).
2. forbin init target: ensureLoopGitignore adds .gb/loop/ idempotently after removing retired .gb/forbin/; reclaims empty gb-forbin-loop/gb-forbin-remediation/gb-ui-debug skill dirs.
3. global-profile install: RETIRED_GLOBAL_PROFILE_SKILL_DIRS reclaimed when empty (covers decision-1 remnants predating the manifest). AC#1 install/remove hash verification of skills/gb-loop + plugin/gb-loop.ts was already wired by TASK-98/99 (23 artifacts) and is verified.
4. README + AGENTS.md document charter loop mode, the charter gate, and its proposed-until-decision-2 status.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented and verified on branch workflow/charter-loop.

AC#1 (install/remove hash verification of the gb-loop skill and plugin): already delivered by TASK-98/TASK-99 — skills/gb-loop/SKILL.md and plugin/gb-loop.ts are in globalProfileArtifacts() (23 managed artifacts) with manifest hash verification; confirmed by existing global-profile tests. No further code needed.

AC#2 (.gb/loop gitignore): new ensureLoopGitignore() in src/features/forbin.ts appends .gb/loop/ once (idempotent, never duplicates) and creates a single-rule .gitignore when absent, preserving unrelated content; runs after the existing .gb/forbin/ retirement.

AC#3 (stale remnants): removeEmptyDirectory() (src/lib/managed-template.ts) reclaims a skill dir only when empty. forbin migrate reclaims gb-forbin-loop/gb-forbin-remediation/gb-ui-debug; global-profile install reclaims RETIRED_GLOBAL_PROFILE_SKILL_DIRS (decision-1 remnants that predate the current manifest). Actual empty remnants removed from this repo's .opencode/skills and ~/.config/opencode/skills.

AC#4 (docs): README forbin/global-profile bullets + safety line and AGENTS.md forbin/init-safety lines now describe charter loop mode, the approved-charter gate, mandatory gb-reviewer gate, ask-gate stop signal, never-pushed workflow/* branch, and proposed-until-decision-2 status.

Validation: pnpm typecheck clean; pnpm test 368 passing (new tests: gitignore idempotency + creation, empty retired skill-dir reclamation locally and in global profile); pnpm check clean; pnpm build success.

Risk/note: ensureLoopGitignore creates a .gitignore when none exists — intentional so loop state stays untracked; conservative single-rule additive write.
<!-- SECTION:NOTES:END -->
