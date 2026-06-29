# Glossary

## Ghostbox

A personal CLI toolkit for initializing coding-project workflow helpers in target repositories.

## Target Repository

The repository where a Ghostbox command is run and where Ghostbox applies initialization changes.

## Init Target

A positional feature name passed to `gb init`, such as `codegraph` or `backlog`, that selects which workflow helper to initialize.

## icculus

A Ghostbox-installed opencode planning workflow that formalizes substantial work into Backlog.md tasks without implementing code.

## forbin

A Ghostbox-installed opencode execution orchestrator that works through existing Backlog.md tasks, coordinates focused worker agents, and records task progress through the Backlog CLI.

## tools

A Ghostbox init target that installs default opencode MCP tool configuration, currently Playwright for opt-in UI debugging and Context7 for documentation lookup.

## gb-* Worker Agents

Focused opencode subagents installed by forbin for exploration, documentation research, plan review, implementation, and tests.

## gb-ui-debug

An opt-in opencode skill for browser and UI debugging with Playwright MCP. It should only be used when explicitly requested or required by an assigned task.

## Managed Block

A clearly marked section in a text file that Ghostbox may create or replace idempotently without modifying surrounding user content.
