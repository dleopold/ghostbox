---
id: TASK-61
title: Prevent Forbin loop from self-blocking on owned worktree changes
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-21 20:21'
updated_date: '2026-07-21 20:26'
labels:
  - forbin
  - workflow
  - safety
dependencies: []
references:
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - src/features/agents.ts
  - test/init.test.ts
  - README.md
priority: high
type: bug
ordinal: 50000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Make `/forbin-loop` distinguish expected cumulative changes produced by serial task execution from unexplained repository interference. A loop that begins from a known baseline must be able to carry accepted worker changes into later tasks without treating its own work as foreign dirtiness. Preserve conservative repository safety by requiring evidence and controller audit before terminal blocking or dependency skips. Keep the managed contract compact and deterministic: define invariants and a small attribution envelope rather than verbose ledgers or duplicated procedural prose. Do not introduce implicit commit checkpoints.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The controller records one invocation baseline and an accepted cumulative worktree state; a later task may start dirty when that state is fully attributable to earlier workers in the same serial loop.
- [ ] #2 Post-start dirtiness is not independently blocking. With one active task worker, task-relevant changes are presumed to come from that worker, its delegated subagents, or tools it launched unless objective contrary evidence exists.
- [ ] #3 The worker returns a compact attribution envelope covering start and end HEAD/status, changed paths, direct/delegated/tool/Backlog effects, and any exact unexplained delta; the contract does not require large diff dumps or scratch reasoning.
- [ ] #4 A dirty filename or overlap with an already changed file is not sufficient interference evidence. Blocking evidence identifies an unexplained text hunk, untracked artifact, deletion, forbidden-scope change, or HEAD movement that cannot be matched to the baseline and worker attribution envelope.
- [ ] #5 A concurrent-interference claim is provisional until the read-only controller inspects repository evidence and compares it with the worker envelope; dependency skips are not propagated before that audit.
- [ ] #6 The result policy includes one narrow non-terminal worktree-attribution review path. Unsupported interference claims resume the same task in a fresh worker using the accepted state, while supported interference becomes terminal blocked and preserves existing downstream skip semantics.
- [ ] #7 Initially dirty invocation behavior remains conservative, and neither the controller nor task worker gains implicit commit, push, destructive cleanup, broad process-inspection, or additional write authority.
- [ ] #8 Source templates, generated managed agents, compact AGENTS guidance, README behavior, and focused tests stay consistent without duplicating the full protocol outside the controller and worker contracts.
- [ ] #9 Tests cover clean-start worker edits, cumulative dirtiness across two serial tasks, an unsupported interference claim that resumes without skips, supported exact foreign drift that blocks, expected Backlog-caused HEAD movement, and preservation of explicit commit-only behavior.
- [ ] #10 Verification includes focused Forbin template tests, `pnpm check`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `git diff --check`, and a final review because generated workflow and worktree-safety behavior changes.
<!-- AC:END -->
