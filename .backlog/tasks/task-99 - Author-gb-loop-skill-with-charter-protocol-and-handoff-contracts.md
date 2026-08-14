---
id: TASK-99
title: Author gb-loop skill with charter protocol and handoff contracts
status: To Do
assignee: []
created_date: '2026-08-14 18:40'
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
