---
id: TASK-72
title: Make Forbin the in-session loop controller
status: To Do
assignee: []
created_date: '2026-07-24 22:07'
updated_date: '2026-07-24 23:23'
labels:
  - forbin
  - loop
  - workflow
  - opencode
  - permissions
dependencies:
  - TASK-74
references:
  - TASK-68
  - TASK-18
  - TASK-20
  - TASK-23
  - TASK-29
  - src/features/forbin.ts
  - src/features/model-policy.ts
  - src/features/permissions.ts
  - src/features/agents.ts
  - src/commands/forbin-resume.ts
  - test/init.test.ts
  - test/forbin-resume.test.ts
priority: high
type: feature
ordinal: 86000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Treat dependency-aware loop execution as a lazily loaded mode of the primary Forbin agent rather than a separate gb-forbin-loop agent. Both /forbin-loop and explicitly authorized correction-plus-resume must keep orchestration in the root Forbin session so every implementation, testing, review, split-revision, and documentation worker remains at depth 1 under the default OpenCode subagent depth. Preserve normal single-task Forbin behavior, the lightweight gb-builder boundary for root-owned parallel waves, and all established loop safety contracts.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 /forbin-loop targets the primary forbin agent with subtask false, requires the managed loop-mode skill before queue work, and provides visible dependency-aware loop execution without a gb-forbin-loop agent or subagent dispatch.
- [ ] #2 An exact same-conversation correction-plus-resume request can complete and finalize one named corrective task, validate the existing ordered-root and effective-option authorization envelope, consume that authorization at the first controller-mode transition, and continue the queue in the same root Forbin session without an implicit retry, replay-prevention claim, or fresh-controller requirement.
- [ ] #3 Normal Forbin remains single-task by default and loads the loop-mode contract only for explicit /forbin-loop or correction-plus-resume entry; the standing Forbin prompt does not duplicate or absorb the full controller contract and remains within its enforced body budget.
- [ ] #4 Root Forbin owns every loop-related depth-1 dispatch and has only the required worker routes; gb-task-runner cannot invoke subagents, gb-builder remains a separate root-only implementation-slice worker for explicit parallel waves, and no generated workflow instructs or permits a depth-2 worker path.
- [ ] #5 The retired managed gb-forbin-loop agent is removed safely while an unmanaged file at the same path is preserved; obsolete policy-only model configuration is conservatively migrated to forbin when needed or removed when redundant, existing forbin choices are preserved, customized legacy agent configuration is not overwritten, and repeated initialization is idempotent.
- [ ] #6 Queue identity and dependency reconstruction, serial execution, split validation and bounded revision, review and remediation, final-phase documentation routing, direct UI-check opt-in and evidence, task finalization, downstream skips, unrelated-change preservation, and commit/push restrictions retain their existing behavior in loop mode.
- [ ] #7 Source templates, generated OpenCode artifacts, model policy, compact AGENTS guidance, README, and durable workflow/risk documentation describe Forbin loop mode consistently, with no stale fresh-controller or gb-forbin-loop identity claims.
- [ ] #8 Focused tests cover command targeting and skill loading, same-session correction-plus-resume, task permission boundaries, managed-file retirement, model-policy migration and preservation cases, prompt budgets, generated synchronization, and absence of depth-2 routes; pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Final summary records the in-session controller and permission model, managed-agent and model-policy migration results, verification evidence, and a one-line documentation-drift assessment; use normal Backlog finalization without archiving and recommend /map-repo after the milestone.
<!-- DOD:END -->
