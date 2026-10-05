---
name: Migrate Backlog
description: Migrate one project from legacy Backlog-based Ghostbox to native OpenCode Plan/Build, ordinary documentation, and GitHub issues. Use for an explicitly requested migration audit, agreed migration, or repository-local retirement.
slash: true
metadata:
  opencode/autoinvoke: false
---

Selectively migrate useful knowledge and unfinished work, not the old task lifecycle. Work on one repository at a time; do not scan or migrate other projects on the machine.

## Scope and authorization

- Resolve the target repository and requested operation: audit, documentation migration, issue drafts/publication, or repository-local retirement. If unspecified, audit and propose next steps in the conversation without edits or remote writes.
- Plan remains read-only. Tell the user to switch to Build for agreed file changes; a migration request never overrides active-agent restrictions.
- Apply only the agreed scope. Drafting issues does not authorize publication. Do not retire legacy files merely because an audit or documentation migration was requested. A clear request to apply an agreed step needs no redundant approval.
- Read applicable project instructions. Flag legacy Backlog requirements that conflict with the requested migration; resolve consequential conflicts before proceeding rather than silently ignoring them.
- Preserve unrelated configuration, existing user changes, and private information. Global cleanup is a separate operation, not part of migrating a repository.

## Audit and migration map

1. Inspect the working-tree baseline, legacy Backlog documents, decisions and tasks, current docs, README, AGENTS.md, and repository-local OpenCode agents, commands, skills, configuration, and integrations. Locate the actual Backlog layout rather than assuming a particular directory name. Inspect inherited/global guidance only as needed to identify blockers; do not change it.
2. Compare relevant content with the current implementation and tests. Task status is not proof: open work may already be implemented, while completed tasks may contain useful rationale. Distinguish observed behavior, accepted decisions, proposals, and uncertainties. Report inaccessible sources and verification limits.
3. Present a concise migration map in the conversation: source path or task ID, useful content, proposed destination/action, supporting evidence, and unresolved questions. Classify content as:
   - Current durable knowledge → existing canonical repository documentation, usually under `docs/`.
   - Still-valid accepted decisions → existing decision documents or the project's decision convention; preserve rationale without declaring proposals accepted.
   - Essential commands, constraints, and task-specific reading pointers → concise `AGENTS.md` guidance.
   - Useful unfinished outcomes → GitHub issues or conversational drafts.
   - Completed task narration, obsolete plans, and superseded workflow rules → history or an explicitly requested archive, not current guidance.
   - Contradictory or uncertain material → a question for the user, not an invented resolution.
4. Split mixed sources: a task can contribute durable knowledge to docs and a remaining outcome to an issue. Propose the next bounded step; do not create a migration database, status document, or mandatory lifecycle.

## Apply the agreed migration

### Durable knowledge

Load `maintain-docs` for documentation edits, consolidation, and link maintenance. Reconcile with existing canonical docs instead of mechanically copying Backlog files. Preserve useful project-specific commands, domain invariants, accepted rationale, and verification recipes; remove obsolete workflow requirements only within the agreed scope. Keep README as the human entry point and AGENTS.md short and operational. Do not copy completed-work narration into docs.

### Unfinished work

Load `github-issues` for repository targeting, access, duplicate checks, drafting, and requested publication. If access is unavailable, keep drafts in the conversation rather than silently storing a local work queue. Use `interrogate` when the user wants to reconsider an unclear proposal, not as a compulsory gate.

Describe remaining outcomes for partly implemented tasks. Preserve intent, acceptance criteria, agreed constraints and rationale, real dependencies, and open questions at the proposal's maturity. Include the source repository and legacy task ID or path when useful for traceability. Do not copy secrets or depend solely on links to files slated for removal. Group overlapping tasks when appropriate; do not assume one old task must become one issue. Publishing, editing, or closing issues follows the user's requested scope.

### Repository-local retirement

Only retire explicitly agreed legacy files and integrations after checking that useful content has a destination. Before deleting, check whether source material is tracked and recoverable, contains untracked changes, or needs an agreed archive. No broad recursive deletion or automatic Git publication.

Remove or reconcile active repository-local Backlog requirements, obsolete commands/skills, configuration, and integrations without discarding unrelated behavior. Consult current OpenCode V2 documentation for configuration syntax and discovery; local definitions can override global ones. Do not implement the unfinished product work as part of migration.

## Resume safely

Reconstruct progress from current docs, code, working-tree changes, and existing issues on every invocation. Reuse and reconcile prior destinations; search for issues before creating them and check uncertain publication outcomes before retrying. Do not overwrite intervening edits. If legacy sources are already absent, report what cannot be verified rather than reconstructing missing rationale as fact.

## Verification and handoff

- Run `git diff --check` after file changes; check affected links and any repository checks made relevant by integration removal.
- Search active instructions and configuration for remaining Backlog dependencies. Historical mentions are not necessarily defects; identify unresolved runtime/global dependencies separately.
- After definition or persistent configuration changes, ask for an OpenCode restart and manual discovery check, including outside the checkout for global installs. Do not claim discovery was verified without evidence.
- Check whether a fresh session can find project guidance and resume migrated work without relying on Backlog or the original conversation. Report actual checks, remaining decisions, and verification gaps; do not equate file checks with observed agent behavior.
- Suggest `@start-issue` to resume saved work and ordinary Plan/Build for direct changes. No issue is required for every change.

## Machine-level retirement is separate

Other projects may still depend on the shared legacy CLI, managed global profile, processes, runtime databases, or recovery history. Never uninstall or delete them during a repository migration. Flag shared instructions that prevent the new workflow and discuss coexistence or a separately authorized transition; do not promise that old and new global profiles can coexist unchanged.

When the user explicitly requests machine-level retirement, first check remaining project dependencies and preservation needs. Remove an installed managed profile with its matching stable CLI (`gb global-profile remove`) before discarding that CLI, and resolve ownership conflicts rather than deleting manifests by hand. Preserve unrelated OpenCode configuration and independently installed skills. Stop legacy processes and archive useful runtime state before any separately authorized removal. This skill adds no installer or automated migration guarantees.
