---
id: TASK-99
title: Author gb-loop skill with charter protocol and handoff contracts
status: Done
assignee: []
created_date: '2026-08-14 18:40'
updated_date: '2026-08-14 20:52'
labels: []
dependencies:
  - TASK-97
priority: high
ordinal: 157000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Source template for the gb-loop skill defining the model-owned side of decision-2. Covers: charter construction (closed user-approved task set, budgets, git policy, dependency ordering, dirty-worktree refusal), fixed dispatch skeletons per worker role including a report contract section, structured checkpoint note contract (state with evidence, surprises, dead ends with reasons, concrete next step), worker result-block plus ground-truth cross-check rule, mandatory gb-reviewer gate procedure, reconcile step procedure with the three bounded outcomes, park rules, batched Scribe handoff, and the end-of-loop report format.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Charter protocol requires explicit user approval of the task set and budgets before any execution, and the loop can finish early but never add goals
- [x] #2 Dispatch skeletons extend the existing CONTEXT/BACKLOG CONTEXT/GOAL/REQUEST/OUTPUT/MUST NOT structure with task/slice identity and a report contract
- [x] #3 Checkpoint note contract mandates the four structured fields and is written at every slice boundary via the backlog CLI
- [x] #4 Skill instructs the orchestrator to act on worker results only after cross-checking the git diff and rerunning named verification commands
- [x] #5 Reconcile procedure permits reference and plan-hint edits only, requires recorded no-impact results, and parks or stops on invalidation
- [x] #6 needs-split, unsafe, ungranted ask gates, and budget exhaustion each map to a defined park or stop behavior
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Draft Plan (advisory — written at planning time from the decision-2 design discussion; verify against current code at activation).

Findings:
- Charter protocol: closed user-approved task set with dependency ordering resolved at charter time; explicit budgets (default two review-fix cycles per task, bounded worker sessions per task); git policy naming a workflow/* branch; refusal to start over a dirty unrelated worktree; the loop finishes early but never adds goals.
- Checkpoint note contract, written via the backlog CLI at every slice boundary, four fields: state with verification evidence, surprises that contradicted the plan, dead ends with reasons (highest-value field for resume), and a concrete next step. Written like a shift-change log for a reader with no prior context — on crash resume there is no live model to ask.
- Dispatch skeletons extend the existing CONTEXT/BACKLOG CONTEXT/GOAL/REQUEST/OUTPUT/MUST NOT structure with task/slice identity and a report contract section describing the required fenced result block.
- Result handling: the orchestrator acts only after cross-checking claimed files against the actual git diff scoped to the slice's owned files and rerunning the named verification command. Missing or unparseable result block: one re-request, then park the slice.
- Reconcile procedure: examine downstream charter dependents only; outcomes are recorded no-impact, bounded edit (references and plan hints; intent and acceptance-criteria semantics unchanged; logged in the dependent's notes), or invalidated (park; stop the loop if load-bearing). Non-charter dependents get end-of-loop report lines, never edits. When dependencies are undeclared, fall back to scanning all remaining charter tasks and note that mode in the report.
- Template lives in src/features/ alongside gb-parallel-waves; coordinate with the loop permission forms defined in TASK-97.

Ruled out:
- A charter-scoped loop log side channel for cross-task context — reconciliation writes learnings directly into the downstream tasks that will be read at execution time.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Authored the gb-loop skill template (src/features/forbin.ts, gbLoopSkillTemplate, forbin managed marker) and registered it as a global-profile artifact (src/commands/global-profile.ts skillArtifacts -> skills/gb-loop/SKILL.md). Global-only like the loop plugin; no legacy project copy to retire.

Skill content covers the model-owned side of decision-2: charter protocol (closed user-approved existing-task set, dependency ordering at charter time, explicit approval of task set + budgets, workflow/* branch never pushed, dirty-worktree refusal, finish-early-never-add-goals) via gb loop init; per-task loop; dispatch skeletons extending CONTEXT/BACKLOG CONTEXT/GOAL/REQUEST/OUTPUT/MUST NOT with TASK/SLICE identity and a REPORT CONTRACT fenced result block; four-field checkpoint note contract (STATE/SURPRISES/DEAD ENDS/NEXT) recorded via gb loop checkpoint --note into the disposable ledger AND mirrored to the durable parent Backlog notes; worker-result cross-check (git diff --name-only scoped to owned files + rerun named verification; one re-request then park on missing/unparseable block); mandatory gb-reviewer gate (>=1 gb loop checkpoint --review before --finalize, bounded by review budget); reconcile procedure (downstream charter tasks only, no-impact/bounded-edit/invalidated via gb loop reconcile --dependent, undeclared-deps scan-all fallback noted in report, final task still records an empty reconcile); park/stop rules for needs-split/unsafe/ungranted-ask-gate/budget-exhaustion; batched single Scribe handoff at loop end; end-of-loop report format.

Aligned to the shipped gb loop CLI surface (init/status/checkpoint --review|--finalize|--note/reconcile --dependent/advance/park) and its state-machine gates from TASK-97/98 rather than the Draft Plan's default budget number (CLI defaults 10 iterations / 3 review cycles).

Tests: added skills/gb-loop/SKILL.md install assertion and bumped the global-profile artifact count 22->23 in test/global-profile.test.ts. Verified: pnpm typecheck, pnpm check, pnpm test (362 pass), pnpm build.

Deviation from AC#3 wording (spec-vs-code reconciliation): AC#3 says the four-field checkpoint note is written 'via the backlog CLI'. That wording predates the TASK-97/98 ledger design. The shipped code-generated continuation (loop-continuation.ts buildContinuationPrompt -> latestCheckpointNote) reads the note verbatim from the disposable .gb/loop/state.json ledger, never from Backlog; the plan is what comes from Backlog. Making the CLI read the note back out of Backlog would require parsing agent prose, which decision-2 forbids. So the skill makes the ledger the note's single home (gb loop checkpoint --note) and reserves Backlog for the normal finalization summary at task end, not a per-slice mirror. The four structured fields and the every-slice-boundary cadence (the substance of AC#3) are preserved; only the store changed to match the shipped resume seam.
<!-- SECTION:NOTES:END -->
