---
id: TASK-94.3.1
title: Build an auditable Forbin dispatch fault-campaign system
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-12 21:22'
updated_date: '2026-08-13 01:03'
labels:
  - forbin
  - loop
  - reliability
  - testing
dependencies: []
references:
  - src/commands/opencode-admission-probe.ts
  - src/commands/forbin-production-controller.ts
  - src/commands/forbin-production-run-protocol.ts
  - src/commands/forbin-run-store.ts
  - src/commands/opencode-production-worker-host.ts
  - test/opencode-admission-probe.test.ts
parent_task_id: TASK-94.3
priority: high
type: task
ordinal: 151000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Build and verify the measuring system needed by TASK-94.3 before collecting retention evidence. The system must run isolated disposable production-v2 dispatch trials against an explicitly supplied OpenCode binary, inject the five required transport and restart fault classes, and preserve enough append-only evidence to reproduce and evaluate every outcome. It must fail closed on incompatible release identity, malformed or incomplete evidence, cleanup uncertainty, and any duplicate identity or write. This task builds and validates the campaign system only; it does not acquire release binaries, run the full cross-release campaign, change compatibility policy, target a user repository, alter production routing, or decide retention.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A deterministic campaign contract defines normal dispatch and the five required fault classes, unique dispatch and trial identities, eligibility and terminal outcomes, fixed per-release quotas, and the 99 percent threshold without weakening TASK-94.3
- [ ] #2 The runner accepts only explicit OpenCode binary and evidence-root inputs, verifies binary digest plus reported and health versions against the existing compatibility policy, and uses isolated disposable repositories, configuration, credentials, sessions, and local provider effects
- [ ] #3 Each trial records append-only journal and exact host evidence sufficient to account for canonical user messages, message parts, assistant roots, worker executions, task-state writes, Git state, and repository mutations
- [ ] #4 Fault injection covers connection loss before observed admission, loss after admission before response, delayed response, response reset, and controller restart during reconciliation through the production-v2 dispatch path
- [ ] #5 The evaluator fails immediately on duplicate execution, rejects missing, malformed, stale, conflicting, overwritten, or cleanup-uncertain evidence, and reports quota, autonomous-reconciliation, definitive-outcome, and unresolved-fault totals per release
- [ ] #6 Focused tests prove evidence replay, interruption and restart behavior, duplicate detection, threshold boundaries, release identity rejection, append-only integrity, and safe cleanup; a bounded smoke campaign validates the harness without counting as TASK-94.3 retention evidence
- [ ] #7 Normal repository verification passes and source/generated workflow guidance remains synchronized where directly affected
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Task-size preflight: ready. This is one cohesive measuring-system outcome with a single evidence trust boundary. Implement it as serial internal slices; splitting again would separate the runner from the evaluator it must prove and create contract drift.

