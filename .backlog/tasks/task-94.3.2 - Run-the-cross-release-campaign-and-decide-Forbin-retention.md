---
id: TASK-94.3.2
title: Run the cross-release campaign and decide Forbin retention
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-12 21:23'
updated_date: '2026-08-13 16:24'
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
After TASK-94.3.1 proves the measuring system, validate Forbin dispatch retention against exact OpenCode 1.18.18, the owner-selected current release at the frozen 2026-08-13 cutoff. Replace the prior patch-range compatibility policy with a fail-closed exact-version contract, acquire and verify only the official Linux x64 1.18.18 binary through a separately approved reproducible process, then collect and reconcile campaign journals, OpenCode session evidence, Backlog state, Git state, and repository mutations. Apply TASK-94.3 thresholds exactly and issue one binary retain-or-retire recommendation for 1.18.18 only. This task does not claim backward or forward compatibility, weaken thresholds, retry quarantined runs, use Jonah or another user repository, activate another controller, remove functionality, or publish changes without owner approval.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The approved release inventory identifies exact OpenCode 1.18.18 and records reproducible official asset provenance, upstream and local digests, binary version, and health version before trials count
- [ ] #2 Exact OpenCode 1.18.18 completes at least 100 normal live dispatches and at least 30 trials for each of the five required fault classes using only the verified TASK-94.3.1 campaign system
- [ ] #3 Reconciled evidence proves zero duplicate canonical user messages, message parts, assistant roots, worker executions, task-state writes, and repository mutations for every dispatch identity
- [ ] #4 All post-admission transport failures reconcile autonomously, and at least 99 percent of eligible injected transport failures reach a definitive outcome without owner action
- [ ] #5 Every dispatch, reconciliation, restart, timeout, optional idempotent resubmission, and terminal decision is reproducible from append-only journal and exact host evidence, with cleanup and evidence integrity verified
- [ ] #6 Any duplicate, unsafe or unprovable admission contract, or more than 1 percent unresolved eligible faults produces a retire recommendation; otherwise the result recommends retention for exact 1.18.18 without broader compatibility claims
- [ ] #7 A retain result synchronizes exact-1.18.18 compatibility and workflow evidence needed to continue loop mode; a retire result proposes a bounded removal task set but performs no removal without owner approval
- [ ] #8 Normal repository verification passes; finalization reports documentation drift and recommends /map-repo after TASK-94 completes
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Task-size preflight: ready. Owner explicitly removed backward-compatibility scope and selected exact OpenCode 1.18.18. This remains one cohesive retention decision with serial acquisition and live-execution approvals; fixed per-release quotas now produce 250 trials.

1. Replace the bounded OpenCode patch-range descriptor/evaluator with a digest-bound exact-1.18.18 contract; intentionally stale prior attestations and update host/model/template/public wording without weakening health, role, endpoint, lifecycle, or durable-attestation checks.
2. Adapt retention inventory and campaign qualification to exactly one release while preserving 100 normal plus 30 trials for each of five fault classes, serial writer behavior, quarantine/retire semantics, and smoke separation.
3. Update regression coverage for exact-version acceptance, adjacent/old/new/noncanonical rejection, one-release 250-trial manifest generation, authorization binding, and scale behavior.
4. Run focused compatibility, host, model, init, campaign, runner, and retention tests; then pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check. Coverage classification: update/add because compatibility and campaign cardinality changed; retain all safety and evidence contracts.
5. Classify exact durable drift after implementation and verification. Synchronize source/generated/README behavior in implementation; route bounded current Backlog docs and managed AGENTS guidance through one final Scribe handoff while preserving completed task history.
6. Freeze and present the single official immutable v1.18.18 Linux x64 asset acquisition proposal. Obtain explicit acquisition-only approval before download, then verify archive/extracted binary without execution.
7. Obtain a second explicit approval before binary execution, manifest initialization, server start, or 250 live trials. Execute serially, independently reconcile evidence, and issue retain-or-retire for exact 1.18.18 only.
8. Request required independent review before finalization because this controls the production compatibility and retention decision.

9. Oracle pre-acquisition critique identified four mandatory hardening slices before approval: move retention reservation before any binary/server I/O; require all normal trials to finish definitive terminally; make metadata, archive, safe extraction, binary, inventory, and manifest one verified chain; and explicitly reject the superseded range policy through host/shadow/cutover boundaries before synchronizing current durable guidance. Acquisition approval remains blocked until these pass.

10. Required review returned changes-requested before acquisition. Add durable campaign bindings for acquisition plan, verified inventory, and explicit live authorization; enforce exact official GitHub API and asset identities plus pinned API-version semantics; make archive verification and extraction race/containment safe; add instrumented reserve-before-I/O and post-reservation failure tests; rerun verification and obtain a fresh independent review before requesting either approval.

