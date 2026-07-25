---
id: TASK-72
title: Make Forbin the sole loop-mode controller
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-24 22:07'
updated_date: '2026-07-25 05:00'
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
Make primary Forbin the sole in-session controller for dependency-aware loop execution through a lazily loaded loop-mode skill. `/loop` is the only managed slash-command entry and targets primary Forbin; the same mode may also be entered from a clear current-user request to execute named tasks in loop mode or from a validated standalone ordered task chain such as `TASK-1 -> TASK-2`. Normalize every accepted entry into one explicit authorization and queue envelope before work begins, while rejecting ambiguous mentions, examples, malformed chains, and unsafe task or dependency state. Retire the managed `/forbin-loop` command and `gb-forbin-loop` agent without touching unmanaged files. Preserve normal single-task Forbin behavior, correction-plus-resume safeguards, the lightweight gb-builder boundary for root-owned parallel waves, and all established loop safety contracts.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 `/loop` is the sole managed slash command for loop execution, targets primary `forbin` with `subtask: false`, requires the managed loop-mode skill before queue work, and never dispatches or impersonates a separate `gb-forbin-loop` controller.
- [x] #2 Primary Forbin enters the same loop mode from exactly three current-user execution forms: `/loop` with its arguments, an unambiguous instruction to execute named tasks in loop mode, or a standalone ordered chain of valid Backlog task IDs using `->`, including valid dotted subtask IDs.
- [x] #3 Mere mention of loop mode, quoted or code-form examples, hypothetical chains, multiple unordered task IDs, ordinary single-task requests, ambiguous continuation language, malformed arrows, duplicate or self-linked IDs, unknown tasks, cycles, and dependency-incompatible order do not start queue work; ambiguity pauses for owner clarification rather than inferring authority.
- [x] #4 Every accepted entry is normalized before work into the exact ordered requested root IDs and effective review, split, and repair options; dependency expansion preserves root intent without bypassing prerequisites, widening scope, or treating chain order as authority to override Backlog state.
- [x] #5 An exact same-conversation correction-plus-resume request can complete and finalize one named corrective task, validate the existing ordered-root and effective-option authorization envelope, consume authorization at the first loop-mode transition, and continue in the same root Forbin session without an implicit retry, replay-prevention claim, or fresh-controller requirement.
- [x] #6 Normal Forbin remains single-task by default and loads the loop-mode contract only after a validated `/loop`, explicit loop-mode instruction, ordered-chain request, or correction-plus-resume entry; the standing prompt stays within its enforced body budget and does not duplicate the controller contract.
- [x] #7 Root Forbin owns every loop-related depth-1 dispatch and has only the required worker routes; gb-task-runner cannot invoke subagents, gb-builder remains a separate root-only implementation-slice worker for explicit parallel waves, and no generated workflow instructs or permits a depth-2 worker path.
- [x] #8 The managed `/forbin-loop` command and `gb-forbin-loop` agent are removed safely while unmanaged files at either path are preserved; obsolete controller-only model policy is conservatively migrated to Forbin when needed or removed when redundant, existing Forbin choices are preserved, customized legacy configuration is not overwritten, and repeated initialization is idempotent.
- [x] #9 Queue identity and dependency reconstruction, serial execution, split validation and bounded revision, review and remediation, final-phase documentation routing, direct UI-check opt-in and evidence, task finalization, downstream skips, unrelated-change preservation, and commit or push restrictions behave identically for every normalized loop entry.
- [x] #10 Focused tests cover `/loop` routing and lazy skill loading, positive and negative natural-language recognition, valid and invalid ordered chains, normalization and authorization, same-session correction-plus-resume, permission boundaries, managed command and agent retirement, model-policy migration, prompt budgets, generated synchronization, and absence of depth-2 routes; source templates, generated artifacts, README, compact guidance, and durable docs use primary Forbin loop-mode terminology; pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Final summary records the in-session controller and permission model, managed-agent and model-policy migration results, verification evidence, and a one-line documentation-drift assessment; use normal Backlog finalization without archiving and recommend /map-repo after the milestone.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Preflight: ready (single coherent loop-controller relocation subsystem). 2. permissions.ts: remove obsolete FORBIN_LOOP_CONTROLLER_BASH_PERMISSIONS. 3. forbin.ts: replace gbForbinLoopTemplate with managed loop-mode skill template (.opencode/skills/gb-forbin-loop/SKILL.md) carrying the full controller contract; replace forbin-loop command with /loop command (agent: forbin, subtask: false, requires loop-mode skill); retire managed agent/gb-forbin-loop.md and command/forbin-loop.md via staleManagedFiles preserving unmanaged files; update forbinAgentTemplate (task permissions swap gb-forbin-loop for gb-task-runner+gb-split-reviser, compact three-form entry recognition + negative cases + normalization envelope + same-session correction-plus-resume, /loop terminology, stay within body budget); gb-task-runner loses all subagent routes (AC7). 4. model-policy.ts: drop gb-forbin-loop policy; conservative legacy migration to forbin (preserve existing forbin choices and customized legacy config, remove redundant policy-only entry). 5. agents.ts compact FORBIN_GUIDANCE to /loop terminology. 6. README sync (4 spots). 7. test/init.test.ts: update 18 forbin-loop references, template/install lists, permission boundary tests, add AC10 focused coverage (routing, lazy skill, NL recognition, chains, normalization, same-session resume, retirement, migration, budgets, generated sync, no depth-2 routes). 8. Regenerate .opencode artifacts via init. 9. Verify: focused vitest, pnpm check, typecheck, test, build, git diff --check; return review-ready.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Resumed the partial migration. Replaced stale loop-agent/command test assumptions with primary-Forbin plus lazy-skill coverage; added positive/negative entry recognition, managed/unmanaged retirement, model-policy migration/preservation, permission-depth boundaries, prompt budgets, and generated synchronization assertions. Regenerated forbin artifacts: /loop and gb-forbin-loop skill added; managed /forbin-loop command and gb-forbin-loop agent removed; opencode model policy migrated to primary forbin. Focused forbin tests (57) and resume tests (22) pass; typecheck passes. Coverage disposition: update existing workflow tests and add focused migration/recognition regressions because public workflow, permissions, and generated artifacts changed.

