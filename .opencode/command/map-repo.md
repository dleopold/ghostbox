---
description: Ask Scribe to map the repository into durable Backlog.md docs.
agent: scribe
---
<!-- ghostbox:managed steward -->

Map this repository into Backlog.md docs:

$ARGUMENTS

Focus on durable repo knowledge: core purpose, architecture, entry points, command surface, workflows, conventions, glossary, risks, and verification commands.

Default behavior: if no arguments are provided, create or update initial repo map documentation in Backlog docs after gathering evidence. Prefer a small, practical doc set. Ask before creating multiple docs if the taxonomy is uncertain.

Dry run: if the arguments include "dry run" or "dry-run", do not create or update docs or decisions. Instead, report the proposed docs or updates, suggested titles, doc types, tags, evidence, and open questions. Dry-run output is a documentation proposal only; do not create Backlog tasks from it or implement it unless the user explicitly asks for task planning or implementation tracking.

Use CodeGraph first when available. Use `backlog doc` and `backlog decision` commands for all durable updates. Do not edit `.backlog/**/*.md` directly. Never create Backlog decisions unless explicitly requested or approved. Do not update `AGENTS.md` by default; keep `AGENTS.md` operational rather than encyclopedic. If durable docs are created or updated, report doc IDs and suggested search terms in the final response. Only propose `AGENTS.md` changes when the repo lacks basic Backlog discovery instructions or the user explicitly asks for an index.