11. Final review found one criterion-5 blocker despite the successful clean campaign: pinned executable snapshot ownership is created before the cleanup boundary and is absent from per-trial cleanup evidence. Move snapshot and runtime setup under one failure-safe cleanup boundary, record the snapshot root as an owned path with replay-visible absence, add observer/setup failure regressions, rerun fresh checks, and obtain a passing final review. Preserve the completed campaign evidence and do not rerun or reinterpret its results.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Started after TASK-94.3.1 was freshly reread Done and its conclusive reviewed smoke evidence confirmed. Preflight classification: ready with durable serial owner gates, not a further split. Current repository is clean; host is x86_64 glibc with 31 GiB free under /tmp. Point-in-time upstream research indicates 14 currently published canonical releases, 1.18.5 through 1.18.18, so fixed quotas schedule 3,500 live trials. The normal Linux x64 release archive exposes GitHub release asset SHA-256 metadata, but inventory must be re-enumerated and frozen before approval. No assets were downloaded and no acquired binary or live retention trial ran. Oracle critique identified two must-fix pre-approval controls: the current runner can strand a coordinate after durable reservation, and the append-only replay path may scale quadratically across 7,001 event files. The recorded plan therefore qualifies a distinct retention launcher, terminal fail-closed quarantine/retire semantics, isolated evidence reads, and a full-shape 3,500-coordinate no-live scale benchmark before asking for acquisition approval. Coverage classification: add/update for these new retention gates; smoke contracts remain retained and separate.

Retention launcher verification completed without downloading or executing release assets. Focused campaign/runner/retention tests passed 25 with 1 scale-only skip; typecheck, Biome check, build, and diff-check passed. The opt-in 3,500-trial qualification passed with 7,001 event files, 36,874,768 bytes, append 3,989 ms, replay 1,162 ms, and a valid synthetic retain evaluation. Full pnpm test reached 874 passed, 1 skipped, 2 failed: both unrelated agent-browser-preflight assertions observed the process-wide Node DEP0190 shell warning on stderr. Official GitHub release-by-tag metadata was read only; no archive was acquired. At cutoff 2026-08-13T05:10:34Z, latest is v1.18.18 and the supported canonical inventory is the 14 immutable, non-draft, non-prerelease releases v1.18.5 through v1.18.18. Every selected opencode-linux-x64.tar.gz asset has a present sha256 digest. Official API research confirms asset digest may otherwise be null and immutable=true protects release assets and the tag; acquisition must pin the GitHub API version and fail closed on metadata drift. Next state is the separate acquisition-only owner gate; live execution remains separately unauthorized.

Owner decision on 2026-08-13: backward compatibility is not required; revise production compatibility and TASK-94.3.2 to exact OpenCode 1.18.18, the latest release at the frozen cutoff. The prior 14-release acquisition proposal was not approved, and no archives were downloaded or binaries executed. Completed TASK-88.12.5 remains historical evidence; current policy, source/generated guidance, public README, current durable docs, and managed AGENTS guidance must become exact-version-only.

Pre-acquisition Oracle review blocked the approval request. Must-fix findings: retention currently executes version/server/session work before durable reservation; evaluator can retain with unresolved normal completions; verified inventory does not yet prove metadata bytes or extracted binary provenance and lacks complete cross-record linkage; active durable guidance and explicit old-range rejection evidence are stale/incomplete. No acquisition or live execution occurred.

Exact-1.18.18 hardening slice completed. The retention manifest now refuses any release set other than exactly 1.18.18 and schedules 250 fixed-quota coordinates. Retention reservation occurs after non-executing path/digest/authorization checks but before --version, server, or session I/O, so every binary execution is preceded by a durable attempt identity and subsequent failure retires rather than retries. The evaluator now retires any normal trial lacking autonomous definitive-terminal evidence. Inventory verification now hashes retained GitHub metadata, matches its exact immutable release/asset fields, rejects duplicate coordinates, verifies archive SHA-256, safely extracts only one regular top-level opencode entry, hashes that extracted binary, and requires exact plan-inventory-manifest linkage. Added explicit superseded bounded-policy digest rejection coverage. Focused compatibility/host/controller/init/campaign suites, typecheck, and check pass; one-release synthetic scale qualification passed at 250 trials, 501 event files, 2,634,644 bytes, append 105 ms, replay 81 ms. Full suite remains affected only by the two pre-existing Node DEP0190 agent-browser stderr failures after the compatibility assertion was corrected.

Required independent review result: changes-requested. Four acquisition-blocking gaps remain: append-only campaign evidence does not yet bind exact acquisition plan, verified inventory, and live authorization; official provenance currently accepts arbitrary HTTPS origins and lacks a pinned GitHub API-version contract; path-based archive hash/list/extraction is raceable and extraction containment is insufficient against symlinked parents; retention launcher tests do not prove durable reservation precedes version/server/session I/O or that post-reservation failures remain unrepeatable and retire. No acquisition, manifest initialization, binary execution, server start, or live trial is authorized or performed.

