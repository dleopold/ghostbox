---
id: TASK-40
title: Redesign designer around approved project design directions
status: To Do
assignee:
  - '@forbin'
created_date: '2026-07-16 16:11'
labels:
  - frontend
  - design
  - designer
  - workflow
dependencies:
  - TASK-39
priority: high
ordinal: 32000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Redesign the generated primary designer agent and gb-frontend-design skill for high-quality, consistent, project-specific UI design with newer capable models. Keep the agent prompt lean and process-oriented, place reusable craft doctrine and direction lenses in the skill, require user participation in unresolved top-level direction, and use the Scribe contract from TASK-39 for durable Project UI Style Guide maintenance. Preserve project uniqueness, creative latitude, model neutrality, managed-file safety, and the existing browser-debug boundary. The suggested implementation approach is advisory; Forbin should validate it against current code and may revise the executable implementation plan without changing the approved outcomes.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The generated designer agent reads the canonical Project UI Style Guide when available, follows approved guidance without repeatedly reopening settled choices, and identifies genuine conflicts or missing top-level decisions before implementation.
- [ ] #2 For new products, major redesigns, or unresolved project direction, the designer presents two or three coherent style tiles using comparable content and obtains user approval before committing to a direction; bounded work under an established guide does not require this exercise.
- [ ] #3 The gb-frontend-design skill defines Precise Product Minimalism as the default recommendation plus Premium Dimensional, Warm Editorial, and Expressive Tech direction lenses, while allowing projects to blend lenses or define a different direction.
- [ ] #4 Direction lenses remain optional starting vocabularies rather than fixed themes, palettes, component kits, or restrictions, and the selected project direction plus deviations are recorded in the Project UI Style Guide.
- [ ] #5 The design doctrine emphasizes clarity, hierarchy, purposeful visual devices, coherent systems, useful information density, responsive behavior, accessibility, complete interaction states, and project-specific distinctiveness; gradients, rounded surfaces, cards, depth, animation, playfulness, and other techniques are judged by purpose and execution rather than categorically prohibited.
- [ ] #6 The designer retains creative latitude inside an approved direction but requests explicit user approval for a project-wide direction change and distinguishes extensions, revisions, and local exceptions.
- [ ] #7 The designer can delegate directly to Scribe with the structured handoff established by TASK-39 without receiving broad access to unrelated subagents or writing Backlog Markdown directly.
- [ ] #8 When Backlog or Scribe support is unavailable, the designer continues the design task safely, reports that durable persistence is unavailable, and returns a structured style-guide handoff instead of creating an unmanaged substitute.
- [ ] #9 Generated designer and skill templates remain provider-neutral, retain Ghostbox managed frontmatter and unmanaged-overwrite protection, and keep ordinary design work separate from opt-in gb-ui-debug browser verification or debugging.
- [ ] #10 Tests cover style-guide discovery guidance, user decision gates, style-tile conditions, direction lenses, Scribe delegation permissions, graceful missing-support behavior, model neutrality, browser boundaries, and managed-template safety.
- [ ] #11 README, compact AGENTS guidance, and relevant Backlog workflow and glossary docs describe the updated designer workflow; normal verification includes focused init/template tests, pnpm check, pnpm typecheck, and pnpm test.
- [ ] #12 The final summary includes a one-line documentation-drift assessment; after this two-task initiative is complete, run /map-repo once for milestone-level documentation review rather than running it per task, and do not instruct agents to archive completed work.
<!-- AC:END -->
