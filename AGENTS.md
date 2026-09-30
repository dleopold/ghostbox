# Ghostbox Project Guidance

Ghostbox is a small native OpenCode configuration kit. It has no CLI, package dependencies, generated output, task tracker, or custom execution runtime.

## Validation

- Run `git diff --check` for every change.
- After agent, skill, or configuration changes, restart OpenCode and verify discovery manually.
- Use current OpenCode V2 documentation when changing configuration syntax.

## Repository shape

- `.opencode/agents/` contains optional specialist subagents. Keep Plan and Build as the primary workflow.
- `.opencode/commands/` contains explicit user entry points for narrowly permissioned Git publication agents.
- `.opencode/skills/` contains reusable guidance loaded only when relevant.
- `opencode.example.jsonc` contains optional global configuration to merge, never a complete user configuration to overwrite.
- `docs/` contains concise durable context and accepted decisions.

## Conventions

- Add an agent only when a distinct model, permission boundary, fresh context, or independent judgment provides recurring value.
- Add a skill only for reusable specialist knowledge or procedure. Do not move general workflow ceremony into a skill.
- Keep prompts concise and provider-neutral except for explicit per-agent model selection.
- Preserve unrelated user configuration. Do not add an installer or managed-file ownership system.
- Durable documentation records current knowledge and rationale, not task status, session summaries, review logs, or generated repository inventories.
