---
id: TASK-100
title: Integrate loop mode into the forbin template and permissions
status: Done
assignee: []
created_date: '2026-08-14 18:41'
updated_date: '2026-08-14 21:02'
labels: []
dependencies:
  - TASK-98
  - TASK-99
priority: high
ordinal: 158000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Update the forbin agent source template so a chartered loop is a sanctioned mode: loop keyword invocation loads gb-loop, the single-task-only rule gains an explicit charter exception, the gb-reviewer gate becomes mandatory (not ask-first) inside loop mode, per-task commits to a workflow/* branch via the existing committer agent are authorized by the charter, and the permission table allows the gb loop CLI verbs. Interactive forbin outside a charter remains single-task.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Forbin frontmatter permits gb loop CLI commands under the same one-mutation-per-command hygiene as backlog commands
- [x] #2 Loop mode makes gb-reviewer invocation mandatory per task without a user prompt
- [x] #3 Charter-authorized per-task commit on a workflow/* branch works through the existing hidden committer agent and never pushes
- [x] #4 Single-task guidance outside a charter is unchanged
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Draft Plan (advisory — written at planning time from the decision-2 design discussion; verify against current code at activation).

Findings:
- The single-task rule in the forbin template gains a charter exception only; interactive forbin outside a charter is unchanged.
- Loop mode makes gb-reviewer mandatory per task (the existing ask-before-invoking rule assumes a present user); findings remain claims forbin verifies.
- Charter-authorized git: one commit per finalized task on the named workflow/* branch through the existing hidden committer child agents; never push; never touch pre-existing dirty state.
- Permission table: add the gb loop CLI verb forms from TASK-97 under the same direct top-level one-mutation-per-command hygiene as the backlog rules. Remember OpenCode applies last-matching wildcard rules and permission changes need an OpenCode restart.
- Constraint discovered during design: the loop must not run in OpenCode auto-approve mode — auto mode approves ask rules, which would destroy the ask-gate-as-stop-signal containment. The template should state this explicitly.

Ruled out:
- Granting the loop broader Backlog write forms; checkpoint and reconciliation writes use the already-allowed task edit forms.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Wired charter loop mode into the forbin agent template (src/features/forbin.ts) and added `gb loop` CLI permissions (src/features/permissions.ts LOOP_CLI_BASH_PERMISSIONS).

AC verification against shipped code:
- #1 forbin bash block now appends LOOP_CLI_BASH_PERMISSIONS after executionBashPermissions("task-execution"). Mirrors Backlog one-mutation-per-command hygiene: deny the `gb loop`/`gb loop *` family, re-allow each exact verb (bare where the verb takes no required arg: status/checkpoint/reconcile/advance/park; `<verb> *` for options; init only via `gb loop init *`), re-deny bare `gb loop init` (required args), and deny wrapped/chained forms (| || && ; $() backticks). Ordering assumes the permissive `"*": allow` base and OpenCode last-matching-wildcard semantics; restart OpenCode after changes. Scoped to forbin only — scribe/frontend/workers still use plain executionBashPermissions.
- #2 The delegation line gains a charter exception: 'inside a charter loop the review gate is mandatory once per task and runs without asking.' Interactive forbin keeps ask-before-review.
- #3 Git guidance gains standing authorization for one /commit per finalized task onto the charter's named workflow/* branch through the existing hidden gb-committer child (which already denies push); explicitly never pushes and never touches pre-existing dirty state; holds only inside the loop.
- #4 The base 'Work on exactly one assigned task' single-task rule is preserved verbatim; the only addition is an explicitly charter-scoped exception ('outside an approved charter you remain single-task'). The loop keyword loads the gb-loop skill (TASK-99). Added the decision-2 constraint that the loop must not run in OpenCode auto-approve mode (the ask gate is the stop signal).

Tests: updated the 'retired execution routes' guard to drop `gb loop` from the forbidden regex (now sanctioned) while keeping gb_loop_runtime/production-v2/gb-task-runner/gb-split-reviser/named-resume; added two tests (charter-loop wiring assertions + gb loop permission hygiene). Verified: pnpm typecheck, pnpm check, pnpm test (364 pass, was 362), pnpm build. No docs/init/global-profile changes — those are TASK-101's scope; AGENTS.md left unchanged since decision-2 is still proposed pending the TASK-102 eval.
<!-- SECTION:NOTES:END -->
