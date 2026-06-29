
<!-- ghostbox:start project -->
## Ghostbox Project Guidance

This is a TypeScript CLI project managed with pnpm.

- Use `pnpm` for package scripts and dependency management.
- Run relevant tests before claiming behavior works.
- Keep `gb init` idempotent and conservative because it modifies other repositories.
- Do not overwrite unmanaged user files; use managed blocks or structured config patching.
- Keep init features modular under `src/features/`.
- Treat Backlog.md task files as managed by the `backlog` CLI; do not edit them directly.
- Normal plan/build workflows should not create or edit Backlog tasks by default; suggest icculus for substantial planning, decomposition, or multi-session work.
- Use forbin for executing existing Backlog tasks, and keep browser/UI debugging opt-in through the gb-ui-debug skill.
<!-- ghostbox:end project -->

<!-- BACKLOG.MD GUIDELINES START -->
<CRITICAL_INSTRUCTION>

## Backlog.md Workflow

This project uses Backlog.md for task and project management.

**For every user request in this project, run `backlog instructions overview` before answering or taking action.**

Use the overview to decide whether to search, read, create, or update Backlog tasks.

Use the detailed guides when needed:
- `backlog instructions task-creation` for creating or splitting tasks
- `backlog instructions task-execution` for planning and implementation workflow
- `backlog instructions task-finalization` for completion and handoff

Use `backlog <command> --help` before running unfamiliar commands. Help shows options, fields, and examples.

Do not edit Backlog task, draft, document, decision, or milestone markdown files directly. Use the `backlog` CLI so metadata, relationships, and history stay consistent.

</CRITICAL_INSTRUCTION>
<!-- BACKLOG.MD GUIDELINES END -->

<!-- ghostbox:start codegraph -->
When `.codegraph/` exists, use CodeGraph before grep/read for code exploration.
<!-- ghostbox:end codegraph -->
