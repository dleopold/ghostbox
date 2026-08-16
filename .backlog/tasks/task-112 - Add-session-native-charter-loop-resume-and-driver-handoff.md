---
id: TASK-112
title: Add Backlog-checkpointed Harpua continuation
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-16 03:18'
updated_date: '2026-08-16 05:55'
labels:
  - workflow
  - loop
  - opencode
  - recovery
dependencies:
  - TASK-109
references:
  - TASK-104
  - src/features/forbin.ts
  - src/features/backlog-guidance.ts
  - src/commands/global-profile.ts
  - test/init.test.ts
  - test/global-profile.test.ts
priority: high
type: feature
ordinal: 170000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implement simple user-resumable Harpua execution without a custom resume command or state machine. Harpua uses the current OpenCode checklist while its session exists and writes concise structured progress to the active Backlog task at meaningful boundaries. When the user says continue, Harpua reconciles checklist, Backlog, and Git; in a replacement session it reconstructs the checklist from durable task checkpoints and a lightweight ordered workflow receipt when present. Ambiguous or conflicting evidence stops for one owner decision.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 When Harpua activates a task, it assigns and marks it In Progress when needed, verifies or updates the executable Implementation Plan, and records its place in the approved ordered workflow.
- [x] #2 At every meaningful worker-slice, review, remediation, or deliberate-stop boundary, Harpua records one concise Backlog checkpoint with STATE, EVIDENCE, SURPRISES or DEAD ENDS, REVIEW, and NEXT.
- [x] #3 Checkpoint cadence excludes per-tool and speculative updates; every recorded claim is cross-checked against worker provenance, command exit status, and the current Git diff before the Backlog write.
- [x] #4 Backlog writes use only approved direct CLI forms, preserve existing notes and task semantics, contain no secrets or oversized logs, and remain compatible with Backlog automatic commits.
- [x] #5 For multi-task work, a lightweight workflow receipt records the exact ordered task IDs, workflow branch, no-push rule, mandatory review, and committer routing in durable Backlog context without creating a new runtime file or task.
- [x] #6 A current-user continue instruction in the same OpenCode session resumes from the checklist after reconciling it with the active Backlog task and Git; no extra slash command, terminal command, or approval question is required.
- [x] #7 In a replacement session, continue finds the relevant Harpua-assigned In Progress task, reads its plan and latest checkpoint plus any workflow receipt, inspects branch and Git state, and rebuilds the checklist before dispatching new work.
- [x] #8 If multiple candidate tasks, missing workflow order, ownership conflicts, unexpected dirty paths, stale review evidence, or inconsistent Backlog and Git state make reconstruction ambiguous, Harpua asks one precise owner question and performs no mutation first.
- [x] #9 Continuation never resets history, invents completed work, repeats recorded dead ends without new evidence, expands scope, or treats a checklist entry as proof of implementation or review.
- [x] #10 No /loop-resume command, hidden resumer agent, driver handoff transition, budget-extension mechanism, .gb/loop write, or custom continuation plugin is introduced.
- [x] #11 Focused generated-template and workflow tests cover checkpoint format and cadence, same-session continue, replacement-session reconstruction, ambiguity stops, workflow receipt preservation, Backlog auto-commit compatibility, and absence of retired resume machinery.
- [x] #12 pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass; finalization includes independent review and one documentation-drift line.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Executable Implementation Plan

Classification: ready. TASK-109 and decision-3 establish the Harpua authority and retired-runtime baseline. The current worktree is clean, the generated Harpua template already owns ordered checklists, delegation, review, and committer routing, and this task adds the bounded continuation/checkpoint contract without a runtime state machine.

