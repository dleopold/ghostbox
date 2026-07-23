---
id: TASK-66
title: Add bounded autonomous remediation to the Forbin loop
status: In Progress
assignee: []
created_date: '2026-07-22 17:16'
updated_date: '2026-07-23 19:29'
labels:
  - forbin
  - loop
  - workflow
  - review
  - remediation
dependencies: []
references:
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - src/features/agents.ts
  - test/init.test.ts
  - README.md
priority: high
type: feature
ordinal: 60000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Extend /forbin-loop so concrete, in-scope review blockers can be repaired autonomously by fresh task workers while project-direction, security, permission, destructive, irreversible, scope-expanding, or materially ambiguous decisions remain owner-gated. The loop must retain serial dependency behavior, accepted cumulative worktree attribution, visible progress, bounded retry limits, and reviewer independence. Before any implementation file edit, the assigned worker must present the proposed controller state machine, repair policy options and defaults, automatic-repair eligibility rules, owner-decision gates, task-status lifecycle, retry budget, worker roles, and affected generated workflow surfaces for interactive review and obtain explicit current-user approval.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Before any implementation file edit, the worker presents the complete proposed remediation contract and affected surfaces for interactive review; implementation proceeds only after explicit current-user approval of that exact proposal, and changed proposals require renewed approval.
- [x] #2 The loop provides an explicit bounded remediation policy with documented default, ask, and disabled behavior, a finite per-task attempt budget, and no unbounded mode.
- [x] #3 Concrete reviewer must-fix findings that map to existing acceptance criteria or established repository policy, stay within owned task scope, require no owner decision, and have a bounded correction plus known verification path can dispatch a fresh remediation worker instead of immediately stopping the queue.
- [x] #4 Ambiguous product or project direction, changed public-contract choices not already settled, security or permission policy, authentication or secrets, destructive or irreversible operations, migrations, production or shared data, external effects, dependency changes, scope expansion, acceptance-criteria changes, material verification uncertainty, and exhausted remediation budgets pause or stop for owner input rather than being repaired autonomously.
- [x] #5 Review-required tasks remain unfinalized while review or remediation is pending; remediation workers may reopen a prematurely finalized task, update only its implementation plan and notes as needed, and must not alter scope, acceptance criteria, dependencies, or create tasks without explicit authorization.
- [x] #6 After each autonomous repair, focused verification and a fresh read-only review run before task finalization; reviewer pass permits finalization and queue continuation, while failed, blocked, unsafe, scope-expanding, unclear, or budget-exhausted remediation preserves normal downstream skip behavior.
- [x] #7 The controller visibly reports remediation eligibility, finding-to-criterion mapping, attempt count and limit, worker transitions, verification, re-review, owner-decision pauses, and final dependency implications without streaming scratch context.
- [x] #8 Worktree attribution, Backlog auto-commit auditing, direct UI-check authorization, split and parent-reconciliation semantics, commit and push restrictions, and one-active-worker serial execution remain unchanged during remediation cycles.
- [x] #9 Reviewer and worker structured summaries expose enough evidence to classify findings conservatively, including criterion references, exact evidence, correction clarity, scope impact, owner-decision domains, verification requirements, and remediation result.
- [x] #10 Canonical policy sources, managed Forbin controller and worker templates, generated artifacts, compact AGENTS guidance, README, relevant durable workflow and risk documentation, and focused tests remain synchronized.
- [x] #11 Tests cover successful bounded repair and queue continuation, review pass finalization, ask and disabled policies, owner-decision gates, security and direction gates, premature-Done reopening, retry exhaustion, repeated findings, remediation failure, worktree attribution, Backlog status lifecycle, and downstream skips; focused tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Record the explicit interactive approval evidence for the exact pre-implementation remediation contract before any implementation file edit.
- [x] #2 Final review confirms the implemented behavior matches the interactively approved contract or records renewed approval for every material contract change.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Approved contract and implementation plan:

1. Pre-implementation gate and baseline. Keep TASK-66 unimplemented until the current-user approval evidence below is recorded. On pickup, re-read the task and current code, classify preflight, mark the task In Progress, assign the worker, inspect the clean invocation baseline and accepted worktree state, and renew approval before edits if any material contract detail changes.

