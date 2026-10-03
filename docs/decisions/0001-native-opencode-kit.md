# Use a native OpenCode configuration kit

- **Status:** accepted
- **Date:** 2026-09-28
- **Amended by:** [the opt-in coding orchestrator decision](0005-opt-in-coding-orchestrator.md), which permits an optional primary coordinator and model-pinned coding workers while retaining the native-kit boundary.

## Context

Ghostbox grew into a TypeScript CLI that installed and migrated managed agents, commands, skills, model policy, Backlog state, readiness checks, and multi-agent execution workflows. In practice, OpenCode's built-in Plan and Build agents now handle ordinary work well, while the custom orchestration, ownership manifests, and task lifecycle add more maintenance and context than value.

## Decision

Ghostbox is a native OpenCode configuration kit rather than a CLI. Plan and Build remain the primary agents. Retain optional read-only specialists for research, architectural challenge, and review; narrowly permissioned commit and commit-push agents for frequently used explicit Git publication; configure the built-in Explore agent rather than duplicating it; and express reusable documentation and UI guidance as on-demand skills.

Use ordinary Markdown under `docs/` for durable project knowledge. Do not retain Backlog integration, custom primary agents, builder or tester workers, unattended ordered execution, readiness probes, installation code, managed-artifact ownership, or model-management commands.

## Consequences

The kit has no build, dependencies, generated artifacts, installer, or automated migration guarantees. Users copy or symlink desired files and merge configuration manually. This trades managed upgrades and orchestration recovery for transparency, lower maintenance, smaller prompts, and closer alignment with native OpenCode behavior.

Existing legacy installations must be removed with their matching stable CLI before that CLI is discarded. Durable knowledge may be migrated from Backlog selectively; completed task history and superseded workflow decisions need not move.

## Rejected alternatives

- Keep the CLI only as an installer: rejected because a handful of visible files does not justify ownership and migration machinery.
- Preserve custom Plan/Build replacements: rejected because native primary agents already satisfy the normal workflow.
- Move all former orchestration instructions into skills: rejected because deferred complexity is still complexity.
- Recreate task tracking in `docs/`: rejected because documentation and work queues have different lifecycles.
