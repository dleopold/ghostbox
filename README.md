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

The current directory must be the Git repository root unless `--force` is passed.

Targets can be selected positionally:

```sh
gb init codegraph backlog tools icculus forbin
gb init tools forbin
```

## Workflow Roles

- `icculus` plans substantial work and creates Backlog.md tasks without implementing code.
- `forbin` executes existing Backlog.md tasks and keeps task progress updated through the Backlog CLI.
- `gb-scout`, `gb-librarian`, `gb-oracle`, `gb-builder`, and `gb-tester` are focused worker agents for exploration, documentation research, plan review, implementation, and tests.
- `gb-ui-debug` is an opt-in browser debugging skill that uses Playwright MCP only when explicitly requested or required by an assigned task.
