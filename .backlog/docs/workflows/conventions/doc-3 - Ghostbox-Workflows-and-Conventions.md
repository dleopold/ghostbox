---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-08-16 16:30'
tags:
  - ghostbox
  - workflows
  - conventions
  - verification
  - safety
  - generated-files
  - forbin
  - icculus
  - delegation
  - shared-worktree
---
## Development Commands

Use pnpm 9.15.9 and Node >=20. Normal verification is `pnpm check`, `pnpm typecheck`, and `pnpm test`. Run `pnpm build` for CLI, build, emitted-package, or default-init changes. Biome owns lint and formatting with tab indentation.

The operational `gb` executable is a promoted stable snapshot paired with the installed global profile. Source work uses `pnpm dev`; builds and the post-commit hook update only mutable `dist/` output. `pnpm local:install` stages one built snapshot, installs its exact profile, and then promotes the snapshot, so in-progress Ghostbox changes do not stale normal project sessions. A safe paired promotion may forward explicit cutover acknowledgement with `GHOSTBOX_RETIRE_LOOP_STATE=abandon pnpm local:install` or `GHOSTBOX_RETIRE_LOOP_STATE=reconstruct pnpm local:install`. Restart OpenCode after promotion. Do not install an in-progress source profile separately while other projects rely on the stable pair.

## Repository Enrollment

After the reusable global profile is installed, `gb init` performs conservative repository enrollment and migration. Defaults remain `codegraph`, `backlog`, `tools`, `frontend`, `icculus`, `forbin`, and `scribe`. CodeGraph is optional; Backlog is the only selected feature with external-command preflight.

Normal migration retires current managed workflow artifacts only when byte-identical to current templates. `--force` may retire matching Ghostbox-managed artifacts despite content drift, but never unmanaged or foreign-managed files. Structured `.opencode/opencode.json` updates preserve unrelated configuration and fail closed on conflicting Ghostbox entries or incomplete recognizable policies. The tools and Forbin targets safely retire their obsolete managed runtime, model-router, worker, skill, and `.gb/forbin/` ignore artifacts. Forbin migration does not add `.gb/loop/`; an existing loop ignore rule and state remain untouched.

## Global Profile And Models

`gb global-profile install`, `diagnose`, and `remove` manage reusable user-level OpenCode workflows. The managed profile ships primary Harpua and `/harpua` alongside its explicit model policy. `.ghostbox/global-profile.json` records exact artifact paths and hashes plus only configuration fields Ghostbox added. Install, upgrade, and removal refuse changed, missing, unmanaged, ambiguous, invalid-ownership, or symlink-traversing artifacts. Profile upgrades retire only unchanged manifest-recorded old plugin and skill artifacts; changed recorded artifacts fail closed with their path. Unrecorded, unmanaged, foreign, or non-empty retired loop residue remains preserved and is visibly reported by install. Unchanged retired model fields may also be removed. Restart OpenCode after every profile or persistent model change.

Supported global and project JSON/JSONC sources merge with later project sources winning. `gb model` writes visible repository overrides only to `.opencode/opencode.json` and refuses writes shadowed by later JSONC or same-name agent frontmatter. Listings report configured provenance, not proven runtime selection. Paired explicit `--server-url` and `--session` inputs add bounded credential-free read-only session evidence without ambient discovery, persistence, redirects, or an exact OpenCode-version dependency; malformed, unhealthy, unreachable, mismatched, or incomplete evidence remains unavailable.

## Readiness And Setup

Stable `gb start` is the operational strictly read-only probe. Ready requires Git-root execution, a compatible paired global profile, initialized Backlog, and the managed-equivalent Context7 entry. Source-level `pnpm dev start` may intentionally report the promoted profile stale while changes await promotion. CodeGraph remains optional unless an existing index creates an expectation. `/gb-setup` reads `gb start --json`, proposes exact init targets, requires current-user approval, and invokes `gb init` at most once. It never adds `--force` without explicit approval and may suggest but never invoke `/map-repo`.

Only complete primary Tela, icculus, Forbin, and Harpua templates automatically run one readiness probe. Scribe, workers, commands, and skills remain probe-free unless their explicit workflow requires fresh state.

## Forbin And Harpua

Forbin is the interactive executor for exactly one existing Backlog task per explicit request and for small direct non-task work. It may coordinate focused workers but does not autonomously orchestrate multiple tasks. It preserves unrelated worktree changes, never resets, stashes, cleans, reverts, or claims them, and stops for blocked, unsafe, ambiguous, or materially expanded scope.

