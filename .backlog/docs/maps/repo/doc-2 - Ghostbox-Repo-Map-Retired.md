---
id: doc-2
title: Ghostbox Repo Map (Retired)
type: other
created_date: '2026-07-01 04:18'
updated_date: '2026-07-07 05:53'
tags:
  - ghostbox
  - retired
  - repo-map
---
# Ghostbox Repo Map (Retired)

Type: retired
Retired: TASK-33 (2026-07-06)

This repo-map document was retired. Repository structure — CLI entry flow (`src/main.ts` -> `src/program.ts` -> `src/commands/init.ts`), the `FEATURES` init-target registry, supporting `src/lib/*` and `src/features/*` modules, and the single `test/init.test.ts` test file — is re-derivable from the source (and from CodeGraph when installed) and went stale expensively as a durable doc.

Durable docs now record only non-derivable knowledge:

- doc-1 — Ghostbox Core Goal.
- doc-3 — Ghostbox Workflows and Conventions (includes the "Repo Structure Is Re-Derivable" pointer and the init-target checklist).
- doc-4 — Ghostbox Glossary and Risks (glossary, risk register, invariants/non-goals).

To regenerate a repo map on demand, read the source directly or ask Scribe via `/map-repo` with an explicit request for a repo-map/architecture doc.

## Suggested Search Terms

- `repo map retired`, `repo structure re-derivable`, `CLI entry flow`, `InitFeature`, `DEFAULT_TARGETS`.
