# Add explicit verification setup with portable project-local output

- **Status:** accepted
- **Date:** 2026-10-29

## Context

The [focused engineering guidance decision](0004-focused-engineering-guidance.md) keeps recurring verification knowledge in ordinary documentation. Some projects also need a discoverable entry point that teaches a fresh agent how to select and execute those recipes without rediscovering launch, readiness, fixtures, and isolation. Collaborators may use different coding harnesses.

Pstack supplies useful creation and maintenance procedures, but assumes Cursor skill paths, mandatory per-feature source readers, and automatic PR creation during maintenance.

## Decision

Add `create-verification-skill` and `maintain-verification-skill` under Ghostbox's existing `.opencode/skills/` layout for explicit use from the global OpenCode install. Keep supporting references and upstream MIT attribution with each skill.

Generate project-specific skills at `.agents/skills/verify-<project>/SKILL.md`, using standard Agent Skills metadata and harness-neutral instructions. This shared discovery convention works in OpenCode, Codex, and Cursor; it is not a promise that every harness searches it. Other harnesses can use a supported compatibility path pointing to the canonical skill.

Reuse canonical verification and operations documentation and existing harnesses. Without an existing convention, use `docs/verification.md` and journey files under `docs/verification/`. The skill selects and links recipes, not duplicate copies of them. Keep run artifacts separate from durable instructions.

Creation must exercise one real journey, capture meaningful evidence, clean owned resources, and verify that evidence survives before calling the skill proven. Unexercised recipes and blocked trials remain explicit. Ordinary changes use affected checks; full maintenance is an explicit audit, with smaller requested scopes reported as partial.

Maintenance can correct the skill, canonical recipes, and owned helpers. It distinguishes drift from product defects, makes read-only delegation optional, and leaves corrections locally. It never weakens intended behavior to obtain a pass or publishes automatically. Read-only modes remain read-only; external/shared side effects, tooling installation, and product repair require their own authorization.

## Rationale and sources

- [Pstack creation and feature-map examples](https://github.com/cursor/plugins/tree/1ba91fc25c0977741dd0e267849e6234b037ed0a/pstack/skills/create-verification-skill) and [maintenance](https://github.com/cursor/plugins/tree/1ba91fc25c0977741dd0e267849e6234b037ed0a/pstack/skills/maintain-verification-skill), by Lauren Tan, MIT licensed.
- [Agent Skills specification](https://agentskills.io/specification) for portable contents; [OpenCode V2](https://opencode.ai/v2/docs/skills), [Codex](https://developers.openai.com/codex/skills/), and [Cursor](https://cursor.com/docs/context/skills) for discovery behavior.

## Consequences and rejected alternatives

No new agent, execution runtime, mandatory live check, or installer is needed. Existing [browser safety and demand-driven use](0002-demand-driven-ui.md) remain in force. Formal-verification setup is deferred until a project has a concrete property worth verifying.

Do not move all Ghostbox skills to a shared directory as part of this change; portability is required for generated project output, not a redesign of the kit. Do not import pstack's whole workflow, mandate parallel readers, or create PRs as a maintenance side effect.
