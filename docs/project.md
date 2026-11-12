# Project frame

Ghostbox is a small personal OpenCode configuration kit. It supplements the built-in Plan and Build agents with optional specialists for research, combined architectural challenge and independent review through Icculus, and explicitly requested Git publication, an opt-in Orchestrator with model-pinned coding workers, and reusable design-discussion, GitHub issue, diagnosis, change-impact, benchmarking, documentation, verification-setup, and UI skills.

## Goals

- Keep ordinary work on OpenCode's native Plan and Build workflow.
- Use separate subagents only when a distinct model, permission boundary, fresh context, or independent judgment has clear value.
- Let Plan and Build select installed read-only specialists autonomously when the delegation policy is adopted; keep quick lookups local and avoid mandatory delegation stages.
- Offer an explicitly selected Orchestrator for model-tiered coding delegation in a shared workspace, with bounded ownership and parent review. Evaluate its benefit rather than making it the default.
- Load specialized instructions on demand rather than placing extensive procedure in every session.
- Scale investigation, design comparison, and verification to the uncertainty and consequences of the task.
- Keep durable project knowledge in ordinary Markdown that works without a task-management tool.
- Save proposed work, from rough ideas to developed specs, in GitHub issues by default when requested; recover its context against current code in a later session.
- Remain simple enough to inspect, copy, and modify manually.

## Non-goals

- Installing, updating, or owning user configuration automatically.
- Providing a custom task tracker, mandatory issue lifecycle, unattended multi-task execution, or orchestration recovery.
- Replacing native OpenCode planning, implementation, session selection, or permission behavior.
- Generating repository inventories or preserving completed-work narration as current guidance.

## Constraints

The kit must preserve unrelated user configuration, keep research, exploration, and independent challenge/review specialists read-only, and treat external tools such as Context7 and browser automation as optional capabilities. The Orchestrator delegates implementation and behavioral checks to the two builder roles and reviews shared-workspace changes itself by default, using Icculus selectively. It may own disposable handoff briefs outside the repository and make obvious, localized review corrections after the relevant writers and selected reviews finish; substantive or uncertain fixes stay delegated. Publication requires explicit user intent. It may inspect GitHub issues and releases and delegate requested issue or release operations to builders; Git commits and pushes use their separate specialists. See [the orchestration decision](decisions/0005-opt-in-coding-orchestrator.md). OpenCode V2 reloads saved definitions and configuration; use `/reload` if needed and verify discovery.

Verification setup remains an OpenCode skill, but generated repository-specific skills live under `.agents/skills/` for cross-harness discovery. They link canonical verification recipes rather than replacing ordinary documentation, test suites, or demand-driven browser use. See [the verification decision](decisions/0006-portable-project-verification.md).

GitHub issue skills require authenticated access for remote operations, but discussion can remain conversational without it. Saving and remote changes require user intent; issue content never overrides agent permissions. Proposed work belongs in issues, while current accepted knowledge belongs in repository documentation. See [the issue-workflow decision](decisions/0003-ideas-and-github-issues.md).
