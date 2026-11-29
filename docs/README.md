# Documentation

## Guides

- [`setup.md`](setup.md) covers selective installation, global guidance, and legacy migration.
- [`workflows.md`](workflows.md) explains how to use the kit's agents, skills, and commands.
- [`project.md`](project.md) defines the purpose and boundaries of the kit.
- [`verification.md`](verification.md) describes discovery checks and focused behavioral scenarios for prompt changes.

## Decisions

- [`decisions/0001-native-opencode-kit.md`](decisions/0001-native-opencode-kit.md) records the move away from the CLI and orchestration framework.
- [`decisions/0002-demand-driven-ui.md`](decisions/0002-demand-driven-ui.md) records the retained UI and browser policy.
- [`decisions/0003-ideas-and-github-issues.md`](decisions/0003-ideas-and-github-issues.md) records conversational design and GitHub issues for proposed work.
- [`decisions/0004-focused-engineering-guidance.md`](decisions/0004-focused-engineering-guidance.md) records the selective adoption of debugging, design, issue decomposition, and verification techniques.
- [`decisions/0005-opt-in-coding-orchestrator.md`](decisions/0005-opt-in-coding-orchestrator.md) records the optional model-tiered coding workflow and its shared-workspace boundaries.
- [`decisions/0006-portable-project-verification.md`](decisions/0006-portable-project-verification.md) records explicit verification setup and maintenance with portable project-local output.

Implementation behavior belongs in the agent, skill, and configuration files. Add another document only when it preserves non-obvious knowledge with recurring value.
