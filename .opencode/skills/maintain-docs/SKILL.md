---
name: Maintain Docs
description: Curate durable repository documentation, README.md, AGENTS.md, and accepted decisions. Use when asked to reconcile docs or when implementation changes require documentation creation or restructuring.
slash: true
---

Maintain concise, authoritative project knowledge in the repository's existing documentation structure, normally `docs/`, `README.md`, and `AGENTS.md`. Do not create task tracking or implementation history.

## Scope and entry points

For an explicit `/maintain-docs` invocation, reconcile documentation for the requested scope, including relevant README content, agent guidance, and links. Without a scope, use the current task and diff to bound the work; ask if neither establishes a useful scope. During implementation, update only affected documentation. No durable change means no documentation edit.

- `README.md` is the human entry point: purpose, setup, usage, and links to deeper guidance.
- `AGENTS.md` is the agent entry point: essential commands, constraints, and pointers explaining when to read relevant guides. Keep it short and operational.
- `docs/README.md`, when warranted by the documentation set, is its navigation index.
- Other documents hold canonical explanations, operational guidance, and accepted decisions. Follow existing conventions rather than requiring new files.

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
6. When adding, moving, or removing a document, update incoming links and the relevant index. Keep useful documentation reachable from the README or its linked documentation index. Add an `AGENTS.md` pointer only when it helps agents identify guidance needed for a particular task; explain when to read it.
7. Re-read changed documents, verify affected links, and correct stale instructions or contradictions. Check whether a reader without the conversation can understand the terms, constraints, rationale, and next relevant reference. Replace implicit session context with explicit knowledge or a canonical link; make the documentation set smaller or denser when possible.

## Reusable verification knowledge

When agents repeatedly struggle to exercise a project, capture the non-obvious recipe in its existing verification or operations guide. Cover prerequisites, the canonical launch/check command, readiness signal, a representative user path, the observable result, isolation needs, and teardown of owned resources. Prefer references to maintained scripts over duplicating their contents.

Distinguish instructions actually exercised from unverified proposals. A documentation task alone does not authorize launching the application; use existing evidence, and follow `gb-ui` for any UI verification. Preserve reusable procedures and gotchas, not per-run output, feature inventories, or claims that every path was tested. A substantial recurring procedure may justify a project-local skill when requested.

If authority is unclear or a requested update would turn a proposal into policy, ask the user rather than deciding it.
