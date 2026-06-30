# Ghostbox

Personal project bootstrap CLI for installing standard coding-workflow helpers into repositories.

## Development

```sh
pnpm install
pnpm dev -- init --help
pnpm test
pnpm typecheck
pnpm build
```

## Initial Scope

`gb init` initializes the current Git repository root with:

- CodeGraph via `codegraph init .`
- Backlog.md via `backlog init <project-name> --defaults --integration-mode cli --agent-instructions agents --backlog-dir .backlog --config-location folder`
- opencode MCP tools in `.opencode/opencode.json` for Playwright and Context7
- icculus via `.opencode/agent/icculus.md` and `.opencode/command/icculus.md`
- forbin via `.opencode/agent/forbin.md`, `.opencode/command/forbin.md`, `gb-*` worker agents, and the opt-in `gb-ui-debug` skill
- steward via `.opencode/agent/gb-steward.md` plus `/map-repo`, `/grill-docs`, and `/project-charter` commands for Backlog-native repo documentation

The current directory must be the Git repository root unless `--force` is passed.

Targets can be selected positionally:

```sh
gb init codegraph backlog tools icculus forbin steward
gb init tools forbin steward
```

## Workflow Roles

- `icculus` plans substantial work and creates Backlog.md tasks without implementing code.
- `forbin` executes existing Backlog.md tasks and keeps task progress updated through the Backlog CLI.
- `gb-steward` curates durable repo knowledge in Backlog.md docs and decisions without implementing code.
- `gb-scout`, `gb-librarian`, `gb-oracle`, `gb-builder`, and `gb-tester` are focused worker agents for exploration, documentation research, plan review, implementation, and tests.
- `gb-ui-debug` is an opt-in browser debugging skill that uses Playwright MCP only when explicitly requested or required by an assigned task.

## Repo Documentation

- `/map-repo` maps architecture, entry points, workflows, conventions, glossary, risks, and verification commands into `.backlog/docs` through the Backlog CLI.
- `/grill-docs` challenges a plan against existing Backlog docs, decisions, tasks, and code evidence before docs or decisions are updated.
- `/project-charter` creates or reviews the project's core goal, audience, non-goals, principles, success criteria, and constraints.
- `AGENTS.md` stays operational; durable project knowledge belongs in Backlog docs and decisions.