2. Canonical remediation policy and deterministic evaluator. Add one canonical policy source for `repair=bounded`, `repair=ask`, and `repair=off`; omission defaults to bounded and no unbounded mode exists. Use pass five as a visible extended-remediation checkpoint without pausing, and set a hard maximum of twelve remediation-worker passes per task. Add a versioned pure TypeScript envelope and `gb loop evaluate-remediation --input <json>` support command that validates structure and returns an exact action such as finalize, automatic repair, approval required, disabled, owner required, ineligible, no progress, regression, per-finding exhausted, or task budget exhausted, plus non-blocking warning codes. The controller must follow that result and must not improvise retries. Mechanical validation must disclose that it cannot prove semantic mappings.

3. Progress and circuit-breaker contract. One remediation pass handles the complete validated batch of eligible must-fix findings. Each fresh follow-up reviewer compares stable finding keys and exact prior evidence and classifies prior findings as resolved, narrowed, unchanged, or regressed, while identifying distinct new findings. Another pass is allowed only when at least one prior blocker is objectively resolved or narrowed and no blocker regressed. Narrowed requires smaller exact residual evidence with a still-bounded correction or objectively improved named verification. File edits, recommendation rewording, changed keys for equivalent evidence, and unchanged check reruns are not progress. An unchanged finding may remain while the batch makes objective progress elsewhere, but the same stable finding may remain unresolved for at most four remediation passes from its first appearance, including passes where it narrows. No-progress, regression, failed verification, owner gates, unsafe or expanded scope, per-finding exhaustion, or remaining blockers after pass twelve stops immediately.

4. Novel findings. Distinct new must-fix findings may join a later repair batch only when they independently map to existing criteria or established policy, remain within the owned correction envelope, require no owner decision, have bounded fixes and known verification, and the preceding pass made objective progress. New finding keys in three consecutive re-reviews produce a visible novelty warning, not a pause or stop. Equivalent evidence under a changed key is unchanged rather than novel. Novelty becomes terminal only when it is actually regression, scope expansion, owner-gated work, verification uncertainty, or another ordinary stop condition; the twelve-pass outer bound remains the final runaway fuse.

5. Eligibility and owner gates. Require every blocker in a review batch to provide a stable key, exact evidence, an existing acceptance-criterion or established-policy mapping, a bounded correction, owned-task scope, fresh queue/task state, accepted worktree attribution, and a known focused verification path. Automatic handling is all-or-nothing for the batch. Never auto-repair task creation, task scope, acceptance criteria, or dependency changes. Project direction, unsettled public-contract choices, security, permissions, authentication, secrets, destructive or irreversible work, migrations, production or shared data, external effects, dependency changes, scope expansion, acceptance-criteria changes, and material verification uncertainty remain owner-gated and preserve normal stop/skip semantics.

6. Explicit task lifecycle and fresh roles. `execute-task` and parent reconciliation leave review-required work In Progress and return `review-ready`. Review bypass or a reviewer pass dispatches a fresh `finalize-task` worker; only that role completes acceptance criteria, final summary, and Done status after re-reading the reviewed snapshot and verification. `remediate-task` receives only the validated repair envelope, may reopen a prematurely Done task, may update only its implementation plan and notes among task metadata, performs bounded implementation edits and focused verification, cannot split or widen scope, and returns for a fresh independent review. Blocked, failed, unsafe, unclear, regressed, no-progress, per-finding-exhausted, and task-budget-exhausted outcomes leave the task unfinalized and propagate existing downstream skips.

7. Tight-context workflow surfaces. Add a managed lazy `gb-forbin-remediation` skill containing detailed review triggers, envelope schemas, eligibility and progress rules, role procedures, owner gates, and warning meanings. Load it only for review-ready, remediation, or finalization handling. Keep standing controller and worker prompts to the mode/default, a compact generated transition contract, the skill trigger, role names, and terminal vocabulary. Move the existing expanded review-trigger and result-taxonomy details out of default bodies rather than duplicating them. Enforce body ceilings of 170 lines for `gb-forbin-loop`, 120 for `gb-task-runner`, 55 for `gb-reviewer`, and 90 for the lazy skill; keep compact AGENTS guidance to one sentence.

