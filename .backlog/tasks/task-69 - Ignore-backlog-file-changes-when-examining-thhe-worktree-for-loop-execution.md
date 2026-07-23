---
id: TASK-69
title: >-
  Deterministically preserve unrelated worktree changes during Forbin loop
  execution
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-22 23:58'
updated_date: '2026-07-23 17:06'
labels:
  - forbin
  - loop
  - workflow
  - safety
dependencies: []
references:
  - src/commands/forbin-worktree.ts
  - src/program.ts
  - src/features/permissions.ts
  - src/features/forbin.ts
  - test/forbin-worktree.test.ts
  - test/init.test.ts
  - README.md
  - AGENTS.md
priority: high
type: bug
ordinal: 78000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Replace agent-interpreted clean-worktree checks with a deterministic read-only worktree policy command. The loop should preserve exact pre-existing and concurrent unrelated changes without claiming them as task-owned, keep Backlog metadata semantically audited, and fail closed on overlap, unstable evidence, unsupported Git state, or unowned execution-control changes. Keep the controller and worker prompts compact by moving Git collection, fingerprinting, provenance, and action selection into versioned TypeScript policy rather than adding a broad .gbignore or more manual Git instructions.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A single public gb loop evaluate-worktree command captures current repository state internally, accepts one versioned JSON policy envelope, emits exactly one stable versioned JSON result, performs no repository or state-file writes, and exits non-zero for malformed input or collection failure.
- [x] #2 The command uses read-only Git plumbing without a shell and creates a canonical bounded snapshot covering repository and worktree identity, Git object format, HEAD and symbolic ref state, in-progress operations, staged and unstaged entries, untracked paths, deletions, renames, modes, symlinks, conflicts, and submodule state, with content fingerprints and deterministic ordering.
- [x] #3 Stable non-conflicted changes present at invocation start may seed a preserved-external baseline rather than blocking or becoming task-owned. Preserved paths must remain byte and mode exact unless later classified through the policy, and overlap with task effects cannot be silently adopted.
- [x] #4 The versioned evaluator returns deterministic actions for exact acceptance, Backlog semantic reread, preservation of disjoint external drift, sensitive drift blocking, and worktree attribution review. It captures twice internally and fails closed on unstable snapshots, unsupported paths or file types, oversized tokens, malformed tokens, or repository identity mismatch.
- [x] #5 Backlog metadata remains a separate channel. Backlog-only worktree or admissible linear HEAD changes require semantic rereads of active queue tasks, dependency closure, parent and generated-child relationships, configuration, and approval-bound records before a candidate state token may be adopted.
- [x] #6 Task effects and preserved external effects carry distinct provenance. Declared task paths must match observed before and after fingerprints, cannot absorb preserved edits by path declaration alone, and any overlap, stale fingerprint, undeclared task effect, or unexplained delta enters worktree-attribution-review.
- [x] #7 Root .opencode paths and AGENTS.md are built-in execution-sensitive paths for post-start drift, prior task-owned paths become sensitive to later external changes, and request-specific sensitive paths may only add to built-ins. Stable sensitive changes already present in the invocation baseline may be preserved, while later unowned changes block or require a fresh invocation. Exact task-owned sensitive changes remain visible and retain required review behavior.
- [x] #8 Non-Backlog HEAD movement, branch switches, rewinds, divergence, merges, conflicts, dirty submodules, in-progress Git operations, cross-provenance renames, and mixed Backlog commits fail closed under existing attribution review or blocked semantics. The helper never authorizes commit, reset, stash, cleanup, history rewriting, or destructive repair.
- [x] #9 The helper is documented as deterministic state and policy classification, not proof of human or process causation, semantic task relevance, complete sensitive-path coverage, or race-free locking. No .gbignore or path-only unrelatedness claim is introduced.
- [x] #10 The Forbin controller and task-runner contracts invoke the helper, validate its single JSON result, obey its action, perform only required semantic rereads, and pass compact tokens and effect declarations. Manual Git comparison prose is removed rather than duplicated. Exact controller permission is added without allowing broad gb loop commands.
- [x] #11 Source templates, generated gb-forbin-loop and gb-task-runner artifacts, compact AGENTS guidance, README behavior, and focused tests stay synchronized. Tests cover canonical snapshots, dirty startup, preserved drift, task overlap, Backlog rereads and HEAD changes, sensitive paths, topology and operation failures, conflicts, submodules, races, token integrity and limits, path encoding, stable CLI output, permissions, and preservation of TASK-61 cumulative attribution. Focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 A blocker-focused final review confirms that the deterministic classifier does not overclaim attribution, weaken task scope or worktree safety, permit unowned control-plane drift, or grant commit and destructive-operation authority.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Preflight: ready — this remains one bounded task but is no longer a prompt-only change. It adds a deterministic read-only CLI support command, generated workflow integration, and permission changes. No implementation edits have begun. The exact machine-policy contract below requires current-user approval before implementation, and any material schema, action, provenance, or safety-boundary change requires renewed approval.

