---
id: doc-1
title: Ghostbox Core Goal
type: readme
created_date: '2026-07-01 04:18'
updated_date: '2026-08-11 20:59'
tags:
  - ghostbox
  - core-goal
  - cli
  - bootstrap
  - agents
  - global-profile
---
## Purpose

Ghostbox is a personal TypeScript ESM CLI for bootstrapping a standard agent-assisted coding workflow into repositories. The shipped binary is gb. gb global-profile manages reusable user-level OpenCode workflow artifacts; after that profile exists, gb init enrolls repository-specific state and conservatively migrates obsolete project-local managed copies. gb start is the read-only readiness probe for that workflow; the approval-gated /gb-setup command turns its result into one proposed gb init action without becoming another mutator. gb model manages explicit repository-local model choices and can separately report read-only evidence for an explicitly identified native OpenCode session.

## Audience

- Primary: the repo owner and agents working in repositories that should use the Ghostbox workflow.
- Secondary: future maintainers updating global-profile ownership, repository enrollment, optional CodeGraph indexing, Backlog integration, readiness/setup, model management, and migration safety.

## Success Criteria

- gb init applies only selected repository-specific state and remains idempotent. Normal migration retires a current-path local workflow artifact only when its managed content is byte-identical to the current template; a changed matching managed artifact fails before retirement and remains intact. --force explicitly authorizes selected targets to retire matching Ghostbox-managed local artifacts despite content drift while preserving unmanaged and foreign-managed files.
- gb global-profile installs, diagnoses, and removes complete reusable workflow artifacts without selecting a Ghostbox default agent, while preserving repository-specific state and user-owned global configuration.
- gb start remains strictly read-only. Ready requires a Git root, a compatible managed global profile, initialized and available Backlog, and the managed-equivalent repository Context7 entry; CodeGraph is optional unless an existing index establishes an expectation. Its v1 default result is one ready line or at most three actionable lines; --json is the stable automation surface, --verbose remains bounded, and actionable states exit 1.
- /gb-setup reads gb start --json, proposes exact init targets, requires current-user approval, and invokes gb init at most once. It never adds --force without explicit current-user authorization of both the Git-root bypass and changed managed-artifact retirement. It may suggest /map-repo after success but never invokes it; it remains separate from OpenCode /init, retired /init-gb or gb-init artifacts, and documentation mapping.
- The default target order is codegraph, backlog, tools, frontend, icculus, forbin, scribe.
- CodeGraph is optional: when available, the codegraph target initializes or syncs the repository index; when unavailable, Ghostbox reports how to install it separately and continues without CodeGraph guidance.
- Target repositories receive Backlog state, the repository Context7 MCP entry, and optional CodeGraph state. The global profile supplies reusable agents, commands, skills, permissions, model/variant defaults for complete managed agents, and the runtime tool; selected migration targets only retire matching current managed local copies.
- Direct checks run only when the current user request or assigned Backlog task explicitly requires browser/UI validation. Only then do they discover stable approved lifecycle defaults lazily from one exact-title Direct UI Check Configuration Backlog document. Normal Forbin owns any visible setup interview; the loop keeps that interview in its visible controller and resumes with a fresh worker.
- gb model changes only explicit persistent repository choices in .opencode/opencode.json. Supported configuration sources determine configured provenance; paired explicit --server-url and --session inputs can report separate read-only native-session evidence without ambient discovery, persistence, or a Ghostbox session override.
- Globally managed workflow files carry Ghostbox ownership metadata. Normal current-path retirement requires byte-identical managed content; forced retirement still requires matching Ghostbox ownership metadata and never authorizes removal of unmanaged or foreign-managed files.

## Constraints And Non-Goals

