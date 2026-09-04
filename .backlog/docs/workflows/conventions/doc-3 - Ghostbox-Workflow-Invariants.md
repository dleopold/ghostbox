---
id: doc-3
title: Ghostbox Workflow Invariants
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-09-04 04:55'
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

The framework-neutral UI workflow is governed by decision-4. The exact-title `Project UI Guide` holds approved reusable project conventions; code remains authoritative for executable UI behavior. Scribe owns durable guide updates, while icculus owns `/interrogate-ui` planning.

## Execution And Review

Routine regression tests stay with their production builder, while gb-tester owns a test surface only for independently non-trivial reproduction, design, or repair. Workers run assigned focused checks for development feedback. The primary executor runs one combined affected check after fan-in and alone owns broad or full-suite verification, normally once after required review is clean. Reviewers inspect code and reported evidence without running tests, and commit agents never verify.

Each assigned surface starts with one fresh independent read-only reviewer. Review independence comes from not implementing; it does not require discarding context after every fix. The same reviewer follows accepted remediation, reconciles prior findings and dispositions, verifies closure, and scans the changed blast radius until the current implementation passes. Concrete in-scope defects continue without a hard cycle limit. A new reviewer is reserved for changed ownership, an unavailable or unreliable session, or an unresolved risk needing an independent challenge.

## Context Lifecycle

Search durable documents and decisions separately. Routine task discovery excludes the terminal status. Completed tasks are cold history rather than precedent: read one only by exact reference for explicit historical analysis, a current dependency or accepted-decision reference, or bounded Harpua workflow-receipt recovery.

Successful work receives an evidence-backed final summary and terminal status, then moves through `backlog task complete` into completed storage. Archive is reserved for obsolete unfinished work. Completion storage is not a durable knowledge base.

## Durable Documentation Gate

The default result is no durable write. Admit context only when it remains useful beyond the current task, is difficult to recover reliably from authoritative repository sources or materially reduces repeated future work, has clear authority, and can be stated concisely without task narration. Task summaries, checkpoints, review results, command output, test counts, and chronological history stay with the completed task.

Scribe may update an exact durable surface after implementation and verification only when the user requests it, an acceptance criterion names it, or a current accepted decision requires synchronization. `/map-repo` is an explicit repository-context refresh, not routine task or milestone ceremony.

## Safety Invariants

- Preserve unrelated worktree changes and stop when ownership or scope is ambiguous.
- Browser capability is available but demand-driven. UI relevance and stored configuration never authorize launch or interaction; a check requires an explicit requirement, defect reproduction need, or concrete browser-only uncertainty.
- Forbin may run one bounded browser check. Harpua never operates the browser directly, and builders or testers require an assigned browser check.
- Browser sessions are isolated and non-persistent; personal profiles and a global `--no-sandbox` are forbidden.
- Commits and pushes remain explicit, bounded operations.
- Source templates, generated artifacts, README content, tests, and compact operational AGENTS guidance stay implementation-owned.
- Proposed decisions are advisory; rejected and superseded decisions are historical only.

## Suggested Search Terms

workflow authority, verification ownership, review convergence, reviewer continuity, focused checks, full suite, active tasks, cold task history, completed storage, durable context gate, current accepted decision, Harpua, Forbin, workflow receipt, Project UI Guide, browser-use gate, demand-driven browser
