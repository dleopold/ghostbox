---
id: TASK-94.1
title: Prove OpenCode worker admission and idempotency semantics
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-12 18:03'
updated_date: '2026-08-12 19:54'
labels:
  - forbin
  - loop
  - opencode
  - reliability
dependencies: []
references:
  - src/commands/opencode-production-worker-host.ts
  - test/opencode-production-worker-host.test.ts
  - 'https://opencode.ai/docs/server'
parent_task_id: TASK-94
priority: high
type: spike
ordinal: 148000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Characterize the real OpenCode worker-admission boundary for the currently installed owner-selected release before changing production-v2. Compare prompt_async and the synchronous message route using exact caller-supplied message identities, exact reads, status, terminal assistant evidence, dropped connections, delayed responses, controller interruption, and duplicate submissions against disposable live sessions. Determine whether the current release provides atomic idempotent admission or an authoritative negative-admission fence. Backward compatibility is explicitly out of scope. This task is evidence-only: it must not change production loop routing, retry the Jonah incident, mutate a user repository, alter compatibility policy, or authorize redispatch.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The probe records the exact installed OpenCode version and binary identity where available, endpoints, payload and response shapes, persistence order, status semantics, and authoritative versus non-authoritative evidence
- [x] #2 Disposable live scenarios on the installed release cover normal admission, disconnect before observed admission, disconnect after admission before response, delayed response, response reset, server interruption, exact-message reread, and duplicate same-message-ID submission
- [x] #3 Results distinguish positive admission, running, terminal success, terminal error or abort, and genuinely ambiguous absence without treating idle status, empty messages, worktree state, or elapsed time as a negative admission proof
- [x] #4 Duplicate-submission behavior is measured for canonical user messages, parts, assistant roots, worker executions, and repository mutations; any duplicate is a failed idempotency result
- [x] #5 The final evidence states whether synchronous message dispatch should replace prompt_async and whether one same-ID resubmission can ever be safe; unproven behavior is reported as unsupported
- [x] #6 No production authority or compatibility policy changes occur, backward compatibility remains out of scope, and finalization includes a one-line documentation-drift assessment
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Audit the currently installed OpenCode release and tagged source for endpoint, storage, status, queue, disconnect, collision, and restart behavior. Record exact version and binary identity where available. Backward compatibility and older-release acquisition are explicitly out of scope.
2. Use the opt-in disposable admission probe below the production host one-attempt guard: dedicated server and data root, isolated empty temporary repository, denied tools and ambient credentials, and a controlled provider double that records invocation IDs and gates completion. Keep it outside normal tests and unable to target Jonah, active sessions, or user repositories.
3. Exercise both /prompt_async and synchronous /message with caller-supplied message IDs. Capture exact request and response evidence, exact-message and list snapshots, exact-session status transitions, assistant-parent evidence, provider invocation ledger, persisted part digests, and repository mutation ledger. Separate admission, provider invocation, terminal response, and external-effect uniqueness.
4. Complete the current-release causal matrix: normal admission; sequential and concurrent exact duplicates; divergent same-ID collision; provider delay beyond the client timeout; request not forwarded; full request delivered with response delayed, dropped, or reset; abrupt server loss after durable admission followed by same-data-root restart and exact reread; terminal success; terminal error or retry; and abort.
5. Analyze conservatively. Empty reads, idle or absent status, elapsed time, worktree state, disconnect, and cancellation are never negative-admission proof. Any duplicate user part, assistant root, provider invocation attributable to resubmission, or mutation is decisive disproof of idempotency.
6. Recommend synchronous replacement only if it materially narrows admission ambiguity without converting ordinary model latency into worse transport ambiguity or weakening restart reconciliation. Otherwise retain prompt_async and no redispatch. Record explicit guarantees, unsupported inferences, current-release limits, and the verdict.
7. Keep all changes evidence-only: no production routing, compatibility policy, retry authority, Jonah state, or user-repository changes. Run focused verification, pnpm check, pnpm typecheck, pnpm test, pnpm build when package shape is touched, and git diff --check. Obtain independent review before finalization and record documentation drift.
8. Preserve the harness reliability correction established after two rejected non-evidentiary timeouts: bound all I/O/process/cleanup, isolate Git, drain bounded logs, release holds in finally, correlate scenario evidence, preserve settlement failures, and require staged smoke modes before full execution.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Slice 1 source audit and installed-release probe: tagged source and current docs show both /prompt_async and synchronous /message accept caller messageID, create/update the user message and parts before reply processing, expose process-local status, and provide no documented atomic duplicate-ID guard, negative-admission fence, disconnect guarantee, or restart continuation. Published in-range releases are 1.18.5 through 1.18.16; relevant source cohorts split at 1.18.15 due message-loop ordering/parent-link changes. Added an opt-in isolated probe with temporary Git repository and HOME/XDG roots, pure OpenCode server, denied tools/plugins/ambient credentials, local OpenAI-compatible provider ledger, causal proxy faults, exact message/part/assistant/provider/mutation evidence, deterministic conservative classifier tests, bounded I/O/process/cleanup, and staged smoke modes. Coverage classification: add, because evidence classification and duplicate counting need deterministic regression defense; live scenarios remain opt-in. Two initial full-probe timeouts were rejected as evidence; after Oracle critique, lifecycle bounds, isolated Git, stream draining, hold cleanup, scenario correlation, exact stability, and smoke modes were added. Setup, lifecycle, and prompt_async-normal smoke tests now terminate cleanly. Installed OpenCode 1.18.16 evidence: both endpoints return success for sequential, concurrent, and divergent same-ID submissions while persisting one user row with two parts; divergent text digests coexist under one identity, so same-ID resubmission is unsafe even where one provider invocation/assistant root is observed. Synchronous /message timed out under provider delay while execution continued to terminal completion, so replacement is not recommended. prompt_async response reset/drop after upstream 204 reconciled to exact terminal evidence; pre-forward reset proved only proxy non-forwarding and remains ambiguous from ordinary client evidence. Abrupt restart preserved admitted user/assistant identities but did not resume the in-flight provider call. No repository mutations occurred. Current verification: focused probe tests 5/5, pnpm typecheck, pnpm check, and git diff --check pass. Remaining work: obtain explicit approval to acquire disposable exact 1.18.5-1.18.15 binaries for per-release baseline/collision probes, narrow exact-session status/error evidence, run full verification/review, and finalize the conservative verdict.

