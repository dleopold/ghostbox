---
description: Audit Ghostbox project initialization and context without overwriting managed guidance.
agent: scribe
---
<!-- ghostbox:managed scribe -->

Audit this Ghostbox-managed repository initialization without making changes.

This command intentionally overrides opencode's built-in /init. Do not regenerate, rewrite, or append to AGENTS.md. Do not create or update Backlog docs, decisions, tasks, source files, .opencode/opencode.json, agents, commands, or skills.

Request: $ARGUMENTS

Read-only workflow:

- Start by running `backlog instructions overview` when Backlog is available or project context may matter.
- Inspect `AGENTS.md` for Ghostbox managed blocks, surrounding user guidance, stale generated guidance, and conflicts.
- Inspect `.opencode/opencode.json`, `.opencode/agent`, `.opencode/command`, and `.opencode/skills` for Ghostbox workflow artifacts.
- Search durable context with `backlog search "<topic>" --plain`, `backlog search "<topic>" --type document --plain`, and `backlog search "<topic>" --type decision --plain`.
- List or read docs with `backlog doc list --plain` and `backlog doc view <doc-id>` when durable context may affect AGENTS guidance.
- Run Backlog commands directly with `backlog ...`; do not prefix them with environment assignments such as `TERM=dumb`, wrappers, or chained shell commands.
- Use CodeGraph first when a `.codegraph/` directory exists and code structure evidence is needed.
- Inspect README, package/build/test config, and source entry points only as evidence for repo shape.
- Keep `AGENTS.md` operational; durable project knowledge belongs in Backlog docs and decisions, not in AGENTS.md.

Recommend one safe next action:

- Use `gb init` or `gb init <targets...>` when managed Ghostbox artifacts or AGENTS blocks are missing or stale.
- Use `/map-repo dry run` when durable project context is missing, stale, or better captured in Backlog docs.
- Recommend a Scribe documentation update only after the user explicitly approves writes.
- Recommend a small AGENTS guidance change only when it is operational routing or discovery guidance, not encyclopedic repo knowledge.

Report:

- Ghostbox status: installed, partially installed, not detected, or uncertain.
- AGENTS.md status: managed blocks present, missing, stale, conflicting, or uncertain.
- Context sources checked.
- Missing or stale context, if any.
- Recommended next action with exact command when useful.
- Non-actions: explicitly state that no files, Backlog records, or opencode config were changed.
