---
id: TASK-94.3.2
title: Run the cross-release campaign and decide Forbin retention
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-12 21:23'
updated_date: '2026-08-13 05:11'
labels:
  - forbin
  - loop
  - reliability
  - cutover
dependencies:
  - TASK-94.3.1
references:
  - src/commands/forbin-cutover-evidence.ts
  - test/opencode-production-worker-host.test.ts
  - test/forbin-production-controller.test.ts
  - test/forbin-production-run-protocol.test.ts
parent_task_id: TASK-94.3
priority: high
type: task
ordinal: 152000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
After TASK-94.3.1 proves the measuring system, run the full disposable live campaign across every published OpenCode release admitted by the existing production compatibility range. Acquire and verify exact release binaries only through a separately approved, reproducible process, then collect and reconcile campaign journals, OpenCode session evidence, Backlog state, Git state, and repository mutations. Apply TASK-94.3 thresholds exactly and issue one binary retain-or-retire recommendation. This task does not weaken thresholds, broaden compatibility, retry quarantined runs, use Jonah or another user repository, activate another controller, remove functionality, or publish changes without owner approval.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The approved release inventory identifies every published canonical OpenCode release in the existing supported range and records reproducible asset provenance, upstream and local digests, binary version, and health version before trials count
- [ ] #2 Every admitted release completes at least 100 normal live dispatches and at least 30 trials for each of the five required fault classes using only the verified TASK-94.3.1 campaign system
- [ ] #3 Reconciled evidence proves zero duplicate canonical user messages, message parts, assistant roots, worker executions, task-state writes, and repository mutations for every dispatch identity
- [ ] #4 All post-admission transport failures reconcile autonomously, and at least 99 percent of eligible injected transport failures reach a definitive outcome without owner action
- [ ] #5 Every dispatch, reconciliation, restart, timeout, optional idempotent resubmission, and terminal decision is reproducible from append-only journal and exact host evidence, with cleanup and evidence integrity verified
- [ ] #6 Any duplicate, unsafe or unprovable admission contract, or more than 1 percent unresolved eligible faults produces a retire recommendation; otherwise the result recommends retention without claiming broader compatibility
- [ ] #7 A retain result synchronizes the exact compatibility and workflow evidence needed to continue loop mode; a retire result proposes a bounded removal task set but performs no removal without owner approval
- [ ] #8 Normal repository verification passes; finalization reports documentation drift and recommends /map-repo after TASK-94 completes
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Task-size preflight: ready. This is one cohesive retention-decision outcome with durable serial gates: launcher qualification, separately approved acquisition, separately approved live execution, then evidence reconciliation. Keep one task; splitting would detach the immutable inventory/manifest identity from the recommendation. The campaign may span multiple bounded sessions, but exactly one coordinate and one evidence writer run at a time.

