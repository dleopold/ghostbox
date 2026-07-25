---
id: TASK-85
title: Make split materialization handoffs machine-bound
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-25 21:18'
updated_date: '2026-07-25 22:53'
labels:
  - forbin
  - loop
  - split
  - recovery
dependencies:
  - TASK-84
references:
  - TASK-79
  - TASK-82
  - TASK-84
  - src/commands/forbin-split-lifecycle.ts
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - test/forbin-split-lifecycle.test.ts
priority: high
type: bug
ordinal: 103000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Fix the remaining end-to-end split materialization brittleness exposed by the latest TASK-79 run. The controller validated one immutable manifest and lifecycle envelope as proceed, but the fresh materializer reconstructed or invoked a different effective helper input and received manifest.revision-evidence-required; the exact helper input bytes were not returned, so the no-write retry was exhausted without a diagnosable semantic defect. Replace prose-mediated canonical-record reconstruction with a machine-bound, digest-verifiable handoff while preserving fail-closed state, safety, ownership, and write-boundary rules. This corrective task does not resume or implement TASK-79.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The controller produces one canonical versioned split-materialization bundle whose manifest, state snapshots, transport fields, authorization, validator result, and provenance are consumed without semantic reconstruction by a worker
- [x] #2 The handoff binds canonical input to a stable digest, and the materializer reports the exact helper input identity and parseable helper result so controller and worker evaluations can be compared objectively
- [x] #3 A valid controller-evaluated manifest cannot become manifest.revision-evidence-required solely because of handoff wrapping, nesting, omission, quoting, or worker-selected reconstruction
- [x] #4 A deterministic pre-write transport mismatch with unchanged relevant state is classified and corrected mechanically within the bounded recovery policy without consuming write authorization or a semantic split-revision attempt
- [x] #5 Relevant-state drift, malformed or digest-mismatched canonical input, missing canonical source records, partial or conflicting writes, semantic ambiguity, unsafe scope, and exhausted recovery remain fail-closed
- [x] #6 Regression tests reproduce the exact TASK-79 direct-proceed versus materializer-revision-evidence-required contradiction and prove successful no-write recovery plus terminal unsafe variants
- [x] #7 Source templates, generated Forbin and task-runner artifacts, compact workflow guidance, and durable context are synchronized with the machine-bound handoff contract
- [x] #8 Focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass; finalization records documentation drift and whether TASK-79 is safe to retry separately
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Preflight: ready (non-light). The corrective scope is coherent across the split lifecycle support command, controller/materializer policy templates, generated artifacts, and focused regressions. Owner-approved architecture: use only CLI-owned ephemeral bundles under /tmp/opencode/ghostbox/forbin-handoffs/, already allowlisted by Ghostbox agent permissions; never fall back to arbitrary paths. 1. Reproduce the TASK-79 contradiction with the exact valid manifest/lifecycle generation and identify every model-mediated reconstruction boundary. 2. Add a versioned canonical materialization-bundle contract: one preparation operation derives and stores the complete lifecycle input, manifest validator result, authorization kind/evidence, attempt token, deterministic provenance, and expected lifecycle result; canonical bytes are SHA-256 bound to a compact opaque receipt. 3. Add receipt-based evaluation and cleanup commands so the worker passes only bundle identity/digest, the helper consumes stored canonical input directly, reports exact input/result identity, and no model reconstructs lifecycle JSON. Missing, malformed, stale, digest-mismatched, symlinked, or non-owned artifacts fail before Backlog writes; unchanged omitted-receipt recovery resends the same receipt once without consuming write authorization or semantic revision budget. 4. Update controller, task-runner, recovery policy, CLI wiring, and focused regression coverage; synchronize source-generated Forbin artifacts and bounded public/durable guidance. Test disposition: add dedicated bundle tests and update lifecycle/template regressions because a new executable support contract is introduced. 5. Run focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check; then complete required review/documentation/finalization gates and record whether TASK-79 is separately retryable.

6. Remediate review findings materialization-effective-manifest-identity, materialization-recovery-not-machine-enforced, and bundle-root-symlink-and-race-safety: reject revision-bearing materialization generations, add executable same-receipt recovery scenarios and bounded outcomes, harden root/path/file-descriptor/cleanup identity checks, add focused unsafe regressions, rerun full verification, and obtain fresh independent re-review.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Read-only pre-implementation review confirmed the failure is transport, not manifest semantics: controller and worker currently reconstruct large lifecycle JSON through prompts, while the helper has no bundle identity or exact-input evidence. Repository mapping found the bounded surface in forbin-split-lifecycle, loop CLI wiring, recovery policy, Forbin/task-runner templates, generated artifacts, and focused lifecycle/recovery/init tests. High-risk critique rejected inline JSON plus a digest as detection-only; the mechanism that actually removes reconstruction is a CLI-owned opaque temporary bundle referenced by receipt and digest, with lifecycle evaluation consuming the artifact directly. This requires an explicit policy decision that narrowly scoped ephemeral transport files are permitted while controller repository, Backlog, implementation, and materialization writes remain forbidden.

