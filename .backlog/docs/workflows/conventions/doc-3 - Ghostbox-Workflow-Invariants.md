---
id: doc-3
title: Ghostbox Workflow Invariants
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-08-30 15:05'
tags:
  - ghostbox
  - workflow
  - invariants
  - authority
  - backlog
  - safety
---
## Authority Boundaries

Current accepted decisions define durable commitments. Source code, tests, configuration, and generated artifacts define current implementation behavior. Active Backlog tasks define approved task scope and dependencies. Git defines repository content, diffs, branches, and commits. An agent must not use task prose, a checklist, or a superseded decision to override those authorities.

Harpua is the exclusive autonomous multi-task orchestrator under decision-3; Forbin remains the interactive executor for one existing task and small direct work. Harpua accepts only an exact user-approved task order, treats its checklist as session-local working state, and reconciles Backlog claims against Git. Ambiguity stops before mutation.

## Context Lifecycle

Search durable documents and decisions separately. Routine task discovery excludes the terminal status. Completed tasks are cold history rather than precedent: read one only by exact reference for explicit historical analysis, a current dependency or accepted-decision reference, or bounded Harpua workflow-receipt recovery.

Successful work receives an evidence-backed final summary and terminal status, then moves through [96mbacklog task complete[39m into completed storage. Archive is reserved for obsolete unfinished work. Completion storage is not a durable knowledge base.

## Durable Documentation Gate

The default result is no durable write. Admit context only when it remains useful beyond the current task, is difficult to recover reliably from authoritative repository sources or materially reduces repeated future work, has clear authority, and can be stated concisely without task narration. Task summaries, checkpoints, review results, command output, test counts, and chronological history stay with the completed task.

Scribe may update an exact durable surface after implementation and verification only when the user requests it, an acceptance criterion names it, or a current accepted decision requires synchronization. [96m/map-repo[39m is an explicit repository-context refresh, not routine task or milestone ceremony.

## Safety Invariants

- Preserve unrelated worktree changes and stop when ownership or scope is ambiguous.
- Browser and direct UI checks require explicit current-user or assigned-task authorization; stored defaults never grant it.
- Commits and pushes remain explicit, bounded operations.
- Source templates, generated artifacts, README content, tests, and compact operational AGENTS guidance stay implementation-owned.
- Proposed decisions are advisory; rejected and superseded decisions are historical only.

## Suggested Search Terms

workflow authority, active tasks, cold task history, completed storage, durable context gate, current accepted decision, Harpua, Forbin, workflow receipt, explicit UI authorization
