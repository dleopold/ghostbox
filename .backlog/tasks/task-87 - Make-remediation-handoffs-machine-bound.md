---
id: TASK-87
title: Make remediation handoffs machine-bound
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 05:09'
updated_date: '2026-07-26 05:09'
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
- [ ] #1 A supported gb loop preparation command validates an exact remediation envelope and evaluator result, writes canonical bytes under the owned private handoff root, and returns a compact identity- and digest-bound receipt
- [ ] #2 A supported receipt evaluation command verifies bundle ownership, permissions, identity, and digests, reruns deterministic remediation evaluation, and returns the exact derived action without reconstructing fields from prompt text
- [ ] #3 A supported cleanup command removes only the digest-verified owned remediation bundle after controller acknowledgement and never reopens or retries authorization
- [ ] #4 Remediate-task workers receive only the exact opaque remediation receipt as machine-consumed evidence; controller and worker templates prohibit summarized or reconstructed remediation envelope fields
- [ ] #5 The same retained receipt supports at most one unchanged-state no-write transport-omission redispatch, while missing, malformed, symlinked, non-private, stale, mismatched, tampered, write-crossed, repeated, semantic, owner, or unsafe cases remain terminal
- [ ] #6 Existing evaluate-remediation input compatibility, remediation history/budget semantics, serial queue behavior, and unrelated worktree preservation remain unchanged
- [ ] #7 Automated tests cover prepare/evaluate/cleanup, v1 and v2 envelopes, private-file and digest enforcement, same-receipt recovery, prompt omission regression, tampering, missing bundle, stale identity, cleanup refusal, and terminal recovery boundaries
- [ ] #8 Source templates, generated Forbin loop/task-runner/remediation artifacts, README, and durable workflow/risk context are synchronized with the machine-bound remediation handoff contract
- [ ] #9 Focused tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass; finalization records documentation drift and recommends milestone-level /map-repo when appropriate
<!-- AC:END -->
