---
id: TASK-61
title: Prevent Forbin loop from self-blocking on owned worktree changes
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-21 20:21'
updated_date: '2026-07-21 20:50'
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
- [x] #1 The controller records one invocation baseline and an accepted cumulative worktree state; a later task may start dirty when that state is fully attributable to earlier workers in the same serial loop.
- [x] #2 Post-start dirtiness is not independently blocking. With one active task worker, task-relevant changes are presumed to come from that worker, its delegated subagents, or tools it launched unless objective contrary evidence exists.
- [x] #3 The worker returns a compact attribution envelope covering start and end HEAD/status, changed paths, direct/delegated/tool/Backlog effects, and any exact unexplained delta; the contract does not require large diff dumps or scratch reasoning.
- [x] #4 A dirty filename or overlap with an already changed file is not sufficient interference evidence. Blocking evidence identifies an unexplained text hunk, untracked artifact, deletion, forbidden-scope change, or HEAD movement that cannot be matched to the baseline and worker attribution envelope.
- [x] #5 A concurrent-interference claim is provisional until the read-only controller inspects repository evidence and compares it with the worker envelope; dependency skips are not propagated before that audit.
- [x] #6 The result policy includes one narrow non-terminal worktree-attribution review path. Unsupported interference claims resume the same task in a fresh worker using the accepted state, while supported interference becomes terminal blocked and preserves existing downstream skip semantics.
- [x] #7 Initially dirty invocation behavior remains conservative, and neither the controller nor task worker gains implicit commit, push, destructive cleanup, broad process-inspection, or additional write authority.
- [x] #8 Source templates, generated managed agents, compact AGENTS guidance, README behavior, and focused tests stay consistent without duplicating the full protocol outside the controller and worker contracts.
- [x] #9 Tests cover clean-start worker edits, cumulative dirtiness across two serial tasks, an unsupported interference claim that resumes without skips, supported exact foreign drift that blocks, expected Backlog-caused HEAD movement, and preservation of explicit commit-only behavior.
- [x] #10 Verification includes focused Forbin template tests, `pnpm check`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `git diff --check`, and a final review because generated workflow and worktree-safety behavior changes.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Preflight: ready — the generated workflow safety change is cross-file but bounded to the Forbin controller/worker contracts, shared result policy, regenerated managed artifacts, compact guidance, README, and focused template tests.\n\n1. Add a narrow worktree-attribution-review worker result and define controller invariants for one invocation baseline, accepted cumulative state, initially dirty conservatism, compact audits, and evidence-based interference decisions.\n2. Update the task-runner contract to consume the accepted start state and return a compact attribution envelope with HEAD/status, paths, effect sources, and exact unexplained deltas.\n3. Align compact AGENTS guidance and README, then regenerate managed Forbin artifacts from source templates.\n4. Update focused template tests for clean worker edits, cumulative serial dirtiness, unsupported provisional claims, supported exact foreign drift, Backlog-caused HEAD movement, and explicit commit-only behavior. Test disposition: update, because the changed safety/result contract needs regression assertions.\n5. Run focused Forbin tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, git diff --check, and the task-required blocker-focused final review; remediate must-fix findings before finalization.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented the bounded worktree-attribution contract in source templates and shared result policy: one invocation baseline, audited accepted cumulative state, sole-worker post-start attribution presumption, exact contrary-evidence threshold, compact worker envelope, provisional worktree-attribution-review, controller resume-vs-block audit, conservative initial dirtiness, audited Backlog auto-commit HEAD movement, and no implicit commit authority. Updated README and focused template assertions, then regenerated gb-forbin-loop, gb-task-runner, and managed AGENTS guidance. Test disposition: update — added regression assertions for clean/owned edits, cumulative serial dirtiness, unsupported claim resume without skips, supported exact drift blocking, Backlog-caused HEAD movement, and explicit commit-only behavior. Focused Forbin template tests pass (41 passed). Two initial regeneration syntax attempts made no writes; oracle confirmed pnpm dev init --force forbin. A second oracle-guided compaction kept controller/AGENTS budgets intact after focused tests exposed one-line/nine-character overruns.

Final validation after required review remediation: compact guidance now exempts done, initially dirty invocations deterministically block before dispatch until the user resolves state and starts a new invocation, UI-check skips are limited to terminal UI-check results, and six scenario-specific tests bind causes to outcomes. Regenerated managed artifacts. Verification passed: focused Forbin templates 46/46; pnpm check; pnpm typecheck; pnpm test 213/213; pnpm build; git diff --check. Required gb-reviewer follow-up verdict: pass, no must-fix or should-fix findings; all acceptance criteria assessed met.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented evidence-based /forbin-loop worktree attribution: a clean invocation baseline seeds an audited cumulative state, later serial workers may inherit exactly attributed dirtiness, and provisional interference claims are controller-audited before same-task resume or terminal blocking. Added the compact worker envelope and worktree-attribution-review result, preserved conservative initially dirty and explicit commit-only behavior, synchronized source/generated agents/AGENTS/README, and added six scenario-specific regression tests. Verified with focused Forbin templates (46/46), pnpm check, pnpm typecheck, pnpm test (213/213), pnpm build, git diff --check, and required gb-reviewer follow-up pass. Documentation drift: durable Backlog workflow/risk docs may not yet describe the new attribution path; consider /map-repo after the milestone.
<!-- SECTION:FINAL_SUMMARY:END -->
