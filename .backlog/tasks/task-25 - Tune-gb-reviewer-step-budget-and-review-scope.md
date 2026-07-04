---
id: TASK-25
title: Tune gb-reviewer step budget and review scope
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-04 23:44'
updated_date: '2026-07-04 23:47'
labels:
  - forbin
  - workflow
  - review
dependencies: []
modified_files:
  - src/features/forbin.ts
  - test/init.test.ts
priority: high
ordinal: 17000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Improve the managed `gb-reviewer` workflow after recent opencode session review showed that 4 of 5 reviewer invocations reached the configured step cap. The reviewer produced useful findings, including real blockers, so keep the workflow but tune it for reliable final verdicts: increase the max step budget to 18 and narrow the default posture toward blocker-focused finalization rather than exhaustive broad audits.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The managed `gb-reviewer` template sets `steps: 18`, and template/install tests assert the new step budget.
- [ ] #2 Reviewer instructions explicitly prioritize producing the required verdict and final recommendation once material evidence is sufficient, instead of exhausting steps on a broad audit.
- [ ] #3 Reviewer instructions narrow default scope to task-owned or caller-supplied files/diffs, acceptance criteria or stated intent, verification evidence, and material correctness/safety/contract risks.
- [ ] #4 Reviewer instructions discourage rerunning tests unless requested, missing, failed, contradictory, or materially insufficient for the verdict.
- [ ] #5 Reviewer instructions keep documentation outside the reviewed scope non-blocking unless it affects acceptance criteria, safety, public contracts, or verification evidence.
- [ ] #6 Forbin or reviewer guidance encourages review prompts to include owned files, verification already run, exclusions for unrelated dirty files, and a blocker-focused review request.
- [ ] #7 Tests cover the step-budget change and the new scope/finish-verdict guardrails in the generated workflow template.
- [ ] #8 Verification includes focused Forbin template tests plus normal checks appropriate for workflow-template changes.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [ ] #1 Before finalization, ask Scribe to assess whether workflow docs, glossary, risks, or decisions need durable updates; write only with explicit approval.
<!-- DOD:END -->
