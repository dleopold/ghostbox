---
id: TASK-88.11.3
title: Expose and document the non-cutover shadow controller CLI
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 13:30'
updated_date: '2026-07-27 16:11'
labels:
  - forbin
  - loop
  - controller
  - cli
  - documentation
dependencies:
  - TASK-88.11.2
references:
  - src/program.ts
  - src/commands/forbin-run-store.ts
  - src/commands/forbin-production-controller.ts
  - src/features/forbin.ts
  - README.md
  - AGENTS.md
  - test/forbin-production-run-controls.test.ts
  - test/init.test.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
parent_task_id: TASK-88.11
priority: high
type: enhancement
ordinal: 133000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Expose the completed internal controller only through thin non-authoritative CLI surfaces suitable for inspection, explicit retention cleanup, and read-only shadow evidence. Provide stable machine-readable list, show, validate, preview-cleanup, cleanup, and shadow operations with clear exit codes and exact repository/run identities. Cleanup must consume an explicit fresh eligibility preview and delete only terminal, reconciled, unreferenced journals; shadow must remain read-only and must not acquire execution or transition authority. Synchronize source workflow templates, generated OpenCode artifacts, README, compact AGENTS guidance, doc-3, and doc-4 so they distinguish prototype evidence, implemented shadow capability, retained prompt-controller authority, owner-gated cutover, and recovery limitations. Do not alter normal loop dispatch, activate cutover, add prompt fallback, archive tasks, auto-prune journals, or add automatic documentation edits.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Stable list, show, and validate commands are read-only, emit one versioned machine-readable result, expose required run/integrity/recovery evidence, and use documented success and failure exit codes.
- [ ] #2 Stable preview-cleanup and cleanup commands bind exact repository and run identities; cleanup accepts only a fresh eligible preview and deletes only terminal, reconciled, unreferenced journals while refusing active, blocked, uncertain, corrupt, stale, referenced, or ownership-conflicted runs.
- [ ] #3 A read-only shadow command evaluates the internal controller boundary and emits parity/evidence output without dispatching workers, mutating Backlog/Git/journals, consuming authorization, acquiring transition authority, or changing normal production loop routing.
- [ ] #4 The normal loop command and prompt-controller transition authority remain byte-for-byte behaviorally unchanged unless a separately owner-approved cutover occurs; no prompt fallback or hidden activation path is introduced.
- [ ] #5 Source templates, generated OpenCode artifacts, README, root AGENTS guidance, doc-3, and doc-4 consistently distinguish TASK-88.1 prototype evidence, implemented shadow capability, current prompt-controller authority, owner-gated cutover, retention rules, and unsupported recovery branches.
- [ ] #6 CLI, journal-control, shadow, template-synchronization, and integration tests cover valid and invalid output, exit codes, read-only guarantees, stale preview refusal, eligible deletion, normal-loop non-cutover behavior, generated artifact parity, and documentation wording.
- [ ] #7 Project check, typecheck, full test, build, and git diff --check pass; finalization records one-line documentation drift and explicitly defers milestone map-repo until the TASK-88 sequence completes.
<!-- AC:END -->
