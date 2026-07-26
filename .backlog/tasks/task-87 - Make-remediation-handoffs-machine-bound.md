---
id: TASK-87
title: Make remediation handoffs machine-bound
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 05:09'
updated_date: '2026-07-26 05:43'
labels:
  - forbin
  - loop
  - recovery
  - reliability
dependencies: []
references:
  - TASK-79.2
  - TASK-82
  - TASK-85
  - TASK-86
  - src/commands/forbin-materialization-bundle.ts
  - src/commands/forbin-remediation.ts
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - test/forbin-remediation.test.ts
  - test/forbin-recovery.test.ts
priority: high
type: bug
ordinal: 110000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Prevent Forbin loop remediation from reconstructing canonical evaluator envelopes through worker prompts. Persist each approved remediation evaluator input and result as digest-bound private bytes, pass workers only a compact opaque receipt, and fail closed on unavailable, tampered, stale, mismatched, or unsafe bundles. This corrects the TASK-79 attempt-3 handoff failure while preserving root-controller ownership, one-active-worker serial execution, bounded recovery, existing remediation budgets, unrelated worktree changes, and all UI/git/split restrictions.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A supported gb loop preparation command validates an exact remediation envelope and evaluator result, writes canonical bytes under the owned private handoff root, and returns a compact identity- and digest-bound receipt
- [x] #2 A supported receipt evaluation command verifies bundle ownership, permissions, identity, and digests, reruns deterministic remediation evaluation, and returns the exact derived action without reconstructing fields from prompt text
- [x] #3 A supported cleanup command removes only the digest-verified owned remediation bundle after controller acknowledgement and never reopens or retries authorization
- [x] #4 Remediate-task workers receive only the exact opaque remediation receipt as machine-consumed evidence; controller and worker templates prohibit summarized or reconstructed remediation envelope fields
- [x] #5 The same retained receipt supports at most one unchanged-state no-write transport-omission redispatch, while missing, malformed, symlinked, non-private, stale, mismatched, tampered, write-crossed, repeated, semantic, owner, or unsafe cases remain terminal
- [x] #6 Existing evaluate-remediation input compatibility, remediation history/budget semantics, serial queue behavior, and unrelated worktree preservation remain unchanged
- [x] #7 Automated tests cover prepare/evaluate/cleanup, v1 and v2 envelopes, private-file and digest enforcement, same-receipt recovery, prompt omission regression, tampering, missing bundle, stale identity, cleanup refusal, and terminal recovery boundaries
- [x] #8 Source templates, generated Forbin loop/task-runner/remediation artifacts, README, and durable workflow/risk context are synchronized with the machine-bound remediation handoff contract
- [x] #9 Focused tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass; finalization records documentation drift and recommends milestone-level /map-repo when appropriate
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Extract the proven symlink-free, private-file, digest, identity, and cleanup lifecycle into one internal Forbin handoff bundle store while preserving every existing materialization command, schema, issue, and regression. 2. Add a remediation-specific version-1 preparation envelope and opaque receipt that bind task/attempt identity, exact evaluator input, freshly reproduced evaluator result, effective action/subset, and approval evidence; expose prepare/evaluate/cleanup CLI commands while retaining evaluate-remediation --input unchanged. 3. Update root controller, task-runner, remediation, and loop templates so remediate-task receives only the retained receipt, evaluates it before writes, reports typed missing-receipt evidence, and permits only one proven no-write same-receipt redispatch. 4. Add focused lifecycle, adversarial filesystem, v1/v2 evaluator, CLI, prompt-omission, recovery, compatibility, and cleanup tests; synchronize generated artifacts. 5. Update README and exact durable workflow/risk context with the established contract, run focused and full verification, then complete required review and finalization.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Slice 1: extracted canonical private handoff byte creation, verified loading, digest/ownership checks, and identity-bound cleanup into src/commands/forbin-private-bundle-store.ts; materialization now delegates to it without changing public schemas or behavior. Coverage classification: retain for materialization, defended by all 14 existing focused bundle tests. Verified pnpm vitest run test/forbin-materialization-bundle.test.ts and pnpm typecheck.

Slice 2: added remediation-specific prepare/evaluate/cleanup private bundle lifecycle and additive gb loop CLI commands. Receipts bind task, explicit attempt, opaque attempt token, canonical bytes, evaluator input/result digests, authorization kind/evidence, and derived finding plan; receipt evaluation returns the complete machine-consumed input/result/plan. Added v1/v2, automatic/approved, binding, repeat-evaluation, tamper, private-file, cross-kind, symlink, missing-bundle, cleanup-race, and cleanup tests. Coverage classification: add. Verified focused bundle tests 24/24, pnpm check, and pnpm typecheck.

Slices 3-4: updated Forbin controller, loop, task-runner, remediation, recovery-policy, and generated managed artifacts so remediation workers receive only opaque receipts, evaluate them before writes, use derived plans, and permit only one unchanged no-write same-receipt retry. Added prompt-reconstruction terminal regression and expanded lifecycle/security tests, including disjoint subset and stale receipt identity. README now documents prepare/evaluate/cleanup and hard-stop boundaries. Focused init/recovery/remediation bundle verification passes 250/250 with pnpm check and pnpm typecheck. Durable doc-3/doc-4 synchronization remains for the bounded finalization Scribe handoff.

Full validation: pnpm check, pnpm typecheck, pnpm build, and git diff --check passed. The first pnpm test run had one unrelated agent-browser SIGTERM cleanup timing failure; its focused retry passed, and the complete rerun passed 511/511. TASK-87 focused init/recovery/remediation/materialization coverage remains 264/264. Implementation review is pending before the bounded doc-3/doc-4 Scribe handoff and finalization.

User explicitly declined optional gb-reviewer invocation and instructed finalization to proceed. Review bypass basis: review=ask/user-declined. Full implementation and verification evidence remains unchanged.

Final documentation gate completed: fresh Scribe updated and reread doc-3 and doc-4 only with the remediation receipt lifecycle, glossary, recovery constraints, transport risks, search terms, and evidence. README/source/generated sync was already implementation-owned. Post-documentation git diff --check passed. Documentation drift: no remaining durable drift; recommend milestone-level /map-repo after TASK-79 resumes and completes.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented machine-bound remediation handoffs: a shared race-safe private bundle store, remediation prepare/evaluate/cleanup CLI lifecycle, task/attempt/authorization/evaluator/plan binding, receipt-only worker prompts, one unchanged no-write same-receipt recovery, and terminal tamper/staleness/write/safety boundaries. Synchronized source templates, generated Forbin artifacts, README, doc-3, and doc-4. Verified focused TASK-87 coverage 264/264, pnpm check, pnpm typecheck, pnpm build, git diff --check, and full tests 511/511 on rerun after one unrelated timing failure passed focused retry. User declined optional independent review. Documentation drift: none remaining; recommend milestone-level /map-repo after TASK-79 completes.
<!-- SECTION:FINAL_SUMMARY:END -->