Independent review verdict: must-fix. Bounded remediation owns three findings: separate proxy forwarding timeout from the client/provider timing experiment; make startup, command timeout, setup, and all resource cleanup failure-safe and reaped; and record/validate exact-message endpoint evidence for lost-response/delay/restart scenarios. Also strengthen per-scenario repository baselines and CLI argument validation where directly adjacent. No production, compatibility, or backward-compatibility work is authorized.

Final validation and review: reviewer remediation separated and validated client < provider < proxy timeouts; affected live run showed client timeout at 1001 ms, provider delay 1200 ms, proxy timeout 5000 ms, upstream HTTP 200 and no proxy error, followed by exact terminal completion. Every affected lost-response/delay/restart scenario now records exact-message HTTP 200, bounded body, exact user/session/role validation, and part digests. Acquisition, startup, command-timeout, hold, server, subprocess, setup-failure, and temporary-root cleanup are bounded and failure-safe; unknown options/scenarios and invalid timing fail before resource allocation. Per-scenario repository baselines observed no mutation. Fresh independent re-review passed with no findings. Final verification passed: focused probe tests 9/9 before documentation and 9/9 in the full suite, pnpm check, pnpm typecheck, full suite 841/841 with NODE_OPTIONS=--no-deprecation, pnpm build, and git diff --check. Plain pnpm test previously had only two unrelated Node DEP0190 stderr assertions; the documented no-deprecation suite passed. Scribe updated and primary Forbin reread doc-3/doc-4 with current-release admission facts. Documentation drift: durable-doc-drift resolved; source/generated/README/AGENTS unchanged by design.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Proved the current OpenCode 1.18.16 admission boundary with a bounded isolated live harness and deterministic analysis tests. Same-ID sequential, concurrent, and divergent submissions persist duplicate parts under one user identity, so a caller message ID is correlation—not an idempotency key—and same-ID redispatch is unsafe. Synchronous /message timed out while execution continued to exact terminal completion, so it is not recommended as a replacement. prompt_async lost acknowledgements from reset/drop reconciled through exact-message reads, while abrupt restart preserved admitted identities without resuming in-flight work; no authoritative negative-admission fence exists. No production routing, compatibility policy, Jonah state, or user repository changed. Independent re-review passed. Verified focused tests 9/9, check, typecheck, full tests 841/841 with NODE_OPTIONS=--no-deprecation, build, diff-check, and isolated live scenarios. Updated doc-3/doc-4. Documentation drift: durable-doc-drift resolved; source/generated/README/AGENTS unchanged.
<!-- SECTION:FINAL_SUMMARY:END -->