8. Source, generated, and documentation synchronization. Update `src/features/forbin-policy.ts`, add `src/commands/forbin-remediation.ts`, wire `src/program.ts`, extend controller command permissions in `src/features/permissions.ts`, update `src/features/forbin.ts` and `src/features/agents.ts`, install and regenerate the managed skill and affected `.opencode` agents, and synchronize README, AGENTS.md, doc-3 workflow guidance, and doc-4 glossary/risk guidance. Preserve worktree attribution, Backlog auto-commit auditing, direct UI-check authorization, split/materialization/parent reconciliation semantics, commit restrictions, and serial one-active-worker execution.

9. Regression defense and finalization. Add focused pure evaluator/state-transition tests covering bounded success and queue continuation, no-review and reviewer-pass finalization, ask/off modes, the pass-five warning, pass-twelve exhaustion, four-pass per-finding exhaustion, progressing repeated findings, unchanged findings alongside batch progress, true no-progress, regression, distinct eligible new findings, three-review novelty warnings, re-keyed equivalent evidence, all owner gates, premature-Done reopening, remediation failure, accepted worktree inheritance, task status lifecycle, and downstream skips. Test boundaries at limit minus one, limit, and limit plus one. Update template/install/synchronization and line-budget assertions. Run focused tests, `pnpm check`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `git diff --check`. Run a fresh blocker-focused final review; remediate only under the approved contract, and obtain renewed current-user approval before implementing any material contract change.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Pre-implementation approval evidence (2026-07-22): the current user interactively reviewed the proposed controller state machine, `repair=bounded|ask|off` policy, deterministic evaluator, eligibility and owner gates, task-status lifecycle, fresh worker roles, affected surfaces, lazy-context design, and verification plan. The user selected bounded as the default, a finite ceiling of five remediation passes per task, and immediate stop after a pass with no objective progress. The user then explicitly selected “Approve revised contract.” Multiple passes may address the same finding only while fresh review evidence shows it is resolved or objectively narrowed; unchanged or regressed findings stop immediately. No implementation file edits occurred before this approval. Any material change to this recorded contract requires a new exact proposal and renewed current-user approval before implementation.

Renewed pre-implementation approval evidence (2026-07-22): after reviewing whether the original five-pass hard cap was too conservative, the current user approved updating TASK-66 to allow substantially more autonomous convergence. The approved amendment makes pass five a visible warning without pausing, sets twelve remediation passes as the hard per-task maximum, limits one stable finding to four unresolved passes, and stops immediately on true no-progress or regression. New eligible findings may continue through the ordinary bounded workflow; new findings in three consecutive re-reviews produce a warning only, not a stop. Equivalent evidence under a new key is unchanged rather than novel. This amendment supersedes the earlier five-pass hard-limit decision. No TASK-66 implementation edits occurred before this renewed approval; any further material contract change still requires a new exact proposal and current-user approval.

Parent reconciliation completed after all five generated children reached Done. Two bounded parent remediation passes resolved missing progress/re-key semantics and deterministic repair-mode selection. Final integrated verification passed: 244 focused remediation/init/worktree tests, 386/386 full tests, pnpm check, pnpm typecheck, pnpm build, git diff --check. Fresh parent gb-reviewer verdict: pass; AC #1-#11 and DoD #1-#2 all met with no unapproved material contract change.
<!-- SECTION:NOTES:END -->

## Comments

<!-- COMMENTS:BEGIN -->
author: @icculus
created: 2026-07-23 17:22
---
Formalization review: the recorded approved remediation contract, owner gates, role boundaries, state transitions, affected surfaces, and verification matrix are already executable. No material plan or acceptance-criteria change was made, preserving the existing approval evidence. TASK-70 and TASK-68 now depend on this task so later loop documentation and resume work consume its finalized taxonomy.
---
<!-- COMMENTS:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented the approved bounded autonomous remediation lifecycle for /forbin-loop. Added deterministic repair=bounded|ask|off selection and strict evaluate-remediation v1 policy, finite progress/budget gates, owner-decision safeguards, review-ready/remediate/re-review/finalize roles, legitimate review bypass, exact evidence envelopes, preserved worktree/split/UI/commit invariants, lazy managed remediation skill, synchronized generated artifacts/README/AGENTS/doc-3/doc-4, and complete boundary regressions. Final verification passed: 244 focused tests, 386/386 full tests, pnpm check, pnpm typecheck, pnpm build, git diff --check, and fresh parent review. Documentation drift: none identified.
<!-- SECTION:FINAL_SUMMARY:END -->
