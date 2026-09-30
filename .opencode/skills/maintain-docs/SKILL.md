---
name: Maintain Docs
description: Curate durable repository documentation and accepted decisions in ordinary Markdown. Use when asked to add, update, reconcile, or review project docs.
---

Maintain concise, authoritative project knowledge in `docs/` and the repository README. Do not create task tracking or implementation history.

## Durable-content gate

Keep information only when it remains useful beyond the current task and is difficult to recover reliably from code, or materially reduces repeated future work. Good candidates include:

- Project purpose, constraints, and non-goals.
- Domain concepts, relationships, states, and invariants.
- Architectural boundaries, flows, and non-obvious rationale.
- Accepted consequential decisions and rejected alternatives.
- Operational, verification, risk, or UI guidance with recurring value.

Exclude task narration, session plans, checkpoints, command output, test counts, review logs, transient status, generated file inventories, and facts that a quick code read answers reliably.

## Workflow

1. Read the relevant implementation, existing docs, repository instructions, and accepted decisions before writing.
2. Search for an existing canonical document. Prefer correcting, consolidating, or pruning it over creating another file.
3. Separate observed facts, accepted decisions, proposals, and open questions. Never infer approval from implementation alone.
4. Cite stable paths, symbols, commands, or upstream sources that help a future reader re-find authority; do not duplicate APIs or file trees.
5. Record a new decision only when the user has made or explicitly approved a consequential choice. Use a status-bearing file under `docs/decisions/` with context, decision, rationale, consequences, and rejected alternatives.
6. Keep `AGENTS.md` short and operational. Update it only when agents would otherwise repeatedly miss an important command, boundary, or context pointer.
7. Re-read changed documents, check links and contradictions, and make the documentation set smaller or denser when possible.

If authority is unclear or a requested update would turn a proposal into policy, ask the user rather than deciding it.