1. Add reusable Harpua checkpoint and workflow-receipt guidance in `src/features/backlog-guidance.ts`, then compose it into `src/features/forbin.ts`. Specify activation, direct Backlog writes, bounded append-only checkpoints, meaningful cadence, evidence verification, exact receipt fields, and Backlog automatic-commit handling.
2. Expand the managed Harpua template with same-session continue reconciliation; replacement-session discovery and checklist reconstruction from Backlog plus Git; fail-closed ambiguity handling; and prohibitions on custom resume commands, hidden agents, loop state, history rewriting, invented evidence, repeated dead ends, or scope expansion.
3. Update existing focused template/profile tests to prove checkpoint headings and cadence, note preservation, workflow receipt fields, same-session and replacement-session behavior, ambiguity stops, automatic-commit compatibility, and absence of retired machinery. Update only exact stale README or AGENTS workflow guidance if the generated contract creates user-facing drift.
4. Run focused init/global-profile tests, then `pnpm check`, `pnpm typecheck`, `pnpm test`, `pnpm build`, and `git diff --check`. Obtain independent blocker-focused review because the task requires it, remediate verified findings, record criterion evidence, and finalize.

Test disposition: update existing generated-template and global-profile suites; do not add a new suite unless implementation introduces executable logic beyond templates.

Rejected complexity: no ledger, parser, plugin, budget, hidden resumer, terminal resume command, two-way checklist synchronization, or new runtime file. Backlog prose remains durable evidence that Harpua reconciles against Git, not a replacement state machine.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Activation checkpoint

STATE: TASK-112 is In Progress, assigned to @forbin, and classified ready. TASK-109 is Done and decision-3 is accepted. The worktree has no pre-existing changes.
EVIDENCE: Current Harpua source already defines exact ordered checklist scope, one in-progress item, worker delegation, mandatory review, and no-push committer routing. The installed Backlog CLI supports direct plan replacement and bounded note append; Git status reports only the branch as ahead with no dirty paths.
SURPRISES OR DEAD ENDS: The Draft Plan survives. Checkpoints will use direct bounded note appends so prior notes remain intact; a lightweight receipt will live in task context rather than a new file or parser. The first plan write accidentally included terminal formatting escapes and was immediately replaced with clean Markdown; no scope or repository implementation file was affected.
REVIEW: Independent blocker-focused review is required by acceptance criterion 12 after full verification.
NEXT: Implement shared checkpoint/receipt guidance and Harpua continuation behavior, then update focused template tests.

Implementation checkpoint

STATE: The managed Harpua checkpoint, ordered receipt, same-session continuation, replacement-session reconstruction, ambiguity, and retired-runtime exclusion contracts are implemented in source guidance with focused regression coverage and aligned README/AGENTS text.
EVIDENCE: The actual diff is limited to AGENTS.md, README.md, src/features/backlog-guidance.ts, src/features/forbin.ts, and test/init.test.ts. The 230 focused init/global-profile tests passed; pnpm check and git diff --check passed after one formatting-only test correction. Git log distinguishes Backlog automatic task commits through d9f2f46 from the still-uncommitted implementation diff.
SURPRISES OR DEAD ENDS: Replacement reconstruction initially assumed the active task contained the first-task receipt. Inspection corrected the contract so every activation records WORKFLOW POSITION and RECEIPT TASK, and a replacement session follows that reference before rebuilding the checklist. No parser or synchronization mechanism was added.
REVIEW: Full verification and the required independent review remain pending.
NEXT: Run typecheck, full tests, and build; reconcile durable doc-3 through a bounded Scribe handoff if exact drift remains; then obtain independent review.

Review remediation checkpoint

STATE: All four verified findings from the first independent review are remediated and the full project verification suite passes.
EVIDENCE: Activation now verifies every existing plan against current code and replaces stale plans; checkpoint policy requires exactly one append after every meaningful boundary; replacement recovery can reconstruct from a unique current-branch receipt at a verified inter-task boundary with no active task; focused tests assert activation fields, mandatory cadence, exact heading order, and inter-task recovery. Primary reruns passed 230 focused tests, 362 full tests, pnpm check, pnpm typecheck, pnpm build, and git diff --check. The resumed Scribe handoff aligned doc-3 and Backlog search confirms the inter-task boundary text.
SURPRISES OR DEAD ENDS: The active-task-only recovery algorithm was rejected because finalization and next-task activation are not atomic across process interruption. The bounded fallback uses existing receipt, status, branch, and commit evidence and still asks on ambiguity; it does not add persistent runtime state.
REVIEW: First verdict was changes-requested. All must-fix claims were verified and addressed; a fresh blocker-focused re-review is required.
NEXT: Obtain fresh independent review, verify its claims, then finalize only if no blockers remain.