Review-remediation implementation slice completed locally. Retention manifest/store evidence now durably binds the sealed acquisition plan, verified inventory, exact live authorization, evidence root, manifest, release archive digest, and binary digest; retention initialization refuses a missing or mismatched chain. Provenance validation now requires exact anomalyco/opencode GitHub API/release/download URLs and the pinned GitHub API version 2022-11-28. Archive verification reads and hashes one byte snapshot, extracts only that snapshot into a normalized private real parent/new root, rejects links/special or multi-entry archives, and remains stable if the original archive path changes afterward. Instrumented runner tests prove reservation is durable before version, server, and session stages; version/start failures leave one non-repeatable reservation that evaluates retire. Focused campaign/retention/runner tests pass 32 with one scale-only skip; check and typecheck are being rerun before fresh review.

Fresh required review passed after remediation. Complete acquisition-plan and verified-inventory validators now gate durable retention initialization; abbreviated or non-official provenance cannot produce a retain campaign. Executable identity now uses a private exclusive snapshot of the already verified bytes after durable reservation, opened O_RDONLY|O_NOFOLLOW and inherited as fd 3 for both --version and serve; source replacement or in-place mutation cannot alter executed bytes. Regression mutates the source at server-start, reaches session-create through the snapshot, and proves replacement bytes never execute. Final focused verification passed 318 with one scale-only skip; pnpm check, pnpm typecheck, pnpm build, and git diff --check pass. Reviewer verdict: pass; acquisition-only owner approval may now be requested. This does not authorize download, extraction, binary execution, manifest initialization, server/session I/O, or live trials.

Owner authorized the exact acquisition-only proposal in the current conversation. Using GitHub API version 2022-11-28, acquired immutable OpenCode v1.18.18 release metadata and only asset ID 512198862, opencode-linux-x64.tar.gz. Retained metadata SHA-256 faebc36f4623d1ecd9dff756eacf924b2e1e1489bbb59dd930b287c8c02ca4b3; release ID 369579453; target commit 14b37df39168eaf6a6faf862ec4a7bbe9c825bbd; published 2026-08-13T01:15:04Z; immutable true; draft/prerelease false. Archive size 60,386,126 and local SHA-256 0cddc222418b8553669905a8980c0cda7088f00da24d83d6ac76b01c9fdb2aaf exactly match upstream. Safe inspection proved one regular top-level opencode entry; extraction produced a private regular 183,756,928-byte binary with SHA-256 bb71f45b564f9234a97f54d6252a4a41d2f4388ae4b078918f691824cc3b3e54. Canonical metadata uses numeric release URL, so verifier was corrected to bind release ID 369579453 and exact numeric API URL rather than the tag lookup endpoint; focused tests/check/typecheck passed before accepting inventory. Sealed acquisition plan digest 06834a96f59fd777e7aacc9058aa97d6dab27c68e0810fcd9eec350f205c4b0e and verified inventory digest 99c5ce314d8e357fe82e7ce39c6d52f85f73aa991ca4d61bbd8bb8bf0b6a4579 are retained under private /tmp/opencode/ghostbox-task-94.3.2-v1.18.18. No acquired binary execution, --version, health request, manifest initialization, server/session startup, or live trial occurred. A separate explicit owner approval remains required for execution and the 250-trial campaign.

Owner authorized the exact digest-bound live proposal with current instruction Yes at 2026-08-13T15:09:56Z. Persisted live authorization binds plan 06834a96f59fd777e7aacc9058aa97d6dab27c68e0810fcd9eec350f205c4b0e, inventory 99c5ce314d8e357fe82e7ce39c6d52f85f73aa991ca4d61bbd8bb8bf0b6a4579, manifest aa636bb3cd4e0bcef7c8aeb74a3a739d1745d1a40d06366239991204251c3699, Ghostbox entry 9cd26352cf9d7346abc34fe38de26ae24d5678e26da1e266376074970f4a05f6, and the exact private evidence root. The serial live campaign completed all 250 trials: normal 100; each of five fault scenarios 30. Independent append-only replay is valid complete and recommends retain for exact 1.18.18 only, evaluation digest 7ab5e1cbd4d04946a882c85cdada3e2e544db0ebaab12bbaee8ccb34d47ed6f6. Totals: 250 scheduled/reserved/completed, 150 eligible injected faults, 150 definitive, zero unresolved, definitive rate 1.0, zero duplicates, zero infrastructure-invalid trials, no issues. Deterministic evidence-tree archive digest is 6108c29afc3ef984c3b4a1d631d9752903e78feac0f51055b0c308ad36442bc4 across 27,394,191 bytes. No owned runtime or pinned snapshot directories remain. Publication and broader compatibility remain unauthorized.
<!-- SECTION:NOTES:END -->