- gb init must run from the Git repository root unless --force is passed. Force also authorizes selected targets to retire matching Ghostbox-managed local artifacts regardless of content.
- gb start never changes files, configuration, indexes, or Backlog state. Automatic readiness probing occurs once only for the primary Tela, icculus, and Forbin workflows; Scribe, workers, commands, and skills do not probe unless their explicit workflow requires fresh state.
- /gb-setup owns interaction, not state detection or mutation: gb init remains the sole setup mutator, and /gb-setup never retries setup or runs /map-repo.
- Global profile ownership is manifest- and hash-bound. It is conservative on unmanaged or changed artifacts, aliases, symlinks, invalid ownership, unsafe policy removal, and configuration uncertainty; users resolve reported conflicts rather than bypassing the manifest.
- Global configuration deep-merges before project configuration, with later project sources winning. Same-name unmanaged project artifacts remain intentional overrides, but artifact-directory loading is diagnostic-only source evidence, not an upstream compatibility promise.
- Only selected features whose InitFeature.command is non-null are required-command preflighted; currently the required external command is backlog. CodeGraph is checked at feature runtime.
- Do not overwrite unmanaged user files. Globally managed Markdown agent, command, and skill files carry ghostbox.managed ownership. Normal current-path repository migration removes only byte-identical managed local copies and leaves changed matching copies intact after failure; --force may remove changed copies only when matching Ghostbox ownership remains recognizable. Unmanaged and foreign-managed files remain intact, and legacy HTML markers remain accepted for migration.
- AGENTS.md remains compact operational guidance. Durable non-derivable knowledge belongs in Backlog docs and decisions; repo maps and architecture docs are produced only on explicit request.
- Browser/UI checks are always explicit opt-in through gb-ui-check: run them only when the current user request or assigned Backlog task explicitly requires browser/UI validation. Direct UI Check Configuration supplies lifecycle defaults only and never authorizes a check. Configuration discovery performs no browser, app, package, or agent-browser setup, and persisted defaults never authorize production, credentials, real accounts, destructive effects, payments, external messages, or shared data.
- /curate-tests changes only approved tests and directly necessary fixtures by default. It does not silently change production code, dependencies, frameworks, CI, coverage configuration, snapshots, Backlog tasks, or git state.
- Persistent repository model choices and global-profile configuration changes require an OpenCode restart before they affect running sessions. Explicit session observation is read-only evidence; it does not prove general runtime state or change the native choice.

## Suggested Search Terms

core goal, repository enrollment, gb start, readiness result, gb-setup, approval-gated setup, primary-only probe, byte-identical migration, current-path managed artifact, global profile, managed-local migration, global-profile manifest, global/project precedence, explicit session observation, optional CodeGraph, Context7, project model choices, managed templates.

## Open Questions And Freshness Notes

- /map-repo superseded the former /init-gb split in TASK-50 and, when verified evidence warrants it, may reconcile durable docs and the complete portable AGENTS.md.
- TASK-49 added interview-backed direct-check defaults; TASK-51 added explicit whole-suite curation through the existing gb-tester.
- No durable architecture decision is required for the workflow contracts above; their source of truth is generated template code and completed task acceptance evidence.

## Evidence

- Readiness and approval-gated setup: TASK-81; src/commands/start.ts, src/commands/global-profile.ts, src/program.ts, src/features/setup.ts, primary workflow templates, test/start.test.ts, and test/global-profile.test.ts. Focused suites passed 243/243; pnpm check, pnpm typecheck, pnpm build, and git diff --check passed; full pnpm test passed 821/821 with NODE_OPTIONS=--no-deprecation.
- Repository enrollment and model-policy migration: TASK-80, TASK-80.1, TASK-80.2, and TASK-80.3; src/lib/managed-template.ts, src/commands/init.ts, src/commands/global-profile.ts, src/commands/model.ts, src/commands/model-session-evidence.ts, src/features/tools.ts, src/features/frontend.ts, src/features/icculus.ts, src/features/forbin.ts, src/features/scribe.ts, README.md, test/init.test.ts, test/global-profile.test.ts, and test/model-session-evidence.test.ts. Current-path managed artifacts retire only when byte-identical to current templates; global model ownership preserves unmanaged values; explicit session evidence is read-only and separate from configured policy. Parent verification passed pnpm check, pnpm typecheck, pnpm test 814/814 with NODE_OPTIONS=--no-deprecation, pnpm build, and git diff --check.
- Global-profile lifecycle: TASK-79; src/commands/global-profile.ts, src/program.ts, README.md, and test/global-profile.test.ts.
- Regression coverage: test/init.test.ts, test/tools-runtime-context.test.ts, test/global-profile.test.ts, and test/model-session-evidence.test.ts.