Validation checkpoint

STATE: TASK-112 is implementation-complete and blocker-free after fresh independent re-review. The implementation diff remains limited to the five intended files, and durable doc drift is reconciled separately through Backlog automatic commits.
EVIDENCE: Criteria 1-5 are proven by generated-template assertions for assignment/In Progress activation, current-code plan verification, WORKFLOW POSITION and RECEIPT TASK, exact ordered checkpoint headings and mandatory cadence, direct append-notes preservation, evidence cross-checking, automatic-commit distinction, and all receipt fields. Criteria 6-9 are proven by assertions for plain same-session continue, replacement reconstruction from active-task reference or unique inter-task receipt, deterministic checklist correction, one-question ambiguity stops, stale-review invalidation, no repeated work or dead ends, and no scope expansion. Criterion 10 is proven by generated exclusions for .gb/loop, gb loop, /loop-resume, hidden resumer, plugin, budgets, driver handoff, parser, and state machine. Criterion 11 is proven by 230 focused template/profile tests. Criterion 12 is proven by 362 full tests, pnpm check, pnpm typecheck, pnpm build, git diff --check, and a fresh gb-reviewer pass with no findings. Git status confirms only AGENTS.md, README.md, src/features/backlog-guidance.ts, src/features/forbin.ts, and test/init.test.ts are dirty; Backlog task/doc commits remain separate from the uncommitted implementation.
SURPRISES OR DEAD ENDS: The first review exposed stale-plan, cadence, inter-task recovery, and test-strength gaps; all were remediated without introducing runtime machinery. No unresolved finding remains.
REVIEW: Final fresh verdict pass; no must-fix, should-fix, or nit findings.
NEXT: Check all acceptance criteria, write the final summary, move TASK-112 to Done, and stop.

Documentation drift: resolved in README.md, AGENTS.md, and doc-3; decision-3 remains accurate and historical records remain unchanged.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented Backlog-checkpointed Harpua continuation without a custom runtime. The managed Harpua template now verifies activation plans against current code, records workflow position and receipt ownership, appends exactly one evidence-checked checkpoint at every meaningful boundary, preserves existing notes, distinguishes Backlog automatic commits, and stores the exact ordered receipt fields in the first task.

Plain same-session continue now reconciles checklist, Backlog, and Git before dispatch. Replacement sessions rebuild from the active task receipt reference or, at a verified inter-task boundary, a unique current-branch receipt whose task and commit evidence proves work remains. Ambiguity stops before mutation; deterministic checklist divergence is corrected; stale review is invalidated. No ledger, parser, plugin, custom budget, resume command, hidden resumer, state machine, or .gb/loop continuation access was introduced.

Verification: 230 focused init/global-profile tests and 362 full tests passed; pnpm check, pnpm typecheck, pnpm build, and git diff --check passed. The first independent review found four blockers, all were remediated, and a fresh review passed with no findings. Changed implementation files: AGENTS.md, README.md, src/features/backlog-guidance.ts, src/features/forbin.ts, and test/init.test.ts. Backlog task/doc automatic commits remain separate from the uncommitted implementation diff.

Documentation drift: resolved in README.md, AGENTS.md, and doc-3; decision-3 remains accurate and historical records remain unchanged.

Remaining risk: real same-session interruption and replacement-session behavior still requires the dedicated TASK-110 end-to-end evaluation.
<!-- SECTION:FINAL_SUMMARY:END -->
