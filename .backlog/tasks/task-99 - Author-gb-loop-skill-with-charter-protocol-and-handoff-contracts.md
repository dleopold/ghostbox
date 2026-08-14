---
id: TASK-99
title: Author gb-loop skill with charter protocol and handoff contracts
status: To Do
assignee: []
created_date: '2026-08-14 18:40'
updated_date: '2026-08-14 20:09'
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
- [ ] #1 Charter protocol requires explicit user approval of the task set and budgets before any execution, and the loop can finish early but never add goals
- [ ] #2 Dispatch skeletons extend the existing CONTEXT/BACKLOG CONTEXT/GOAL/REQUEST/OUTPUT/MUST NOT structure with task/slice identity and a report contract
- [ ] #3 Checkpoint note contract mandates the four structured fields and is written at every slice boundary via the backlog CLI
- [ ] #4 Skill instructs the orchestrator to act on worker results only after cross-checking the git diff and rerunning named verification commands
- [ ] #5 Reconcile procedure permits reference and plan-hint edits only, requires recorded no-impact results, and parks or stops on invalidation
- [ ] #6 needs-split, unsafe, ungranted ask gates, and budget exhaustion each map to a defined park or stop behavior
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