1. Freeze a version-1 campaign contract: normal plus five named fault classes; deterministic semantic trial IDs; fixed quotas of 100 normal and 30 per fault per release; scheduled, eligible, definitive, unresolved, invalid, and duplicate counters; and definitive-rate = definitive eligible injected fault trials / all eligible injected fault trials. Missing or invalid trials never satisfy quotas, post-admission nonterminal evidence is unresolved, and any duplicate is an immediate retire gate.
2. Add a private explicit-root append-only campaign store using write-once canonical event segments, previous-digest chaining, exclusive sequence creation, file and directory synchronization, immutable raw evidence digests, deterministic replay, and fail-closed corruption, gap, fork, stale-manifest, and unexpected-entry detection. Keep campaign evidence separate from production journals and preserve evidence after disposable runtime cleanup.
3. Add an isolated live adapter around the shipped production-v2 CLI route. Require absolute explicit OpenCode binary and evidence-root inputs; bind binary realpath/digest, --version, health version, gb binary digest, server/process identity, repository baseline, and manifest. Use a disposable Git/Backlog repository, HOME/XDG roots, local provider, denied ambient credentials/plugins, one owned OpenCode server, and an external causal proxy.
4. Implement the fixed external fault contracts: do not forward before admission; destroy downstream only after exact user admission is observed but before response delivery; delay the admitted response beyond the dispatch acknowledgement timeout; reset after the complete upstream response; and kill the controller process after durable reconciliation begins, then launch documented named resume from the same journal/session with no hidden memory or replacement dispatch. Every fault requires a positive actuator witness or the trial is infrastructure-invalid.
5. Capture independent pre/post exact OpenCode message topology, provider invocation count, production journal/replay, Backlog task fingerprint, Git HEAD/status, repository bytes/mutations, process exits, fault witnesses, and bounded cleanup inventory. Evaluate those observations rather than trusting runner labels; reject evidence identity mismatch, missing cleanup proof, contradictory host data, duplicate dispatch coordinates, more than one canonical user/part/assistant/provider execution/task write/repository mutation, or any second dispatch attempt.
6. Add a script for explicit manifest initialization, trial execution, replay/evaluation, and a separately identified bounded smoke manifest. Focused tests cover deterministic 3,250-row manifest generation for the currently known 13-release inventory, threshold boundaries, corruption/gaps/forks, crash windows, release mismatch, all fault triggers, controller process restart, duplicate accounting, repository safety, and cleanup. The smoke uses only the explicitly supplied installed compatible binary and proves plumbing, not retention, cross-release behavior, or statistical reliability.
7. Run focused suites after each slice, then pnpm check, pnpm typecheck, full tests, pnpm build because a package script/entrypoint changes, and git diff --check. Coverage classification: add, because the new evidence schema, replay, fault boundaries, process restart, duplicate gate, threshold denominator, and cleanup contract have no existing regression defense. Request independent review before finalization because the task requires a trustworthy measuring system; resolve must-fix findings before Done.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Slice 1 complete: added a version-1 deterministic campaign contract, fixed retention quotas and 99 percent denominator, semantic trial identities, private explicit-root write-once event segments with digest chaining and fsync, durable reservation/completion crash boundaries, fail-closed replay, and a read-only evaluator. It counts scheduled/reserved/completed/eligible/definitive/unresolved/invalid and rejects duplicate execution, cleanup gaps, stale receipts, corruption, gaps, unexpected entries, and post-admission non-autonomous outcomes. A deterministic 13-release inventory generates exactly 3,250 unique coordinates; smoke manifests remain explicitly non-retention. Focused tests pass 8/8; pnpm typecheck, pnpm check, and git diff --check pass. Coverage classification: add, because no prior campaign contract, evidence store, quota denominator, or duplicate gate existed.

Slice 2 implemented but is blocked before acceptance: added an explicit smoke-only live runner around the shipped dist/main.js gb loop execute route, isolated Git/Backlog/HOME/XDG/provider/OpenCode resources, binary/command/health/role/gb identity checks, external proxy fault actuators, exact journal/host/repository/cleanup evidence, and a CLI script. During bounded smoke, the runner exposed and corrected a real compatibility defect: production-v2 generated message IDs rejected by OpenCode 1.18.16; protocol now derives deterministic msg_-prefixed 40-hex IDs, and focused protocol/host/controller suites pass 144/144. After correction, prompt_async returns 204 and exact user plus one assistant root are persisted, but OpenCode never contacts the isolated provider; the assistant stays incomplete and controller returns unresolved. Two attempts failed at the same post-admission boundary. Per workflow, Oracle critique required one observation-only diagnostic before further acceptance attempts. That diagnostic confirmed the same condition with DEBUG server launch output but no provider request. No failed attempt counts as smoke evidence; runtime roots were removed and append-only evidence roots retain only explicit failed reservations or infrastructure-invalid evidence. Task remains blocked from final smoke until the isolated OpenCode provider startup stall is understood; do not extend timeouts, weaken evidence, or bypass the shipped route.

