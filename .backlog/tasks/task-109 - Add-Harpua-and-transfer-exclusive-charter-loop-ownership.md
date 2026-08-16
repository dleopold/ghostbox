---
id: TASK-109
title: Add Harpua and transfer exclusive charter-loop ownership
status: To Do
assignee: []
created_date: '2026-08-16 03:13'
updated_date: '2026-08-16 03:26'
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
  - src/features/loop-plugin.ts
  - src/commands/loop-continuation.ts
  - src/commands/global-profile.ts
  - src/features/model-policy.ts
  - test/init.test.ts
  - test/global-profile.test.ts
  - test/loop-continuation.test.ts
priority: high
type: feature
ordinal: 167000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implement the authority model accepted by TASK-108. Add Harpua as the managed primary autonomous workflow agent, move the charter-loop skill, permissions, continuation behavior, and user-facing loop entry to Harpua, and remove loop-driving authority from Forbin. Harpua must dispatch substantive implementation and remediation slices to focused workers while retaining orchestration, objective verification, review, Backlog, reconciliation, and finalization accountability. Preserve the deterministic gb loop ledger and managed-file migration safety.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A managed primary Harpua agent is installed through the global profile with an explicit model/default policy and the approved charter-loop permissions.
- [ ] #2 All supported loop invocation paths select Harpua, and Forbin no longer loads the loop skill or has permission to initialize, checkpoint, reconcile, advance, park, or otherwise drive a charter.
- [ ] #3 Harpua dispatches each substantive implementation or remediation slice to gb-builder or gb-tester with owned and forbidden areas plus a structured result contract.
- [ ] #4 Harpua independently checks the actual diff and reruns named verification before recording a worker-backed checkpoint; worker prose is never transition authority.
- [ ] #5 Continuation and compaction prompts tell Harpua to dispatch and verify the next bounded slice rather than to continue implementation itself.
- [ ] #6 Every task retains the mandatory independent gb-reviewer gate and routes the approved task commit through the hidden gb-committer child with the TASK-108 transaction ordering.
- [ ] #7 Explicit denies prevent Harpua from pushing and from using unapproved loop or ownership transitions; Backlog automatic commits remain permitted.
- [ ] #8 Managed migration retires only recognized obsolete Forbin loop artifacts or guidance, preserves unmanaged files and repository overrides, and does not take over an in-flight charter.
- [ ] #9 Source templates, global-profile artifacts, model management, readiness guidance, README, AGENTS guidance, and focused tests use Harpua and Forbin terminology consistently.
- [ ] #10 Focused tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass; finalization includes independent review and a documentation-drift line.
- [ ] #11 Standard Charter receipts, CLI defaults, generated guidance, and tests consistently use 20 implementation iterations and 6 review cycles per task while customized charters retain explicit bounded overrides.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Draft Plan (advisory — verify findings and TASK-108 decisions at activation).

Verified findings:
- Forbin is currently a managed primary template in src/features/forbin.ts; its task permissions allow gb-builder, gb-tester, gb-reviewer, and commit children, and its Bash block receives LOOP_CLI_BASH_PERMISSIONS.
- gbLoopSkillTemplate in src/features/forbin.ts owns the model side of decision-2 and currently allows direct or worker implementation.
- buildContinuationPrompt in src/commands/loop-continuation.ts says to continue the task yourself; buildFinalizePrompt says to commit changes but does not explicitly name /commit.
- The loop plugin is a thin global-profile observer that binds a root driver session and child permission tree; it should remain role-neutral unless TASK-108 proves a role identity must enter validated state.
- Global-profile artifact registration and compatibility live in src/commands/global-profile.ts; model defaults live in src/features/model-policy.ts.
- InitTarget currently has no Harpua target. Since workflow agents are globally installed, first prefer a global-profile Harpua artifact over adding a repository init target unless migration requirements prove otherwise.

Implementation seams:
- Extract shared worker, review, Git, and communication guidance rather than duplicating the full Forbin template.
- Create a Harpua template and move gb-loop ownership and LOOP_CLI_BASH_PERMISSIONS to it.
- Remove Forbin charter exceptions and restore an unambiguous one-task interactive contract.
- Update generated continuation/finalize language and focused structural tests.
- Update global artifact counts, model rows, install/remove/hash safety coverage, and exact stale guidance only.

Ruled out:
- Giving both primaries loop permissions, because there is no concurrent-driver serialization.
- Forking a second loop state machine for Harpua, because the existing gb loop CLI already owns validated state transitions.
- A separate Harpua-specific builder agent initially; gb-builder and gb-tester already provide focused owned-slice execution and should be reused until evidence shows a missing contract.

Approved default-budget change:
- Replace every Standard Charter 10-iteration/3-review default and receipt with 20 iterations/6 reviews per task across the loop CLI, Harpua skill, user-facing guidance, and structural tests. Keep the values centralized where practical and do not alter explicitly configured customized-charter budgets.
<!-- SECTION:PLAN:END -->
