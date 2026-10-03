# Adopt focused engineering techniques as on-demand guidance

- **Status:** accepted
- **Date:** 2026-09-30

## Context

External skill collections contain useful debugging, design, specification, and verification practices. Many also assume a mandatory development lifecycle, automatic delegation, or a particular agent harness. Ghostbox needs the recurring technical value while retaining its native Plan and Build workflow and small maintenance surface.

## Decision

Add a diagnosis skill for uncertain failures, intermittent behavior, performance regressions, and repeated failed fixes. Investigations use checks of the reported symptom and evidence-backed hypotheses, while allowing bounded analysis when reproduction is unavailable.

Extend existing guidance for scenario-based domain clarification, optional issue decomposition, caller-first architecture comparison, and review against supplied requirements. Keep these within the existing skills and specialist roles. Issue decomposition guidance is loaded only when requested.

Capture recurring project-specific verification knowledge through ordinary documentation. Check substantial specs and docs for context a fresh reader would otherwise lack. Use focused manual scenarios to evaluate prompt behavior in addition to definition discovery.

## Rationale and sources

These independently written instructions draw on selected techniques from:

- [Matt Pocock's diagnosis](https://github.com/mattpocock/skills/blob/d81f3a183412e71a5b1e84ca21bc1a35eea03a60/skills/engineering/diagnosing-bugs/SKILL.md), [domain modeling](https://github.com/mattpocock/skills/blob/d81f3a183412e71a5b1e84ca21bc1a35eea03a60/skills/engineering/domain-modeling/SKILL.md), and [issue decomposition](https://github.com/mattpocock/skills/blob/d81f3a183412e71a5b1e84ca21bc1a35eea03a60/skills/engineering/to-tickets/SKILL.md).
- [Pstack's architecture exploration](https://github.com/cursor/plugins/blob/2eb7ed4613cfc8f098dfe464a23680ea44d84c5e/pstack/skills/architect/SKILL.md) and [project verification recipes](https://github.com/cursor/plugins/blob/2eb7ed4613cfc8f098dfe464a23680ea44d84c5e/pstack/skills/create-verification-skill/SKILL.md).
- [Superpowers' systematic debugging](https://github.com/obra/superpowers/blob/8ca22dba9a94f28898bbce59f2537ff4d87c747d/skills/systematic-debugging/SKILL.md).
- [Anthropic's reader testing](https://github.com/anthropics/skills/blob/8a1541c4a3ffa5a20a5a91de0dcf3f0bab1d1ef4/skills/doc-coauthoring/SKILL.md) and [skill evaluation](https://github.com/anthropics/skills/blob/8a1541c4a3ffa5a20a5a91de0dcf3f0bab1d1ef4/skills/skill-creator/SKILL.md).

## Consequences

The kit gains targeted engineering guidance without a new runtime, dependency, installer, or primary agent. Investigation depth remains proportional to uncertainty. Existing permission boundaries, publication intent, documentation ownership, and demand-driven browser use still apply. Behavioral trials inform prompt changes but are not proof that all future model runs will behave identically.

## Rejected alternatives

- Install whole workflow collections: overlapping authority and mandatory orchestration conflict with the native-kit boundary.
- Require exhaustive interviews, reproduction, or multiple designs for every task: useful techniques become friction for clear, bounded work.
- Add separate skills for every principle or a custom evaluation runner: the maintenance and discovery cost exceeds the current need.