1. Add a dedicated TypeScript worktree-policy module and one public command, gb loop evaluate-worktree. Follow the existing validate-manifest pattern for versioned input and output, stable reason codes and exit behavior, pure evaluator tests, and Commander wiring. Keep snapshot collection internal so one command observes and evaluates current state without a caller-supplied current snapshot or separate snapshot-to-evaluation race.
2. Implement a read-only canonical Git collector using execFile or spawn argument arrays and no shell or new dependency. Use Git no-optional-locks porcelain v2 NUL-delimited status with all untracked files and no ignored submodules, plus read-only plumbing for repository identity, object format, refs, operation state, commit topology, index entries, and path changes. Hash worktree and untracked bytes, modes, and symlink targets with stat-before and stat-after stability checks. Reject conflicts, dirty submodules, unsupported path encoding or file types, and unstable double captures.
3. Define the v1 accepted-state token and evaluator. Bind a bounded self-contained canonical token to repository and worktree identity, HEAD and ref state, operation state, path fingerprints, and provenance classes task-owned and preserved-external. Validate token version, checksum, identity, path and effect counts, path lengths, and encoded size. Never persist token state or write under .git.
4. Encode action precedence in TypeScript rather than prompts. Return accept for an exact accepted state plus exact declared task effects, semantic-reread-required for Backlog metadata candidates, preserve-external-drift for stable disjoint nonsensitive changes, block-sensitive-drift for unowned execution-control or prior-task-owned changes, and worktree-attribution-review for overlap, declaration mismatch, unsupported topology, or uncertain evidence. Return candidate tokens separately and adopt them only after any required semantic reread and immediate re-evaluation.
5. Preserve broad dirty startup safely. On initialization, stable non-conflicted changes become preserved-external provenance, including already-present .opencode or AGENTS.md changes, without being attributed to a task. After startup, .opencode paths and root AGENTS.md are immutable built-in sensitive paths unless the active task reports exact task effects, and request-specific sensitive paths can only extend that set. A task cannot modify a preserved dirty path by declaration alone. Concurrent nonsensitive external drift is preserved, and when it occurs during active task execution the controller resumes that same task in a fresh worker so verification runs against the newly accepted state rather than terminating the queue.
6. Keep Backlog specialized. Backlog-only worktree drift and same-branch linear Backlog-only commit ranges produce semantic-reread-required, never automatic semantic acceptance. The controller re-reads watched task, dependency, parent-child, configuration, and approval state between stable evaluations. Mixed commits, non-Backlog HEAD movement, merges, rewinds, divergence, branch changes, conflicts, dirty submodules, and Git operation state fail closed.
7. Wire src/program.ts and exact FORBIN_LOOP_CONTROLLER_BASH_PERMISSIONS support for only gb loop evaluate-worktree. Update controller and task-runner templates to invoke the helper, require one parseable version 1 result, obey the action, and carry only compact accepted tokens plus declared effects. Remove contradictory blanket clean-start and manual diff-classification prose. Retain explicit commit-only, no-cleanup, semantic Backlog, dependency, verification, and review rules.
8. Synchronize generated Forbin agents, README, and compact AGENTS guidance. Keep detailed schemas and policy in TypeScript and focused tests, not standing agent context. Do not add .gbignore, a state file, a dependency, or a broad public worktree configuration surface in this task.
9. Add focused test/forbin-worktree.test.ts coverage for collector, token, evaluator, CLI, race, limits, paths, topology, provenance, sensitive paths, and no-write behavior. Update test/init.test.ts for exact permissions, compact helper invocation, generated synchronization, line budgets, and removal of contradictory instructions. Test disposition: add focused machine-policy tests and update template contract tests because deterministic behavior now lives in executable code.
10. Run focused worktree-policy and Forbin template tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check. Run the required blocker-focused review and remediate must-fix findings before finalization. Documentation drift: durable workflow and risk docs will need a later /map-repo refresh after the milestone.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Planning update 2026-07-23: the user explicitly approved broadening TASK-69 from Backlog-only tolerance to preserved unrelated worktree changes generally, and asked for deterministic enforcement rather than additional agent instructions. No implementation files have been edited. The revised helper contract still requires exact plan approval before implementation because it changes generated workflow safety and controller permissions.