Owner-authorized retained diagnostic completed. Runtime /tmp/ghostbox-dispatch-campaign-OPdMPu preserved the isolated OpenCode log, SQLite DB, configuration, repository, and lock metadata after all processes were terminated. Exact DB events prove: custom config loaded with snapshot false; user message and canonical part persisted; assistant root persisted; session summary updated; then no assistant part, error, provider connection, loop/process/stream log, or terminal event before the unchanged 45-second bound. Provider/proxy event loop stayed responsive and no snapshot directory was created. Oracle follow-up determined this refutes the earlier snapshot/Git-stall hypothesis: the summary update is forked only after SessionProcessor.create and tool resolution, so the unresolved boundary is later in OpenCode 1.18.16 pre-process context/message preparation before SessionProcessor.process. Process separation or fixture changes would not correct that boundary faithfully. Stop threshold reached: no further acceptance attempts, timeout changes, permission/context changes, or alternate routing are justified. TASK-94.3.1 remains blocked because AC6 requires a passing bounded smoke campaign, not merely deterministic tests. Retained diagnostic evidence is non-retention and does not authorize TASK-94.3.2.

Owner explicitly authorized further investigation after the prior diagnostic stop threshold. This authorizes one bounded investigation of the unchanged isolated OpenCode 1.18.16 pre-process stall; it does not authorize timeout changes, fixture weakening, alternate routing, full campaign execution, release acquisition, or user-repository access. Investigation will first map the exact upstream pre-process call chain, then use one fresh disposable external process/syscall trace only if needed, and will stop on a concrete root cause or a confirmed upstream defect boundary.

Authorized bounded investigation found a harness isolation defect, not an upstream OpenCode dispatch defect. One fresh syscall trace showed OpenCode v1.18.16 launching npm dependency reification under the writable isolated XDG config root immediately before the pre-process stall; the trace contacted registry.npmjs.org and continuously downloaded package metadata while SessionTools.resolve waited for configuration dependencies. The runner now pre-creates the isolated OpenCode config directory read-only and sets pure isolation flags that disable default plugins, external skills, Claude prompt discovery, and project config. This removes ambient package installation and external context while preserving the shipped production-v2 route. The next bounded run reached the local provider exactly once. It also exposed a host parser defect: real OpenCode terminal assistants include structural step-start/step-finish parts around the one canonical text result, while the host required an array containing only one text part. The parser now permits only those two structural part kinds around exactly one canonical text result; focused host regressions cover the real shape. The campaign normal outcome now treats exact terminal worker evidence as definitive even when the intentionally blocked fixture result terminates the run through recovery rather than a run.terminal event. A full six-scenario smoke at /tmp/opencode/ghostbox-smoke-verified passed: valid smoke-complete, 6/6 reserved and completed, 5/5 eligible injected faults definitive, definitive rate 1.0, zero unresolved, duplicate, infrastructure-invalid, or evaluator issues, and complete cleanup. Manifest digest 22b7ab8244b1b27205837e1314b5889a3e9300cd6f957d03c5d23c019e3ff53b; evaluation digest 2364255d31485cab49021664746d737935b9fa269268c7b2e2776f3b3dcaa73f. This is smoke-only evidence and does not count toward TASK-94.3 retention.

Final verification: focused campaign/protocol/production-host suites pass 103/103; pnpm typecheck, pnpm check, pnpm build, and git diff --check pass. The first unmodified pnpm test run had 859/861 pass and only two unrelated agent-browser-preflight stderr assertions fail because Node 24 emitted DEP0190 from the test package runner. Re-running the unchanged full suite with NODE_OPTIONS=--no-deprecation passed 861/861, confirming no code failure. Coverage classification remains add: the runner isolation regression and real OpenCode structural assistant-part shape now have focused tests. Smoke evidence root /tmp/opencode/ghostbox-smoke-verified is retained; all six disposable runtime roots and owned processes were verified absent.
<!-- SECTION:NOTES:END -->
