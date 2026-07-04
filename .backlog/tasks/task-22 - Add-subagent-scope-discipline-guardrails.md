---
id: TASK-22
title: Add subagent scope-discipline guardrails
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-04 14:29'
updated_date: '2026-07-04 15:40'
labels:
  - workflow
  - forbin
  - agents
dependencies: []
references:
  - TASK-21
documentation:
  - doc-3
  - doc-4
modified_files:
  - src/features/forbin.ts
  - src/features/icculus.ts
  - test/init.test.ts
priority: high
ordinal: 14000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Tighten generated Ghostbox subagent guidance so focused worker agents stay inside their delegated purpose and report scope expansion back to the primary/orchestrating agent instead of pursuing adjacent work on their own. The trigger for this task was observing gb-reviewer broaden a TASK-21 review into documentation freshness checks; that was partly relevant because the task had a Scribe/docs DoD, but it exposed the need for clearer subagent guardrails.

The outcome should preserve selective delegation from TASK-21 while adding a general scope discipline contract for subagents: operate only within explicit prompt scope, treat adjacent discoveries as report-back material, stop when ownership or scope expands, and let the primary agent update plans, Backlog tasks, or delegation prompts. Reviewer-specific guidance should clarify when docs are in review scope and when potential doc drift should be reported as a non-blocking follow-up instead of becoming a broad audit.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Generated subagent guidance includes a shared scope-discipline contract: work only within explicit prompt scope, stay focused on the agent purpose, and avoid turning adjacent discoveries into unapproved work.
- [ ] #2 Subagents are instructed to stop and report back when execution reveals scope expansion, ambiguous ownership, extra files/docs/tasks, forbidden/shared areas, or plan changes that require primary-agent direction.
- [ ] #3 gb-reviewer guidance clarifies that documentation inspection is appropriate only when docs are in the reviewed scope, acceptance criteria/DoD references docs, docs are cited as evidence, or stale docs could materially invalidate the reviewed change; otherwise doc drift is reported as a possible follow-up without broad auditing.
- [ ] #4 gb-builder and gb-tester guidance preserves owned-file/module boundaries and requires reporting conflicts or needed out-of-scope changes instead of editing beyond the delegated slice.
- [ ] #5 Read-only agents gb-scout, gb-librarian, and gb-oracle keep findings scoped to the requested evidence, research, or critique and return recommendations without redefining implementation scope or acceptance criteria.
- [ ] #6 Parent/orchestrator accountability remains explicit: primary agents own plan updates, Backlog scope changes, follow-up task decisions, integration/fan-in verification, and acceptance-criteria completion.
- [ ] #7 Guidance preserves TASK-21 selective delegation behavior and direct-execution escape hatches; the new guardrails should constrain drift without making worker delegation mandatory.
- [ ] #8 Tests cover generated template language for shared subagent scope discipline, reviewer doc-scope limits, builder/tester out-of-scope reporting, read-only agent boundaries, and parent accountability.
- [ ] #9 Verification includes focused Forbin/Icculus template tests plus normal checks appropriate for generated workflow-template changes.
- [ ] #10 Planning split guidance is softened to the hybrid model: Icculus may include a suggested implementation approach when it improves handoff or user review, but Forbin must validate or revise it against current code and owns the executable Backlog Implementation Plan before non-trivial edits or worker delegation.
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Planning refinement added after discussion: do not reopen completed TASK-21 for this nuance. Treat TASK-21 as the completed historical implementation, and implement the hybrid planning split in this follow-up: Icculus can draft a suggested approach, while Forbin validates/revises and owns the executable implementation plan of record.
<!-- SECTION:NOTES:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Before finalization, ask Scribe to assess whether doc-3/doc-4 or a workflow decision need updates for the new subagent scope-discipline policy; write docs or decisions only with explicit approval.
<!-- DOD:END -->