Decision-3 makes Harpua the exclusive autonomous multi-task orchestrator. Its scope is only the exact ordered existing-task set explicitly named by the user or recorded in a lightweight durable workflow receipt; it never adds goals, creates tasks, silently reorders work, or infers missing scope. OpenCode's checklist is session-local working state, not durable authority and never a two-way synchronization peer for Backlog. Backlog owns task status, assignee, verified executable plan, bounded append-only checkpoints that preserve existing notes, review state, and final summary. Git owns branch, dirty paths, implementation state, verification-relevant diff, and commits, so Harpua reconciles checklist and Backlog claims against Git before mutation or finalization.

At task activation, Harpua verifies every existing plan against current code, replaces stale plans, and records `WORKFLOW POSITION` and a `RECEIPT TASK` reference before dispatch. It appends exactly one checkpoint after every meaningful verified worker, review, remediation, commit/finalization, or deliberate-stop boundary; checkpoints are not tool-call or intention logs. Before first multi-task dispatch, it appends one unchanged lightweight `WORKFLOW RECEIPT` to the first task's existing implementation notes. The receipt records exactly `ORDERED TASKS`, `BRANCH`, `PUSH` as forbidden, `REVIEW` as fresh gb-reviewer review required per task, and `COMMIT` as gb-committer routing per finalized task. A changed receipt order, branch, or policy needs explicit current-user approval.

A plain current-user `continue` in the same session reconciles the persisted checklist with the active Backlog task, latest checkpoint and receipt, then current Git branch, status, diff, and relevant commits before dispatch. A replacement session first uses the in-progress task's `RECEIPT TASK` reference to read the first-task receipt; if no task is In Progress at a verified inter-task boundary, it instead locates exactly one current-branch receipt whose ordered task statuses and commits prove work remains. It then reconstructs the exact receipt order against Backlog and Git with one remaining checklist item in progress. When that evidence makes divergence deterministic, Harpua corrects the checklist before dispatch; ambiguous active tasks, order, ownership, receipt data, dirty overlap, or unreconcilable Backlog and Git state stop before mutation for one owner question. Harpua continuation never reads or writes `.gb/loop` state.

Harpua assigns bounded substantive implementation or remediation slices to gb-builder or gb-tester, verifies actual diffs and named checks, requires independent gb-reviewer before every task finalization, and routes implementation commits through gb-committer without pushing. Backlog automatic commits from workflow writes remain distinct durable records, not implementation commits. The `gb loop` CLI, ledger source, continuation and compaction plugin, loop skill, loop-specific permissions and budgets, park/resume protocol, resume command, hidden resumer, parser, state machine, and generated guidance are retired from supported behavior. Only a schema-valid completed v1 legacy ledger bypasses the profile cutover gate; malformed JSON and structurally or invariant-invalid all-done-looking `.gb/loop/state.json` remain blocked. Otherwise, a current-repository non-complete or unreadable state blocks profile retirement: the owner must finish under the old promoted runtime or explicitly acknowledge abandonment or Harpua reconstruction. That acknowledgement preserves the state; existing state, unmanaged or changed artifacts, repository overrides, and existing ignore rules are neither deleted nor migrated. The old deterministic ledger, budgets, park/resume state machine, driver binding, idle injection, generated continuation, and compaction plugin remain historical rationale rather than current requirements; the deliberate tradeoff is weaker repository-level transition enforcement and exact recovery for simpler user-resumable workflow.

Direct UI checks remain opt-in through `gb-ui-check`; visible frontend relevance and stored configuration never imply authorization. `/curate-tests` remains the explicit user-visible whole-suite curation mode. Commit and push operations remain explicit and delegated through `/commit` and `/commit-push`.

## Documentation

Scribe curates compact non-derivable durable context. Source templates, generated artifacts, README, and tests remain implementation-owned. During task execution, Forbin and Harpua may invoke Scribe at most once per task and only in the task-completion phase, after implementation, verification, and any review or remediation are complete. They never invoke Scribe during task activation, planning, implementation slices, checkpoints, remediation, or review; direct non-task work and tasks without exact verified durable documentation or decision drift skip Scribe. `/map-repo` is explicit-request-only.

## Evidence And History

Decision-3 is the active workflow authority; decision-2 is superseded historical rationale for the charter-loop runtime. TASK-108 accepts the durable contract, TASK-109 implements the completed profile/runtime cutover, TASK-112 owns checkpoint and continue behavior, and TASK-110 owns end-to-end proof. Current behavior is derivable from `src/features/forbin.ts`, `src/commands/global-profile.ts`, profile and model-policy sources, generated guidance, and focused tests. Completed TASK-88, TASK-90, TASK-91, and TASK-94 records remain historical evidence for the retired controller experiment, not active workflow authority.
