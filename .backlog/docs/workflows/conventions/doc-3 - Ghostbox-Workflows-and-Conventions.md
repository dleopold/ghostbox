---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-08-16 04:07'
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

Use pnpm 9.15.9 and Node >=20. Normal verification is [0m`pnpm check`, [0m`pnpm typecheck`, and [0m`pnpm test`. Run [0m`pnpm build` for CLI, build, emitted-package, or default-init changes. Biome owns lint and formatting with tab indentation.

The operational [0m`gb` executable is a promoted stable snapshot paired with the installed global profile. Source work uses [0m`pnpm dev`; builds and the post-commit hook update only mutable [0m`dist/` output. [0m`pnpm local:install` stages one built snapshot, installs its exact profile, and then promotes the snapshot, so in-progress Ghostbox changes do not stale normal project sessions. Restart OpenCode after promotion. Do not install an in-progress source profile separately while other projects rely on the stable pair.

## Repository Enrollment

After the reusable global profile is installed, [0m`gb init` performs conservative repository enrollment and migration. Defaults remain [0m`codegraph`, [0m`backlog`, [0m`tools`, [0m`frontend`, [0m`icculus`, [0m`forbin`, and [0m`scribe`. CodeGraph is optional; Backlog is the only selected feature with external-command preflight.

Normal migration retires current managed workflow artifacts only when byte-identical to current templates. [0m`--force` may retire matching Ghostbox-managed artifacts despite content drift, but never unmanaged or foreign-managed files. Structured [0m`.opencode/opencode.json` updates preserve unrelated configuration and fail closed on conflicting Ghostbox entries or incomplete recognizable policies. The tools and Forbin targets safely retire their obsolete managed runtime, model-router, loop, worker, skill, and [0m`.gb/forbin/` ignore artifacts.

## Global Profile And Models

[0m`gb global-profile install`, [0m`diagnose`, and [0m`remove` manage reusable user-level OpenCode workflows. [0m`.ghostbox/global-profile.json` records exact artifact paths and hashes plus only configuration fields Ghostbox added. Install, upgrade, and removal refuse changed, missing, unmanaged, ambiguous, invalid-ownership, or symlink-traversing artifacts. Upgrades may remove unchanged manifest-owned retired artifacts and unchanged retired model fields. Restart OpenCode after every profile or persistent model change.

Supported global and project JSON/JSONC sources merge with later project sources winning. [0m`gb model` writes visible repository overrides only to [0m`.opencode/opencode.json` and refuses writes shadowed by later JSONC or same-name agent frontmatter. Listings report configured provenance, not proven runtime selection. Paired explicit [0m`--server-url` and [0m`--session` inputs add bounded credential-free read-only session evidence without ambient discovery, persistence, redirects, or an exact OpenCode-version dependency; malformed, unhealthy, unreachable, mismatched, or incomplete evidence remains unavailable.

## Readiness And Setup

Stable [0m`gb start` is the operational strictly read-only probe. Ready requires Git-root execution, a compatible paired global profile, initialized Backlog, and the managed-equivalent Context7 entry. Source-level [0m`pnpm dev -- start` may intentionally report the promoted profile stale while changes await promotion. CodeGraph remains optional unless an existing index creates an expectation. [0m`/gb-setup` reads [0m`gb start --json`, proposes exact init targets, requires current-user approval, and invokes [0m`gb init` at most once. It never adds [0m`--force` without explicit approval and may suggest but never invoke [0m`/map-repo`.

Only complete primary Tela, icculus, and Forbin templates automatically run one readiness probe. Scribe, workers, commands, and skills remain probe-free unless their explicit workflow requires fresh state.

## Forbin And Harpua

Forbin is the interactive executor for exactly one existing Backlog task per explicit request and for small direct non-task work. It may coordinate focused workers but does not autonomously orchestrate multiple tasks. It preserves unrelated worktree changes, never resets, stashes, cleans, reverts, or claims them, and stops for blocked, unsafe, ambiguous, or materially expanded scope.

Decision-3 makes Harpua the exclusive autonomous multi-task orchestrator. Its scope is only the exact ordered existing-task set explicitly named by the user or recorded in a lightweight durable workflow receipt; it never adds goals, creates tasks, silently reorders work, or infers missing scope. OpenCode's checklist is session-local working state, not durable authority and never a two-way synchronization peer for Backlog. Backlog owns task status, assignee, verified executable plan, latest meaningful checkpoint, review state, and final summary. Git owns branch, dirty paths, implementation state, verification-relevant diff, and commits, so Harpua reconciles checklist and Backlog claims against Git before mutation or finalization.

Harpua records checkpoints only at verified worker, review, remediation, commit/finalization, or deliberate-stop boundaries, with STATE, EVIDENCE, SURPRISES OR DEAD ENDS, REVIEW, and NEXT headings. A current-user continue uses an existing checklist when available; otherwise Harpua reconstructs from Backlog, Git, and a lightweight receipt when needed. Ambiguous active tasks, order, ownership, receipt data, or dirty overlap stop before mutation for one owner decision.

Harpua assigns bounded substantive implementation or remediation slices to gb-builder or gb-tester, verifies actual diffs and named checks, requires independent gb-reviewer before every task finalization, and routes implementation commits through gb-committer without pushing. Backlog automatic commits remain distinct durable workflow records. No active charter converts implicitly: it must finish under the old promoted runtime, be explicitly abandoned, or be reconstructed under Harpua with owner approval. Existing [0m`.gb/loop` state and unmanaged or changed artifacts are preserved. The old deterministic ledger, budgets, park/resume state machine, driver binding, idle injection, generated continuation, and compaction plugin are no longer requirements; the deliberate tradeoff is weaker repository-level transition enforcement and exact recovery for simpler user-resumable workflow.

Direct UI checks remain opt-in through [0m`gb-ui-check`; visible frontend relevance and stored configuration never imply authorization. [0m`/curate-tests` remains the explicit user-visible whole-suite curation mode. Commit and push operations remain explicit and delegated through [0m`/commit` and [0m`/commit-push`.

## Documentation

Scribe curates compact non-derivable durable context. Source templates, generated artifacts, README, and tests remain implementation-owned. A bounded Scribe handoff is appropriate only when verified implementation establishes exact durable documentation or decision drift. [0m`/map-repo` is explicit-request-only.

## Evidence And History

Decision-3 is the active workflow authority; decision-2 is superseded historical rationale for the charter-loop runtime. TASK-108 accepts the durable contract, TASK-109 owns profile/runtime cutover, TASK-112 owns checkpoint and continue behavior, and TASK-110 owns end-to-end proof. Current sources, including [0m`src/features/forbin.ts` and [0m`src/commands/loop.ts`, remain implementation history until that cutover. Completed TASK-88, TASK-90, TASK-91, and TASK-94 records remain historical evidence for the retired controller experiment, not active workflow authority.
