---
id: TASK-88.11.3
title: Expose and document the non-cutover shadow controller CLI
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-27 13:30'
updated_date: '2026-07-27 18:20'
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
- [x] #1 Stable list, show, and validate commands are read-only, emit one versioned machine-readable result, expose required run/integrity/recovery evidence, and use documented success and failure exit codes.
- [x] #2 Stable preview-cleanup and cleanup commands bind exact repository and run identities; cleanup accepts only a fresh eligible preview and deletes only terminal, reconciled, unreferenced journals while refusing active, blocked, uncertain, corrupt, stale, referenced, or ownership-conflicted runs.
- [x] #3 A read-only shadow command evaluates the internal controller boundary and emits parity/evidence output without dispatching workers, mutating Backlog/Git/journals, consuming authorization, acquiring transition authority, or changing normal production loop routing.
- [x] #4 The normal loop command and prompt-controller transition authority remain byte-for-byte behaviorally unchanged unless a separately owner-approved cutover occurs; no prompt fallback or hidden activation path is introduced.
- [x] #5 Source templates, generated OpenCode artifacts, README, root AGENTS guidance, doc-3, and doc-4 consistently distinguish TASK-88.1 prototype evidence, implemented shadow capability, current prompt-controller authority, owner-gated cutover, retention rules, and unsupported recovery branches.
- [x] #6 CLI, journal-control, shadow, template-synchronization, and integration tests cover valid and invalid output, exit codes, read-only guarantees, stale preview refusal, eligible deletion, normal-loop non-cutover behavior, generated artifact parity, and documentation wording.
- [x] #7 Project check, typecheck, full test, build, and git diff --check pass; finalization records one-line documentation drift and explicitly defers milestone map-repo until the TASK-88 sequence completes.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Extend the append-only production-v2 start envelope with optional typed, digest-bound cross-run relationships: depends-on retains the target; supersedes retains it until the exact successor is terminal done and reconciled, then permits cleanup of an otherwise eligible blocked predecessor while preserving predecessor identity/digest in the successor. Never infer relationships from tasks, paths, or arbitrary JSON. 2. Add dedicated version-1 inventory validation, single-run inventory/reference-bound cleanup preview and cleanup results, plus a separate pure replay-only shadow evaluator that reports proposal/blocked/unsupported evidence and explicit non-authority flags without constructing or running the mutable controller. 3. Wire canonical gb loop runs list/show/validate/preview-cleanup/cleanup/shadow commands with one JSON document and stable 0/1 exits; retain preview-delete/delete as compatibility aliases sharing handlers, and leave normal loop routing untouched. 4. Add protocol/store/controller/CLI regressions for relationship decoding, active dependency retention, successful supersession release, failed/incomplete supersession refusal, corrupt/unexpected/global-staleness refusal, single-run deletion/absence verification, machine outputs/exits, shadow byte preservation, and non-cutover behavior. 5. Synchronize source Forbin templates, generated OpenCode artifacts, policy inventory, README, compact AGENTS guidance, and init assertions; after implementation verification, route exact bounded doc-3/doc-4 updates through Scribe. 6. Run focused suites, pnpm check, pnpm typecheck, full pnpm test, pnpm build, and git diff --check, then perform required review/finalization and defer map-repo until TASK-88 completes.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: ready. TASK-88.11.2 is Done and this already-split child is bounded to existing ledger inspection/deletion, pure replay-derived shadow evidence, CLI wiring, tests, and required source/generated/durable documentation synchronization. No production cutover, prompt fallback, loop dispatch change, automatic pruning, or task archival is authorized. Coverage classification: add/update because stable result contracts, destructive cleanup refusal, read-only shadow behavior, CLI exit codes, and generated artifact parity require direct regressions.

Pre-implementation safety critique found one blocking contract ambiguity: the deletion preview exposes referencedByRunIds but production journals currently contain no typed cross-run reference field, while the controller reads prior journals as continuous safety history. Heuristic task/path or recursive JSON matching would not prove the acceptance criterion's unreferenced requirement. Implementation remains paused before file edits pending an owner definition of durable cross-run reference semantics; no source files changed.