Implemented the machine-bound split-materialization transport. Added private canonical bundles under /tmp/opencode/ghostbox/forbin-handoffs with exclusive 0600 creation under a 0700 owned root, six-field opaque receipts, canonical byte and helper input/result SHA-256 identities, authorization binding, freshly rederived validator/lifecycle equality, exact derived child plans, symlink/private-file/identity/digest failure gates, and receipt-verified cleanup. Added prepare-materialization, evaluate-materialization, and cleanup-materialization support commands. Updated Forbin controller/task-runner/recovery policy so workers receive only the receipt, omitted-receipt recovery resends the same artifact once, invalid bundle evidence is terminal, and cleanup cannot reopen authorization. Test disposition: add dedicated bundle/incident coverage and update recovery/template assertions. Focused verification passed: 297/297 across bundle, lifecycle, recovery, manifest, and init suites; pnpm check, pnpm typecheck, and git diff --check passed. Runtime source proof also prepared, evaluated, and cleaned one canonical receipt successfully with identical helper digests and action=proceed.

Strengthened the contract after focused review: preparation and receipt objects now reject extra keys; bundle taskId must match the immediate parent; approved modes bind exact approval evidence, manifest, and validator result; automatic mode requires null approval fields; and the helper exposes one derived materialization plan while the worker independently retains relevant-state and Backlog reread gates. Focused verification is now 299/299. Full verification passed: pnpm check, pnpm typecheck, pnpm test (468/468), pnpm build, and git diff --check. Runtime source-mode prepare/evaluate/cleanup completed successfully against the fixed allowlisted bundle root, with the same helper input/result digests and no Backlog writes.

Independent review verdict: must-fix. Findings: (1) a revision replacement could yield original plan semantics paired with replacement provenance; (2) materialization receipt omission recovery existed only in generated prose rather than the executable recovery scenario; (3) root/ancestor symlink checks and cleanup same-file guarantees were incomplete. Finalization is blocked pending bounded remediation, focused/full verification, and fresh re-review.

Remediated all three must-fix findings. Effective-manifest identity: materialization preparation now rejects any revision-bearing lifecycle input and evaluation requires direct manifest provenance to equal helper provenance. Executable recovery: the handoff scenario now models materialization receipt omission, exact retained retry identity, bundle availability, unchanged/no-write evidence, one retry, successful materialized continuation, and terminal changed-receipt, unavailable, drift, write, and repeated cases. Filesystem safety: preparation/evaluation/cleanup require a realpath-equal, symlink-free, current-user-owned private root; bundles are opened O_NOFOLLOW and checked by file descriptor identity; cleanup atomically renames to a private tombstone, verifies the same inode, restores mismatches when possible, and never deletes a replacement. Added replacement-manifest, root replacement, symlinked ancestor, non-private root, and cleanup replacement regressions. Focused remediation verification passed: 260/260, pnpm check, pnpm typecheck, and git diff --check.

Second review narrowed the remaining blocker to root hierarchy creation/substitution. Remediated with directory-file-descriptor anchoring: root components are traversed one at a time from / using O_DIRECTORY|O_NOFOLLOW; missing components are created only relative to an already opened verified parent, so symlinked ancestors receive no mkdir side effect. Bundle create/read/rename/remove use /proc/self/fd anchored paths; root path identity is rechecked around writes/reads/cleanup, and replacement hierarchies are never touched. Added no-side-effect ancestor rejection and root replacement tests for preparation, evaluation, and cleanup. Focused verification passed 262/262; full pnpm test passed 479/479; pnpm check, pnpm typecheck, pnpm build, and git diff --check passed. A second anchored runtime prepare/evaluate/cleanup proof returned identical helper digests, action=proceed, and removed the owned bundle.

Final independent review passed with no findings after all remediation. Automatic bounded documentation handoff completed and was independently reread: doc-3 records the machine-bound flow, doc-4 records bundle/receipt glossary and transport risks, and only the existing AGENTS.md split-lifecycle bullet was replaced. Documentation drift: none remains after source/generated, README, durable docs, and compact guidance synchronization. TASK-79 is safe to retry separately through a fresh explicit loop request using the new receipt path; TASK-85 itself does not resume or authorize that queue.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Replaced prose-reconstructed split materialization handoffs with private canonical bundles and strict opaque receipts. The CLI now prepares, digest-binds, evaluates, and cleans exact materialization generations; workers receive only receipt identity, executable recovery permits one unchanged same-receipt redispatch, and revision hybrids, stale or invalid evidence, symlink/root substitution, path replacement, and unsafe write states fail closed. Synchronized controller/task-runner templates, generated artifacts, README, AGENTS.md, doc-3, and doc-4. Final independent review passed. Verified with focused tests 262/262, full tests 479/479, pnpm check, pnpm typecheck, pnpm build, git diff --check, and anchored runtime prepare/evaluate/cleanup with identical helper digests, action=proceed, and removed=true. Documentation drift: none remains. TASK-79 is safe to retry only through a separate explicit loop request.
<!-- SECTION:FINAL_SUMMARY:END -->