Final validation: focused Forbin/permission suite passed (61 tests); resume suite passed (22 tests); pnpm check, pnpm typecheck, pnpm test (402/402), pnpm build, and git diff --check passed. Independent review required two bounded remediation rounds: clarified correction-plus-resume as a non-entry same-session continuation, closed direct/wrapped/path-qualified OpenCode depth-2 routes for gb-task-runner while preserving pnpm scripts, and preserved/rejected non-object Forbin model config. Final fresh reviewer verdict: pass, zero findings. One automatic bounded Scribe handoff updated doc-1, doc-3, and doc-4; rereads confirm primary Forbin, /loop, three normalized entries, and same-session continuation terminology. Direct UI check not requested.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Made primary Forbin the sole in-session loop controller. The managed /loop command targets forbin with subtask:false and lazily loads the gb-forbin-loop skill; exactly three normalized entry forms share one queue contract, while correction-plus-resume is a one-use same-root-session continuation rather than another entry. Retired only managed /forbin-loop and gb-forbin-loop artifacts, preserved unmanaged files, and conservatively migrated policy-only legacy model settings without overwriting existing/customized or invalid Forbin configuration. Root Forbin owns loop dispatch; gb-task-runner denies task delegation and direct, wrapped, and path-qualified OpenCode spawning while retaining declared pnpm workflows. Source templates, generated artifacts, README, compact guidance, opencode policy, doc-1, doc-3, and doc-4 are synchronized. Verification: focused Forbin/permission tests (61), resume tests (22), pnpm check, pnpm typecheck, pnpm test (402/402), pnpm build, and git diff --check passed; final independent review passed with zero findings after bounded remediation. Documentation-drift assessment: no durable drift remains after one bounded Scribe handoff to doc-1/doc-3/doc-4. Recommend /map-repo after the milestone.
<!-- SECTION:FINAL_SUMMARY:END -->
