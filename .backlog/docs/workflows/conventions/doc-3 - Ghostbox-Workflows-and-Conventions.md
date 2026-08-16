---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-08-16 00:03'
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

The operational `gb` executable is a promoted stable snapshot paired with the installed global profile. Source work uses `pnpm dev`; builds and the post-commit hook update only mutable `dist/` output. `pnpm local:install` stages one built snapshot, installs its exact profile, and then promotes the snapshot, so in-progress Ghostbox changes do not stale normal project sessions. Restart OpenCode after promotion. Do not install an in-progress source profile separately while other projects rely on the stable pair.

## Repository Enrollment

After the reusable global profile is installed, `gb init` performs conservative repository enrollment and migration. Defaults remain `codegraph`, `backlog`, `tools`, `frontend`, `icculus`, `forbin`, and `scribe`. CodeGraph is optional; Backlog is the only selected feature with external-command preflight.

Normal migration retires current managed workflow artifacts only when byte-identical to current templates. `--force` may retire matching Ghostbox-managed artifacts despite content drift, but never unmanaged or foreign-managed files. Structured `.opencode/opencode.json` updates preserve unrelated configuration and fail closed on conflicting Ghostbox entries or incomplete recognizable policies. The tools and Forbin targets safely retire their obsolete managed runtime, model-router, loop, worker, skill, and `.gb/forbin/` ignore artifacts.

## Global Profile And Models

`gb global-profile install`, `diagnose`, and `remove` manage reusable user-level OpenCode workflows. `.ghostbox/global-profile.json` records exact artifact paths and hashes plus only configuration fields Ghostbox added. Install, upgrade, and removal refuse changed, missing, unmanaged, ambiguous, invalid-ownership, or symlink-traversing artifacts. Upgrades may remove unchanged manifest-owned retired artifacts and unchanged retired model fields. Restart OpenCode after every profile or persistent model change.

Supported global and project JSON/JSONC sources merge with later project sources winning. `gb model` writes visible repository overrides only to `.opencode/opencode.json` and refuses writes shadowed by later JSONC or same-name agent frontmatter. Listings report configured provenance, not proven runtime selection. Paired explicit `--server-url` and `--session` inputs add bounded credential-free read-only session evidence without ambient discovery, persistence, redirects, or an exact OpenCode-version dependency; malformed, unhealthy, unreachable, mismatched, or incomplete evidence remains unavailable.

## Readiness And Setup

Stable `gb start` is the operational strictly read-only probe. Ready requires Git-root execution, a compatible paired global profile, initialized Backlog, and the managed-equivalent Context7 entry. Source-level `pnpm dev -- start` may intentionally report the promoted profile stale while changes await promotion. CodeGraph remains optional unless an existing index creates an expectation. `/gb-setup` reads `gb start --json`, proposes exact init targets, requires current-user approval, and invokes `gb init` at most once. It never adds `--force` without explicit approval and may suggest but never invoke `/map-repo`.

Only complete primary Tela, icculus, and Forbin templates automatically run one readiness probe. Scribe, workers, commands, and skills remain probe-free unless their explicit workflow requires fresh state.

## Forbin

Outside a charter, Forbin executes exactly one existing Backlog task per explicit request. If multiple tasks are requested, it asks the user to choose one.

Charter-loop execution uses a closed set of existing tasks, a deterministic ledger, mandatory review, reconciliation before advancing, per-finalized-task commits on a `workflow/*` branch, no pushes, and one batched Scribe invocation at loop end. A Standard Charter is the fixed one-task profile: an explicit current-user message with loop intent and exactly one named existing task ID is invocation-as-approval. It contains only that task, uses 10 implementation iterations and 3 review cycles, creates `workflow/<lowercase-task-id>`, allows one post-finalization commit, never pushes, and never auto-adds dependencies. `loop <TASK-ID>` selects normal once/always/reject permission prompts. `loop auto <TASK-ID>` explicitly enables charter-scoped auto approval for ask-gated operations in the bound root driver and child-session tree. Pre-resolved explicit denies remain enforced, and unrelated sessions stay outside the auto-approval scope. Bare, inferred, or missing-ID, multi-task, customized budget/Git/branch, dependency-expanding, reordered, or otherwise customized permission requests require a proposed Customized Charter and separate explicit approval.

Forbin executes directly by default and may delegate focused exploration, documentation research, architecture advice, review, implementation, or test work. Workers receive bounded prompts and cannot spawn tasks. Forbin preserves unrelated worktree changes, never resets, stashes, cleans, reverts, or claims them, and stops for blocked, unsafe, ambiguous, or materially expanded scope. It updates task status and evidence through the Backlog CLI and finalizes only after acceptance and verification are established.

Direct UI checks remain opt-in through `gb-ui-check`; visible frontend relevance and stored configuration never imply authorization. `/curate-tests` remains the explicit user-visible whole-suite curation mode. Commit and push operations remain explicit and delegated through `/commit` and `/commit-push`.

## Documentation

Scribe curates compact non-derivable durable context. Source templates, generated artifacts, README, and tests remain implementation-owned. A bounded Scribe handoff is appropriate only when verified implementation establishes exact durable documentation or decision drift. `/map-repo` is explicit-request-only.

## Evidence And History

Current contracts are implemented in `src/features/forbin.ts`, `src/features/tools.ts`, `src/commands/global-profile.ts`, `src/commands/model-session-evidence.ts`, `src/program.ts`, and their focused tests. Completed TASK-88, TASK-90, TASK-91, and TASK-94 records remain historical evidence for the retired controller experiment, not active workflow guidance or runtime authority. Decision-1 is superseded by the retirement of that architecture.
