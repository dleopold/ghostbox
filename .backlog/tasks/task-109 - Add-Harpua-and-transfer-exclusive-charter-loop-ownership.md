---
id: TASK-109
title: Add Harpua and transfer exclusive charter-loop ownership
status: To Do
assignee: []
created_date: '2026-08-16 03:13'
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
<!-- AC:END -->