Implementation approval 2026-07-23: after reviewing the exact deterministic machine-policy contract recorded in the task, the current user explicitly requested execution. This approves the v1 evaluate-worktree command, provenance and action model, preserved dirty startup, Backlog semantic rereads, built-in execution-sensitive path handling, compact prompt integration, and verification plan as written. Any material contract change still requires renewed approval.

Implemented the deterministic worktree policy core and CLI wiring. Added read-only Git porcelain v2 collection, bounded double capture, canonical changed-path fingerprints, self-contained accepted-state tokens, task-owned versus preserved-external provenance, Backlog metadata classification, built-in sensitive paths, linear Backlog-only HEAD checks, stable action and reason codes, and fail-closed handling for conflicts, operations, dirty submodules, unsupported paths, topology, token mismatch, and races. Added 21 focused tests covering clean and dirty startup, task and external effects, Backlog worktree and commit behavior, sensitive paths, prior task ownership, conflicts, submodules, cross-provenance rename, unstable capture, repository and token limits, staged and unstaged channels, symlink and path handling, CLI output, and no-write behavior. Verification passed: focused worktree tests 21 of 21, pnpm typecheck, and pnpm check. Test disposition: add focused executable policy tests because deterministic behavior now lives in TypeScript.

Integrated the executable policy into Forbin. Added exact controller permission for gb loop evaluate-worktree without allowing broad loop commands, replaced manual Git comparison prose in controller and worker templates with compact v1 invocation and action handling, regenerated managed gb-forbin-loop and gb-task-runner artifacts, updated README and both compact AGENTS guidance surfaces, and revised focused template assertions. Stable initial and external drift, Backlog semantic reread, fresh same-task resume, sensitive blocking, attribution review, and commit/destructive-operation restrictions are now synchronized. Verification passed: combined focused worktree and Forbin template suite 70 passed, pnpm check, pnpm typecheck, and git diff --check.

Required gb-reviewer returned changes-requested with five must-fix findings and one portability should-fix. Remediated all findings without changing the approved contract: v1 now rejects any metadata prefix other than exact .backlog, task-owned provenance survives a clean path state, both rename endpoints are explicit effects and retained provenance, detached HEAD movement fails closed, decoded tokens and policy arrays receive bounded deep canonical validation, and canonical ordering uses locale-independent UTF-8 byte comparison. Added regressions for custom metadata worktree and commit attempts, clean-state ownership retention, ordinary task rename plus later source recreation and destination edits, detached movement, branch switches, mixed commits, and recomputed-checksum malformed tokens. Regenerated managed agents. Focused policy/template verification now passes 77 tests, plus pnpm check, pnpm typecheck, and git diff --check.

Reviewer follow-up found two remaining bounded issues. Fixed preserved startup rename provenance by seeding, retaining, and validating both source and destination endpoints, so source recreation cannot be declared task-owned. Unified the 2000-path bound across status endpoints, input effects, decoded provenance, and encoding, with the encoder failing before it can emit an unconsumable token. Added regressions for preserved startup rename source absorption, cumulative clean task-owned provenance at the limit, and aggregate rename endpoint limits. Verification after the second remediation: focused policy/template suite 80 passed, full pnpm test 350 passed, pnpm check, pnpm typecheck, pnpm build, and git diff --check.

Final validation: focused deterministic worktree and Forbin template suite passed 80 tests, full pnpm test passed 350 of 350, pnpm check passed, pnpm typecheck passed, pnpm build passed, and git diff --check passed. Required gb-reviewer final follow-up verdict: pass with no must-fix, should-fix, or nit findings. Reviewer explicitly assessed acceptance criteria 1 through 11 and the Definition of Done as met after confirming rename endpoint provenance and encoder-decoder limit coherence.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented deterministic /forbin-loop worktree policy through the new read-only gb loop evaluate-worktree command. The versioned classifier double-captures and fingerprints Git state, preserves stable initial and unrelated drift without task ownership, tracks exact task and rename provenance, requires semantic rereads for canonical .backlog changes, protects control-plane and prior-task paths, and fails closed on overlap, malformed or oversized tokens, unstable state, conflicts, submodules, and unsupported topology without granting commit or cleanup authority. Replaced manual controller/worker Git reasoning with compact executable action handling, added exact permissions, regenerated managed agents, and synchronized README and AGENTS guidance. Verification passed: focused policy/template suite 80 tests, full suite 350 tests, pnpm check, pnpm typecheck, pnpm build, git diff --check, and required gb-reviewer final pass after all findings were remediated. Documentation drift: durable doc-3 and doc-4 still describe the retired clean-baseline protocol; run /map-repo after this milestone.
<!-- SECTION:FINAL_SUMMARY:END -->
