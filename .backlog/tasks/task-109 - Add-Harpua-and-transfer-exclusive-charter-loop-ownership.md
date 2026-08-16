---
id: TASK-109
title: Add checklist-driven Harpua and retire the charter runtime
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-16 03:13'
updated_date: '2026-08-16 04:13'
labels:
  - workflow
  - agents
  - loop
  - global-profile
dependencies:
  - TASK-108
references:
  - TASK-95
  - TASK-99
  - TASK-100
  - src/features/forbin.ts
  - src/commands/loop.ts
  - src/commands/loop-continuation.ts
  - src/features/loop-plugin.ts
  - src/commands/global-profile.ts
  - src/features/model-policy.ts
  - test/init.test.ts
  - test/global-profile.test.ts
priority: high
type: feature
ordinal: 167000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implement the authority model accepted by TASK-108. Add Harpua as the managed primary autonomous workflow orchestrator, route explicit multi-task or loop-style requests to Harpua, and use OpenCode's built-in checklist for its live ordered work. Harpua delegates substantive edits to focused workers, verifies their results, records durable progress in Backlog, and uses Git as implementation truth. Remove Forbin's loop exception and conservatively retire the custom gb loop ledger runtime, continuation plugin, loop skill, permissions, budgets, and generated guidance without deleting user state or unmanaged files.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A managed primary Harpua agent is installed through the global profile with an explicit model policy, bounded execution permissions, and access to gb-builder, gb-tester, gb-reviewer, gb-committer, read-only specialists, and Scribe only where their existing contracts permit.
- [ ] #2 Explicit multi-task or loop-style user requests route to Harpua and seed an OpenCode checklist whose ordered task IDs exactly match the user-approved scope; Harpua never adds tasks or goals.
- [ ] #3 Forbin returns to an unambiguous interactive one-task contract and has no charter-loop skill, transition permission, continuation responsibility, or autonomous multi-task exception.
- [ ] #4 Harpua delegates every substantive implementation and remediation slice to gb-builder or gb-tester with owned and forbidden areas plus a structured result contract, then verifies actual changed paths and reruns named checks.
- [ ] #5 Every task receives mandatory independent gb-reviewer review before finalization and an implementation commit through gb-committer; Harpua never pushes and distinguishes Backlog automatic commits from implementation commits.
- [ ] #6 Harpua maintains exactly one in-progress checklist item, updates it as live working state, and treats Backlog and Git as authoritative whenever they disagree with checklist content.
- [ ] #7 The gb loop state CLI, .gb/loop runtime contract, continuation and compaction plugin behavior, loop skill, loop-specific permissions, custom budgets, park/resume protocol, and stale generated guidance are removed from the supported workflow.
- [ ] #8 Retirement removes only hash-verified managed global artifacts and exact managed repository guidance; unmanaged files, foreign-managed artifacts, repository overrides, and existing .gb/loop state are preserved and reported rather than deleted or migrated automatically.
- [ ] #9 An existing active charter blocks automatic cutover and produces a clear choice to finish under the old promoted runtime, abandon it explicitly, or reconstruct it through the new Harpua workflow.
- [ ] #10 Global-profile install, remove, compatibility, hash, collision, model listing, and restart behavior reflect Harpua and the retired loop artifacts without weakening managed-file safety.
- [ ] #11 README, /gb-setup, AGENTS guidance, durable workflow documentation, command help, and focused structural tests consistently describe checklist-driven Harpua, interactive Forbin, Backlog checkpoints, and Git authority.
- [ ] #12 Focused tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass; independent review verifies permission and retirement boundaries, and finalization records one documentation-drift line.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Draft Plan (advisory — verify TASK-108 decisions and current generated artifacts at activation).

Verified findings:
- Global-profile agents, commands, skills, plugins, and model defaults are assembled in src/commands/global-profile.ts and src/features/model-policy.ts with hash-verified ownership and collision checks.
- Forbin's current template and gbLoopSkillTemplate live in src/features/forbin.ts; loop state and transitions live in src/commands/loop.ts and src/program.ts; continuation injection lives in src/features/loop-plugin.ts and src/commands/loop-continuation.ts.
- The current plugin and ledger are not needed for checklist-driven same-session continuation and Backlog/Git reconstruction.
- Existing managed-file safety requires retiring only recognized Ghostbox artifacts and preserving unknown or changed user files.

Implementation seams:
- Add Harpua as a global primary agent and model-policy row; prefer shared guidance helpers over copying the full Forbin template.
- Add or retarget a lightweight user entry that supplies task IDs to Harpua; the model creates the built-in checklist instead of initializing a ledger.
- Move no gb loop permissions to Harpua. Remove Forbin's charter exception and restore its one-task workflow.
- Remove loop plugin and skill artifacts from future global-profile installs and safely retire only managed installed copies during profile update.
- Remove or deprecate gb loop CLI wiring according to TASK-108's compatibility decision; do not delete .gb/loop from target repositories.
- Update artifact counts, model management, readiness compatibility, docs, source/generated synchronization, and focused tests together.
- Keep Backlog automatic commits and implementation commits semantically distinct in Harpua guidance.

Ruled out:
- Porting the ledger or plugin to Harpua, because TASK-108 intentionally retires that architecture.
- Implementing two-way checklist/Backlog synchronization.
- Giving Harpua direct implementation as its default, because the new role exists to orchestrate focused workers.
- Automatically translating an in-flight ledger into checklist items, because model-owned checklist state cannot prove equivalent transition history.
<!-- SECTION:PLAN:END -->
