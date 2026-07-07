---
id: TASK-29
title: Enforce agent boundaries with task permissions
status: In Progress
assignee:
  - '@claude'
created_date: '2026-07-07 04:10'
updated_date: '2026-07-07 04:33'
labels:
  - workflow
  - agents
  - permissions
dependencies:
  - TASK-28
references:
  - 'https://claude.ai/code/artifact/6d37f841-cdd5-4e60-8a7d-864c0282ac77'
priority: high
ordinal: 21000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Phase P1 of the 2026-07-06 workflow review plan. Replace prose-enforced spawn boundaries with permission.task blocks in the generated agent templates, following the existing gb-forbin-loop pattern, then delete the prose rules the permissions replace. Suggested branch: workflow/p1-task-permissions.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 All seven tactical worker templates (gb-scout, gb-librarian, gb-oracle, gb-builder, gb-tester, gb-reviewer, gb-task-runner) carry a permission.task block with default deny, closing the subagent recursion path.
- [ ] #2 One owner of loop-review invocation is chosen and recorded in notes: either gb-forbin-loop keeps gb-reviewer:allow and gb-task-runner denies all, or the runner invokes review; the templates match the choice.
- [ ] #3 Prose rules made redundant by these permissions (planning-only builder/tester bullets and equivalent worker no-delegation text) are removed from the templates.
- [ ] #4 New structural test: every mode:subagent template contains a permission.task block whose default is deny.
- [ ] #5 Verification: focused template tests, full suite, and a scratch-repo gb init confirming icculus can spawn gb-scout but not gb-builder.
- [ ] #6 icculus permission.task allows only gb-scout, gb-librarian, and gb-oracle (plus scribe: ask for approved doc handoffs); forbin permission.task allows only its six workers plus scribe: ask, and denies icculus, gb-forbin-loop, and self-spawn by default-deny.
<!-- AC:END -->
