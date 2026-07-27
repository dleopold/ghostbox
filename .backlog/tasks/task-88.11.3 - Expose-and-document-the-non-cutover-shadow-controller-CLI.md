---
id: TASK-88.11.3
title: Expose and document the non-cutover shadow controller CLI
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 13:30'
updated_date: '2026-07-27 16:26'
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

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Define stable version-1 validation, cleanup, and read-only shadow result contracts over the existing production ledger/replay boundary, preserving exact repository/run identities and explicit no-authority evidence. 2. Add store/controller APIs and thin gb loop runs list/show/validate/preview-cleanup/cleanup/shadow wiring; retain preview-delete/delete only as clearly documented compatibility aliases if needed, require exact fresh eligible previews for deletion, and keep normal loop dispatch untouched. 3. Add focused API/CLI regressions for machine-readable output and exit codes, read-only byte preservation, corrupt/active/stale/referenced-or-conflicted refusal, eligible deletion, shadow evidence, and non-cutover behavior. 4. Synchronize source Forbin templates, generated OpenCode artifacts, FORBIN policy inventory, README, compact AGENTS guidance, and init/template assertions. 5. After implementation verification, route exact bounded durable updates to doc-3/doc-4, reread outputs, run focused suites plus pnpm check, pnpm typecheck, full pnpm test, pnpm build, and git diff --check, then perform required review/finalization while deferring map-repo until TASK-88 completes.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. TASK-88.11.2 is Done and this already-split child is bounded to existing ledger inspection/deletion, pure replay-derived shadow evidence, CLI wiring, tests, and required source/generated/durable documentation synchronization. No production cutover, prompt fallback, loop dispatch change, automatic pruning, or task archival is authorized. Coverage classification: add/update because stable result contracts, destructive cleanup refusal, read-only shadow behavior, CLI exit codes, and generated artifact parity require direct regressions.

Pre-implementation safety critique found one blocking contract ambiguity: the deletion preview exposes referencedByRunIds but production journals currently contain no typed cross-run reference field, while the controller reads prior journals as continuous safety history. Heuristic task/path or recursive JSON matching would not prove the acceptance criterion's unreferenced requirement. Implementation remains paused before file edits pending an owner definition of durable cross-run reference semantics; no source files changed.

Owner decision: use explicit typed cross-run references for cleanup eligibility. Do not infer references from task/path overlap or arbitrary JSON, and do not treat the current always-empty placeholder as proof. The executable plan must add journal-native reference custody and ensure preview/cleanup computes incoming references from validated typed evidence before deletion.
<!-- SECTION:NOTES:END -->
