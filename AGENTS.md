# Ghostbox Project Guidance

Ghostbox is a small native OpenCode configuration kit. It has no CLI, package dependencies, generated output, task tracker, or custom execution runtime.

## Validation

- Run `git diff --check` for every change.
- After agent, skill, or configuration changes, verify discovery manually; use `/reload` if a refresh is needed.
- For behavioral changes, consult [the verification guide](docs/verification.md) for focused manual scenarios and evidence boundaries.
- Use current OpenCode V2 documentation when changing configuration syntax.

## Repository shape

- `.opencode/agents/` contains optional specialists and the opt-in Orchestrator with model-pinned builders. Keep Plan and Build as the normal workflow.
- `.opencode/commands/` contains explicit user entry points for Git publication and the Orchestrator.
- `.opencode/skills/` contains reusable guidance loaded only when relevant.
- Verification setup skills generate portable project-local entry points under the target repository's `.agents/skills/`, not `.opencode/skills/`.
- `opencode.example.jsonc` contains optional global configuration to merge, never a complete user configuration to overwrite.
- `docs/` contains concise durable context and accepted decisions.

## Documentation

Before declaring work complete, check whether it changes documented behavior, setup, commands, architectural constraints, or agent guidance. Update affected documentation as part of the same change. Load `maintain-docs` when documentation needs creating or restructuring. If no durable information changed, no documentation edit is needed.

When changing the kit's scope or workflow, read [the project frame](docs/project.md) and the relevant accepted decisions linked from [the documentation index](docs/README.md).

## Conventions

- Add an agent only when a distinct model, permission boundary, fresh context, or independent judgment provides recurring value.
- Add a skill only for reusable specialist knowledge or procedure. Do not move general workflow ceremony into a skill.
- Keep prompts concise and provider-neutral except for explicit per-agent model selection.
- Preserve unrelated user configuration. Do not add an installer or managed-file ownership system.
- Durable documentation records current knowledge and rationale, not task status, session summaries, review logs, or generated repository inventories.
