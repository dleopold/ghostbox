---
id: TASK-94.1
title: Prove OpenCode worker admission and idempotency semantics
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-12 18:03'
updated_date: '2026-08-12 19:17'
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
Characterize the real OpenCode worker-admission boundary before changing production-v2. Compare prompt_async and the synchronous message route using exact caller-supplied message identities, exact message reads, session status, terminal assistant evidence, dropped connections, delayed responses, controller interruption, and duplicate submissions against disposable live sessions. Determine whether any supported release provides atomic idempotent admission or an authoritative negative-admission fence. This task is evidence-only: it must not change production loop routing, retry the Jonah incident, mutate a user repository, broaden compatibility, or authorize redispatch.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The probe records exact supported OpenCode versions, endpoints, payload and response shapes, persistence order, status semantics, and authoritative versus non-authoritative evidence
- [ ] #2 Disposable live scenarios cover normal admission, disconnect before observed admission, disconnect after admission before response, delayed response, response reset, server interruption, exact-message reread, and duplicate same-message-ID submission
- [ ] #3 Results distinguish positive admission, running, terminal success, terminal error or abort, and genuinely ambiguous absence without treating idle status, empty messages, worktree state, or elapsed time as a negative admission proof
- [ ] #4 Duplicate-submission behavior is measured for canonical user messages, parts, assistant roots, worker executions, and repository mutations; any duplicate is a failed idempotency result
- [ ] #5 The final evidence states whether synchronous message dispatch should replace prompt_async and whether one same-ID resubmission can ever be safe; unproven behavior is reported as unsupported
- [ ] #6 No production authority or compatibility policy changes occur, and finalization includes a one-line documentation-drift assessment
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Freeze the qualification target to the exact published OpenCode releases currently inside ">=1.18.5 <1.19.0"; record each binary version and hash, and audit the tagged endpoint, storage, status, queue, disconnect, collision, and restart paths. Classify source-equivalent cohorts, but run baseline and collision probes on every exact release and the full fault matrix on every distinct cohort unless equivalence is proven. Do not pre-qualify future patches.
2. Build or reuse an opt-in, disposable admission probe below the production host one-attempt guard. Use a dedicated server and data root, isolated empty temporary repository, denied tools and ambient credentials, and a controlled provider/model double that records invocation IDs and can gate or delay completion. Keep the harness outside normal tests and ensure it cannot target Jonah, an active session, or a user repository. Stop for owner approval if this isolation requires new external infrastructure or credentials.
3. Exercise both "/prompt_async" and synchronous "/message" with caller-supplied message IDs. Capture exact request bytes, response status/body/timing, exact-message and message-list snapshots, status transitions, assistant-parent evidence, provider invocation ledger, and any repository mutation ledger. Separate atomic admission, single provider invocation, terminal response, and external-effect uniqueness; one durable row never proves one execution.
4. Run the minimum causal matrix: normal admission; sequential exact duplicate; concurrent exact duplicate; same-ID divergent-body collision; provider delay beyond 10 seconds; full request delivered with response delayed, dropped, or reset; abrupt server loss after durable admission but before client acknowledgement followed by same-data-root restart; exact reread after restart; terminal success; terminal error or abort; and a pre-admission control where the proxy proves the request was never forwarded. Use proxy/barrier fault gates rather than sleep-only timing.
5. Analyze evidence conservatively. Empty reads, idle or absent status, elapsed time, worktree state, disconnect, and client cancellation are never negative-admission proof. A same-ID retry is supportable only if source shows atomic uniqueness and enqueue ordering and every qualified cohort proves no overwrite, no second provider invocation, no second assistant root, and no second mutation under concurrent, lost-acknowledgement, and abrupt-restart cases. Any duplicate is decisive disproof.
6. Compare endpoints without changing production: recommend synchronous replacement only if it materially narrows admission ambiguity across all qualified cohorts without converting ordinary model latency or disconnect into a worse transport ambiguity and without weakening restart reconciliation. Otherwise retain prompt_async and no redispatch. Record explicit supported guarantees, unsupported inferences, release limits, raw-evidence location, and the verdict as task notes/final summary.
7. Add only evidence-harness and deterministic analysis tests needed by this spike; do not modify production routing, compatibility policy, retry authority, Jonah state, or user repositories. Run focused verification plus pnpm check, pnpm typecheck, pnpm test, pnpm build when package/CLI shape is touched, and git diff --check. Obtain independent review of the evidence and conclusion before finalization, then record the required one-line documentation-drift assessment.

8. Harness reliability correction after two non-evidentiary timeouts: bound every HTTP, child-process, shutdown, and overall probe await; isolate Git from ambient configuration; drain bounded OpenCode logs; release provider holds and settle cleanup in finally; correlate provider calls and message payload digests per scenario; preserve settlement failures; and add setup, lifecycle, and single-scenario smoke modes. Run the staged smoke sequence before any full matrix or release expansion.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Slice 1 source audit and installed-release probe: tagged source and current docs show both /prompt_async and synchronous /message accept caller messageID, create/update the user message and parts before reply processing, expose process-local status, and provide no documented atomic duplicate-ID guard, negative-admission fence, disconnect guarantee, or restart continuation. Published in-range releases are 1.18.5 through 1.18.16; relevant source cohorts split at 1.18.15 due message-loop ordering/parent-link changes. Added an opt-in isolated probe with temporary Git repository and HOME/XDG roots, pure OpenCode server, denied tools/plugins/ambient credentials, local OpenAI-compatible provider ledger, causal proxy faults, exact message/part/assistant/provider/mutation evidence, deterministic conservative classifier tests, bounded I/O/process/cleanup, and staged smoke modes. Coverage classification: add, because evidence classification and duplicate counting need deterministic regression defense; live scenarios remain opt-in. Two initial full-probe timeouts were rejected as evidence; after Oracle critique, lifecycle bounds, isolated Git, stream draining, hold cleanup, scenario correlation, exact stability, and smoke modes were added. Setup, lifecycle, and prompt_async-normal smoke tests now terminate cleanly. Installed OpenCode 1.18.16 evidence: both endpoints return success for sequential, concurrent, and divergent same-ID submissions while persisting one user row with two parts; divergent text digests coexist under one identity, so same-ID resubmission is unsafe even where one provider invocation/assistant root is observed. Synchronous /message timed out under provider delay while execution continued to terminal completion, so replacement is not recommended. prompt_async response reset/drop after upstream 204 reconciled to exact terminal evidence; pre-forward reset proved only proxy non-forwarding and remains ambiguous from ordinary client evidence. Abrupt restart preserved admitted user/assistant identities but did not resume the in-flight provider call. No repository mutations occurred. Current verification: focused probe tests 5/5, pnpm typecheck, pnpm check, and git diff --check pass. Remaining work: obtain explicit approval to acquire disposable exact 1.18.5-1.18.15 binaries for per-release baseline/collision probes, narrow exact-session status/error evidence, run full verification/review, and finalize the conservative verdict.
<!-- SECTION:NOTES:END -->