Owner decision: use explicit typed cross-run references for cleanup eligibility. Do not infer references from task/path overlap or arbitrary JSON, and do not treat the current always-empty placeholder as proof. The executable plan must add journal-native reference custody and ensure preview/cleanup computes incoming references from validated typed evidence before deletion.

Owner approved explicit supersession semantics. A digest-bound depends-on relationship prevents deletion. A digest-bound supersedes relationship also protects the predecessor until the successor reaches terminal done with reconciliation; only then may cleanup treat a blocked predecessor as resolved. The successor retains the predecessor identity and digest after deletion. No same-task/path inference is permitted.

Implemented the core non-cutover surfaces. Production-v2 start envelopes can now carry optional typed digest-bound depends-on or supersedes relationships, and fresh controller start validates every target against a complete valid current inventory before journaling. Added dedicated validation, single-run inventory/reference-bound cleanup preview and consumption with ownership/reread/absence proof, compatibility aliases, and a separate replay-only shadow evaluator with explicit no-authority/no-write evidence and comparison:not-performed. Successful reconciled successors preserve superseded predecessor identity/digest after cleanup; unresolved dependencies, incomplete relationship proof, corruption, active/unreconciled state, stale inventory, mismatches, and ownership conflicts refuse cleanup. Coverage classification: add/update. Focused run-control 11/11, protocol 64/64, controller 37/37, init 203/203, check, and typecheck pass after compact template synchronization; normal loop dispatch was not changed.

Independent review returned must-fix with three bounded owned findings: persisted run relationships need protocol-level safe-ID/self-reference rejection; destructive coverage must prove blocked-predecessor retention and release only by an exact terminal-done reconciled successor while failed/incomplete successors retain it; and public/generated/durable guidance plus CLI tests must state and cover exact 0/1 exits including validation and both aliases. Task remains In Progress for remediation and fresh re-review.

Review remediation completed. Persisted start-envelope decoding now enforces safe bounded, non-self, unique relationship identities in addition to controller target/digest validation. Added real terminal reconciled blocked and failed run fixtures: absent, active, and failed supersession retain blocked predecessors; only exact terminal-done reconciled supersession releases one, with post-delete validation preserving audit identity. Expanded CLI coverage for validation success/failure, shadow proposal success, malformed/stale cleanup refusal, and both compatibility aliases; source/generated/README/AGENTS/doc-3/doc-4 now document exact one-JSON 0/1 semantics. Fresh verification passes controls 13/13, protocol 64/64, controller 37/37, init 203/203, pnpm check, pnpm typecheck, full 712/712, pnpm build, and git diff --check. Fresh re-review remains required.

Final review passed with no findings after all three prior keys were independently confirmed resolved. Final validation: controls 13/13, protocol 64/64, controller 37/37, init 203/203, pnpm check, pnpm typecheck, full pnpm test 712/712 across 26 files, pnpm build, and git diff --check pass. Documentation drift: source-generated-sync and durable-doc-drift completed — source templates/generated artifacts/README/AGENTS plus doc-3/doc-4 are synchronized and reread; no durable decision drift remains. Milestone-level map-repo is explicitly deferred until the TASK-88 implementation sequence completes. Residual scope: shadow comparison remains comparison:not-performed; TASK-88.12 parity and any owner-approved cutover remain separate and unauthorized.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Exposed stable non-cutover production-v2 run controls: versioned list/show/validate, exact single-run preview-cleanup/cleanup with ownership and full inventory/reference freshness, and replay-only shadow evidence with explicit no-authority/no-write flags. Added strict typed digest-bound depends-on and successful reconciled supersedes retention relationships so blocked predecessors remain protected until exact successful completion evidence exists. Preserved normal prompt-controller routing, added compatibility aliases and documented 0/1 exits, synchronized source/generated workflows, README, AGENTS, doc-3, and doc-4, and resolved all independent review findings. Verified controls 13/13, protocol 64/64, controller 37/37, init 203/203, full tests 712/712, check, typecheck, build, and diff-check. Shadow parity/cutover remains deferred to TASK-88.12 and separate owner approval; map-repo remains deferred until TASK-88 completes.
<!-- SECTION:FINAL_SUMMARY:END -->
