---
id: TASK-111
title: Default fresh Ghostbox Backlog initialization to automatic commits
status: In Progress
assignee:
  - forbin
created_date: '2026-08-16 03:14'
updated_date: '2026-08-16 15:47'
labels:
  - backlog
  - init
  - workflow
dependencies: []
references:
  - src/features/backlog.ts
  - src/commands/init.ts
  - src/program.ts
  - src/features/setup.ts
  - test/init.test.ts
priority: medium
type: enhancement
ordinal: 169000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Make automatic Backlog.md commits the Ghostbox default for newly initialized repositories while preserving existing repository configuration unless the current user explicitly requests a change. Replace the current opt-in CLI semantics with a clear opt-out for fresh initialization, keep initialization idempotent, and synchronize setup guidance, help text, tests, README, and exact AGENTS guidance.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A fresh gb init backlog configures Backlog autoCommit to true by default after successful Backlog initialization.
- [ ] #2 An existing .backlog repository keeps its current autoCommit value during ordinary repeated initialization.
- [ ] #3 A documented explicit opt-out lets the user initialize a fresh repository with automatic commits disabled without using force or editing Backlog files directly.
- [ ] #4 The retired --backlog-auto-commit opt-in is either migrated compatibly or rejected with a clear replacement message; CLI behavior and help do not leave two conflicting controls.
- [ ] #5 Backlog config writes continue through the Backlog CLI and never edit .backlog/config.yml directly.
- [ ] #6 Focused tests cover fresh default-on initialization, fresh explicit opt-out, existing true preservation, existing false preservation, repeated initialization, command failure, and argument/help parsing.
- [ ] #7 README, /gb-setup guidance, project AGENTS guidance, and Commander help consistently describe automatic commits as the fresh-project default and existing-setting preservation as the migration rule.
- [ ] #8 pnpm check, pnpm typecheck, focused init tests, pnpm test, pnpm build, and git diff --check pass; finalization records one documentation-drift line.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Draft Plan (advisory — verify Backlog CLI behavior at activation).

Verified findings:
- src/features/backlog.ts detects whether .backlog already exists, always runs backlog init, and currently runs backlog config set autoCommit true only when InitOptions.backlogAutoCommit is true.
- src/program.ts exposes --backlog-auto-commit as an opt-in and says ordinary initialization preserves the existing setting.
- Existing-setting preservation is a current safety contract and should remain intact; the requested default applies to fresh Ghostbox initialization.
- Configuration changes already use the Backlog CLI rather than direct YAML edits.

Implementation seams:
- Represent the option as a tri-state or equivalent so fresh default, explicit opt-out, and existing preservation are distinguishable.
- For a fresh repository, run backlog config set autoCommit true unless explicitly opted out; for an existing repository, perform no config write unless a separately approved explicit-change contract is chosen.
- Update Commander parsing, InitOptions, /gb-setup command proposals, README, AGENTS guidance, and focused init assertions together.
- Verify the installed Backlog CLI spelling with command help before changing generated commands.

Ruled out:
- Overwriting existing false settings during routine re-init, because that violates conservative idempotent migration behavior.
- Editing .backlog/config.yml directly, because Backlog owns its configuration schema.
- Bundling this into Harpua implementation, because it is independently reviewable and can execute in parallel after TASK-108.
<!-- SECTION:PLAN:END -->
