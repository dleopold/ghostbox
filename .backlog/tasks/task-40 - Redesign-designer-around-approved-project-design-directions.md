---
id: TASK-40
title: Replace designer agent with Tela and redesign project direction workflow
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-16 16:11'
updated_date: '2026-07-16 18:11'
labels:
  - frontend
  - design
  - tela
  - workflow
  - migration
dependencies:
  - TASK-39
priority: high
ordinal: 32000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Fully replace the generated designer agent identity with Tela, Ghostbox product design and frontend craft agent, while redesigning the agent and gb-frontend-design skill for high-quality, consistent, project-specific UI design with newer capable models. Keep the Tela prompt lean and process-oriented, place reusable craft doctrine and direction lenses in the skill, require user participation in unresolved top-level direction, and use the Scribe contract from TASK-39 for durable Project UI Style Guide maintenance. Include safe migration of managed files and repository model policy from designer to tela so existing user configuration is not silently lost or converted into a promptless stale agent. Preserve project uniqueness, creative latitude, provider neutrality, managed-file safety, and the existing browser-debug boundary. The suggested implementation approach is advisory; Forbin should validate it against current code and may revise the executable implementation plan without changing the approved outcomes.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The generated primary agent is fully identified and documented as Tela, Ghostbox product design and frontend craft agent; the installed agent path and selectable identifier are .opencode/agent/tela.md and tela rather than designer.
- [ ] #2 The frontend installer removes the obsolete .opencode/agent/designer.md only when Ghostbox managed ownership is proven, preserves unmanaged files and conflicting unmanaged Tela files, and reports conflicts without destructive overwrite.
- [ ] #3 Repository model policy changes from agent.designer to agent.tela with the approved Terra/high default, and migration preserves existing user-selected designer model and variant values when safe, does not overwrite existing Tela choices, preserves unrelated configuration, and avoids leaving an accidental promptless stale designer agent.
- [ ] #4 Model management examples and user-facing references use gb model set tela <provider/model>; stale designer identity references are removed from current templates, tests, README, AGENTS guidance, and durable docs except where explicitly needed to explain migration.
- [ ] #5 Tela reads the canonical Project UI Style Guide when available, follows approved guidance without repeatedly reopening settled choices, and identifies genuine conflicts or missing top-level decisions before implementation.
- [ ] #6 For new products, major redesigns, or unresolved project direction, Tela presents two or three coherent style tiles using comparable content and obtains user approval before committing to a direction; bounded work under an established guide does not require this exercise.
- [ ] #7 The gb-frontend-design skill defines Precise Product Minimalism as the default recommendation plus Premium Dimensional, Warm Editorial, and Expressive Tech direction lenses, while allowing projects to blend lenses or define a different direction.
- [ ] #8 Direction lenses remain optional starting vocabularies rather than fixed themes, palettes, component kits, or restrictions, and the selected project direction plus deviations are recorded in the Project UI Style Guide.
- [ ] #9 The design doctrine emphasizes clarity, hierarchy, purposeful visual devices, coherent systems, useful information density, responsive behavior, accessibility, complete interaction states, and project-specific distinctiveness; gradients, rounded surfaces, cards, depth, animation, playfulness, and other techniques are judged by purpose and execution rather than categorically prohibited.
- [ ] #10 Tela retains creative latitude inside an approved direction but requests explicit user approval for a project-wide direction change and distinguishes extensions, revisions, and local exceptions.
- [ ] #11 Tela can delegate directly to Scribe with the structured handoff established by TASK-39 without receiving broad access to unrelated subagents or writing Backlog Markdown directly.
- [ ] #12 When Backlog or Scribe support is unavailable, Tela continues the design task safely, reports that durable persistence is unavailable, and returns a structured style-guide handoff instead of creating an unmanaged substitute.
- [ ] #13 Generated Tela and skill templates remain provider-neutral, retain Ghostbox managed frontmatter and unmanaged-overwrite protection, and keep ordinary design work separate from opt-in gb-ui-debug browser verification or debugging.
- [ ] #14 Tests cover the Tela rename, managed stale-file handling, model-policy migration and conflicts, style-guide discovery guidance, user decision gates, style-tile conditions, direction lenses, Scribe delegation permissions, graceful missing-support behavior, model neutrality, browser boundaries, and managed-template safety.
- [ ] #15 README, compact AGENTS guidance, relevant Backlog workflow and glossary docs, init behavior, and model-policy documentation describe Tela consistently; verification includes focused init and model-policy tests, pnpm check, pnpm typecheck, pnpm test, and pnpm build.
- [ ] #16 The final summary includes a one-line documentation-drift assessment; after this two-task initiative is complete, run /map-repo once for milestone-level documentation review rather than running it per task, and do not instruct agents to archive completed work.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Classification: ready (bounded generated-template, model-policy migration, tests, generated artifacts, and documentation work; permission and managed-template surfaces mean not light).\n\n1. Replace the frontend source templates with a lean Tela primary-agent workflow and a reusable gb-frontend-design craft skill that implements the style-guide, decision-gate, style-tile, direction-lens, accessibility/state, Scribe-handoff, fallback, provider-neutrality, and browser-boundary contracts.\n2. Change frontend installation to write .opencode/agent/tela.md and remove only Ghostbox-managed designer.md; retain writeManagedTemplate refusal for unmanaged Tela/skill conflicts and preserve unmanaged designer files.\n3. Change frontend model policy to tela Terra/high and add conservative designer-to-tela config migration: preserve existing Tela choices, migrate user-selected model/variant and other agent settings when Tela is absent, remove policy-only stale designer entries when safe, preserve unrelated/custom configuration, and keep explicit update-policy behavior.\n4. Expand focused init/model-policy tests for identity, managed migration/conflicts, policy migration/conflicts, guidance contract, permissions, fallback, model neutrality, browser separation, and end-to-end frontend init; update README and compact AGENTS guidance.\n5. Regenerate managed frontend artifacts and repository policy, update doc-3/doc-4 through Backlog, run focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check, then finalize acceptance criteria and run the initiative-level /map-repo documentation review once.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented and focused-tested the core Tela migration. Source templates now install .opencode/agent/tela.md, remove only managed designer.md after successful writes, keep unmanaged conflicts protected, restrict delegation to Scribe, and define style-guide discovery, direction gates, style tiles, optional direction lenses, craft doctrine, fallback handoff, model neutrality, and browser separation. Model policy now defaults tela to Terra/high and conservatively migrates policy-only designer settings while preserving existing Tela and customized legacy configuration. Focused frontend tests passed (10); focused model-policy tests passed (7).

Regenerated the managed frontend artifacts with pnpm dev -- init frontend: added .opencode/agent/tela.md, refreshed gb-frontend-design, removed the managed designer artifact, and migrated the repository config to agent.tela Terra/high while retaining unrelated model overrides. Updated README, compact AGENTS guidance, and durable doc-3/doc-4 for Tela identity, direction workflow, managed migration safety, model policy, and browser/style-guide boundaries. pnpm check and pnpm typecheck pass after formatting/lint cleanup.

Final implementation validation passed: pnpm test (139), pnpm typecheck, pnpm check, pnpm build, and git diff --check. The required initiative-level /map-repo review inspected doc-1/doc-3/doc-4 plus current Tela/Scribe code and artifacts; no durable Backlog doc changes were needed. Its only actionable wording risk was resolved by clarifying in README that architecture/repo maps are generated only on explicit request. Unrelated pre-existing gb-scout and small_model repository overrides remain preserved in .opencode/opencode.json.
<!-- SECTION:NOTES:END -->
