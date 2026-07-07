---
description: Refresh repository context in AGENTS.md and Backlog docs.
agent: scribe
ghostbox:
  managed: scribe
---

Refresh this repository context with Scribe.

Request: $ARGUMENTS

Use the /init-gb workflow. This is /map-repo plus compact `AGENTS.md` managed project guidance: perform all /map-repo Backlog documentation duties covering the core goal, decisions and rationale, glossary, risk register, and invariants/non-goals, plus suggested search terms and open questions, then update concise agent boot context in `AGENTS.md`.

If the request says `dry run` or `dry-run`, do not write files, docs, decisions, or tasks. Report proposed Backlog doc updates and proposed `AGENTS.md` managed project block changes.

Keep `/init` available for opencode's vanilla AGENTS.md setup; this command is the repo context refresh.
