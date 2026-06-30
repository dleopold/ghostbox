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

## gb-steward

A Ghostbox-installed opencode repo documentation curator that maps durable repository knowledge into Backlog.md docs and decisions without implementing code.

## tools

A Ghostbox init target that installs default opencode MCP tool configuration, currently Playwright for opt-in UI debugging and Context7 for documentation lookup.

## gb-* Worker Agents

Focused opencode subagents installed by forbin for exploration, documentation research, plan review, implementation, and tests.

## gb-ui-debug

An opt-in opencode skill for browser and UI debugging with Playwright MCP. It should only be used when explicitly requested or required by an assigned task.

## map-repo

A gb-steward command that documents repo architecture, entry points, workflows, conventions, glossary, risks, and verification commands through Backlog.md docs.

## grill-docs

A gb-steward command that challenges a plan against existing Backlog docs, decisions, tasks, and code evidence before documentation or decisions are updated.

## project-charter

A gb-steward command that creates or reviews the project's core goal, audience, non-goals, principles, success criteria, and constraints.

## Backlog Docs

Durable project knowledge stored under Backlog.md document management. Ghostbox workflows should use the Backlog CLI to create or update these docs rather than editing `.backlog` markdown directly.

## Managed Block

A clearly marked section in a text file that Ghostbox may create or replace idempotently without modifying surrounding user content.
