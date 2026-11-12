# Adopt focused engineering techniques as on-demand guidance

- **Status:** accepted
- **Date:** 2026-09-30

## Context

External skill collections contain useful debugging, design, specification, and verification practices. Many also assume a mandatory development lifecycle, automatic delegation, or a particular agent harness. Ghostbox needs the recurring technical value while retaining its native Plan and Build workflow and small maintenance surface.

## Decision

Add a diagnosis skill for uncertain failures, intermittent behavior, performance regressions, and repeated failed fixes. Investigations use checks of the reported symptom and evidence-backed hypotheses, while allowing bounded analysis when reproduction is unavailable.

When historical motivation materially affects diagnosis, follow relevant behavior-changing commits and linked rationale. Separate current behavior, recorded intent, and inference; re-evaluate whether old constraints still apply before removing safeguards. Missing rationale is an evidence gap, and historical intent alone does not establish a present-day cause. This does not require a history sweep or additional delegation for ordinary bugs.

Extend existing guidance for scenario-based domain clarification, optional issue decomposition, caller-first architecture comparison, and review against supplied requirements. Keep these within the existing skills and specialist roles. Issue decomposition guidance is loaded only when requested.

Share consequential change-impact investigation through an on-demand `blast-radius` skill. Icculus loads it for material cross-boundary uncertainty in planning or review; Build and builders can apply the same method during implementation. Identify the safety assumptions and follow relevant contracts beyond direct callers. Read-only callers assess evidence and recommend checks; execution remains with authorized implementation roles. Routine reviews need no separate impact report or mandatory delegation.

Share performance measurement discipline through an on-demand `benchmark` skill. Diagnosis and implementation roles can measure when authorized; Icculus assesses supplied evidence without execution. Require correct completed work and comparable conditions before accepting performance claims, scaling repetition to noise, cost, and the decision. Distinguish a measured improvement from an unproven causal explanation, and scope configuration comparisons to the question actually asked. No fixed optimization loop or publication workflow is introduced. Independent review is consolidated into Icculus under [the orchestration amendment](0005-opt-in-coding-orchestrator.md#coordinator-led-review-and-shared-briefs-amendment-2026-11-12).

Capture recurring project-specific verification knowledge through ordinary documentation. Check substantial specs and docs for context a fresh reader would otherwise lack. Use focused manual scenarios to evaluate prompt behavior in addition to definition discovery.

## Rationale and sources

The guidance draws on selected techniques and attributed adaptations from:

- [Matt Pocock's diagnosis](https://github.com/mattpocock/skills/blob/d81f3a183412e71a5b1e84ca21bc1a35eea03a60/skills/engineering/diagnosing-bugs/SKILL.md), [domain modeling](https://github.com/mattpocock/skills/blob/d81f3a183412e71a5b1e84ca21bc1a35eea03a60/skills/engineering/domain-modeling/SKILL.md), and [issue decomposition](https://github.com/mattpocock/skills/blob/d81f3a183412e71a5b1e84ca21bc1a35eea03a60/skills/engineering/to-tickets/SKILL.md).
- [Pstack's architecture exploration](https://github.com/cursor/plugins/blob/2eb7ed4613cfc8f098dfe464a23680ea44d84c5e/pstack/skills/architect/SKILL.md) and [project verification recipes](https://github.com/cursor/plugins/blob/2eb7ed4613cfc8f098dfe464a23680ea44d84c5e/pstack/skills/create-verification-skill/SKILL.md).
- The `blast-radius` skill adapts [pstack's cross-boundary impact assessment](https://github.com/cursor/plugins/blob/1ba91fc25c0977741dd0e267849e6234b037ed0a/pstack/skills/blast-radius/SKILL.md); its source attribution and MIT license are included in the skill directory.
- The `benchmark` skill adapts [pstack's benchmark checklist](https://github.com/cursor/plugins/blob/1ba91fc25c0977741dd0e267849e6234b037ed0a/pstack/skills/benchmark-checklist/SKILL.md); its source attribution and MIT license are included in the skill directory.
- Diagnosis's bounded historical investigation draws on the distinction between recorded rationale and inference in [pstack's why skill](https://github.com/cursor/plugins/blob/1ba91fc25c0977741dd0e267849e6234b037ed0a/pstack/skills/why/SKILL.md), without its mandatory multi-source delegation workflow.
- [Superpowers' systematic debugging](https://github.com/obra/superpowers/blob/8ca22dba9a94f28898bbce59f2537ff4d87c747d/skills/systematic-debugging/SKILL.md).
- [Anthropic's reader testing](https://github.com/anthropics/skills/blob/8a1541c4a3ffa5a20a5a91de0dcf3f0bab1d1ef4/skills/doc-coauthoring/SKILL.md) and [skill evaluation](https://github.com/anthropics/skills/blob/8a1541c4a3ffa5a20a5a91de0dcf3f0bab1d1ef4/skills/skill-creator/SKILL.md).

## Consequences

The kit gains targeted engineering guidance without a new runtime, dependency, installer, or primary agent. Investigation depth remains proportional to uncertainty. Existing permission boundaries, publication intent, documentation ownership, and demand-driven browser use still apply. Behavioral trials inform prompt changes but are not proof that all future model runs will behave identically.

## Rejected alternatives

- Install whole workflow collections: overlapping authority and mandatory orchestration conflict with the native-kit boundary.
- Require exhaustive interviews, reproduction, or multiple designs for every task: useful techniques become friction for clear, bounded work.
- Add separate skills for every principle or a custom evaluation runner: the maintenance and discovery cost exceeds the current need.