1. Add a distinct retention-only launcher and inventory contract around the reviewed TASK-94.3.1 runner. It accepts only a frozen explicit pre-acquired inventory, binds upstream release metadata, archive and extracted-binary digests, exact Ghostbox entry identity, host/toolchain facts, evidence-root ownership, deterministic serial order, and fixed quotas; it never downloads assets or targets a user repository.
2. Close pre-launch reliability gaps without weakening evidence: move every fallible preflight before reservation where possible, use isolated environment evidence reads, stop permanently on any post-reservation unprovable state, and make the evaluator issue the required retire recommendation rather than retrying a quarantined coordinate. Add focused negative tests for drift, duplicate launch, reservation interruption, and retention/smoke boundary separation.
3. Run a no-live 3,500-coordinate scale qualification using full-shape synthetic evidence to measure append/replay latency, evidence bytes, file/inode count, and projected host budget. If the append-only store is not operationally bounded, stop and report the concrete blocker rather than silently redesigning or weakening it.
4. Freeze a point-in-time canonical release inventory for the existing >=1.18.5 <1.19.0 policy. Record UTC cutoff, official immutable tag metadata, exact Linux x64 asset identity/URL/size/upstream SHA-256, architecture/libc assumptions, retained metadata digest, and safe extraction procedure. Present the exact acquisition-only proposal and obtain explicit owner approval before any archive download.
5. After acquisition approval, download only the approved official assets into /tmp/opencode, retain metadata/archive bytes, verify local archive SHA-256 equals upstream SHA-256, safely extract, record executable SHA-256, and run no binaries. Re-read the inventory and produce the exact retention manifest/execution proposal.
6. Obtain a second explicit owner approval before any acquired binary execution, manifest initialization, OpenCode server start, or live trial. Bind that approval to inventory, manifest, Ghostbox entry, evidence-root, launcher, resource budget, deterministic order, and stop policy.
7. Execute all trials serially with one writer. Continue ordinary completed unresolved eligible faults until quotas finish; immediately stop and recommend retire on any duplicate, contradictory/unsafe evidence, cleanup failure, infrastructure-invalid completion, identity drift, or unprovable post-reservation state. Never retry a reserved/quarantined coordinate. Checkpoint append-only replay/evaluation after each completed coordinate and release/scenario slice.
8. Independently replay and reconcile campaign journals, OpenCode topology, provider/write witnesses, Backlog/Git/repository evidence, cleanup, and exact identities. Apply thresholds exactly and issue one retain-or-retire recommendation without broader compatibility claims or removal/publication.
9. Run focused tests during launcher work, then pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check. Coverage classification: add/update because retention authorization, inventory provenance, serial launch, quarantine, drift, and scale gates need regression defense. Request required independent review before finalization because the campaign controls a high-risk retention decision.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Started after TASK-94.3.1 was freshly reread Done and its conclusive reviewed smoke evidence confirmed. Preflight classification: ready with durable serial owner gates, not a further split. Current repository is clean; host is x86_64 glibc with 31 GiB free under /tmp. Point-in-time upstream research indicates 14 currently published canonical releases, 1.18.5 through 1.18.18, so fixed quotas schedule 3,500 live trials. The normal Linux x64 release archive exposes GitHub release asset SHA-256 metadata, but inventory must be re-enumerated and frozen before approval. No assets were downloaded and no acquired binary or live retention trial ran. Oracle critique identified two must-fix pre-approval controls: the current runner can strand a coordinate after durable reservation, and the append-only replay path may scale quadratically across 7,001 event files. The recorded plan therefore qualifies a distinct retention launcher, terminal fail-closed quarantine/retire semantics, isolated evidence reads, and a full-shape 3,500-coordinate no-live scale benchmark before asking for acquisition approval. Coverage classification: add/update for these new retention gates; smoke contracts remain retained and separate.

Retention launcher verification completed without downloading or executing release assets. Focused campaign/runner/retention tests passed 25 with 1 scale-only skip; typecheck, Biome check, build, and diff-check passed. The opt-in 3,500-trial qualification passed with 7,001 event files, 36,874,768 bytes, append 3,989 ms, replay 1,162 ms, and a valid synthetic retain evaluation. Full pnpm test reached 874 passed, 1 skipped, 2 failed: both unrelated agent-browser-preflight assertions observed the process-wide Node DEP0190 shell warning on stderr. Official GitHub release-by-tag metadata was read only; no archive was acquired. At cutoff 2026-08-13T05:10:34Z, latest is v1.18.18 and the supported canonical inventory is the 14 immutable, non-draft, non-prerelease releases v1.18.5 through v1.18.18. Every selected opencode-linux-x64.tar.gz asset has a present sha256 digest. Official API research confirms asset digest may otherwise be null and immutable=true protects release assets and the tag; acquisition must pin the GitHub API version and fail closed on metadata drift. Next state is the separate acquisition-only owner gate; live execution remains separately unauthorized.
<!-- SECTION:NOTES:END -->
