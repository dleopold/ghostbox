---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-23 13:56'
tags:
  - ghostbox
  - workflows
  - conventions
  - verification
  - safety
  - generated-files
  - forbin
  - loop
  - icculus
  - delegation
  - worktree-attribution
---
# Ghostbox Workflows and Conventions

## Development Commands

Use pnpm. The lockfile and package metadata declare pnpm@9.15.9 and Node >=20.

- Install: pnpm install.
- Run source CLI: pnpm dev -- init --help or pnpm dev -- init [targets...].
- Verify: pnpm check, pnpm typecheck, and pnpm test; run pnpm build for CLI entrypoint, build configuration, emitted package shape, or default init-surface changes.
- Focused init/template tests: pnpm vitest run test/init.test.ts -t forbin templates|scribe templates|initCommand.

Biome owns lint and format with tab indentation.

## Init Target Contract

When changing user-facing init behavior, update target types, registry, defaults, Commander help, source templates, regenerated .opencode artifacts, test/init.test.ts, README, durable docs, and compact managed AGENTS guidance when applicable. External command preflight applies only to selected features whose command is non-null; currently this is Backlog. CodeGraph remains optional.

Default target order: codegraph, backlog, tools, frontend, icculus, forbin, scribe.

- frontend: Tela plus gb-frontend-design; browser work remains explicit opt-in through gb-ui-check.
- icculus: planning-only workflow plus /interrogate.
- forbin: single-task execution, explicit /forbin-loop, tactical workers, /curate-tests, commit commands, and lazy UI-check/parallel-wave skills.
- scribe: durable Backlog documentation, the lazy Project UI Style Guide, and /map-repo as the single context refresh.

## Forbin Loop Worktree Attribution

/forbin-loop is serial and begins from one invocation worktree baseline. A clean baseline seeds its accepted cumulative state. An initially dirty worktree blocks before worker dispatch; do not clean, reset, stash, commit, or adopt changes.

After a controller audit, later workers may start dirty only when their exact start state matches accepted effects of earlier workers and Backlog operations. Each worker returns start/end HEAD and status, changed paths, direct/delegated/tool/Backlog effects, and an exact unexplained delta. An unmatched hunk, artifact, deletion, forbidden-scope change, or HEAD movement is required for worktree-attribution-review; a changed filename alone is not evidence. Backlog auto-commit is accepted only when it exactly matches the declared Backlog effect and never grants commit authority.

## Direct UI Check Contract

gb-ui-check is the canonical lazy, task-scoped agent-browser lifecycle. A direct check runs only when the current user request or assigned Backlog task explicitly requires browser or UI validation. /forbin-loop records requested, not-requested, or explicitly-skipped; visible web changes, stored configuration, and apparent verification value never imply opt-in. Non-executed decisions do not discover configuration, interview, launch an app or browser, or invent evidence.

Only after opt-in, discover one exact-title Direct UI Check Configuration Backlog document. The document supplies stable defaults and never authorizes a run. Missing, incomplete, multiple, unavailable, unsafe, stale, or ambiguous configuration blocks without a write or launch. Repository evidence only proposes values. Precedence is explicit current-user approval, task instructions, then approved repository defaults. Defaults and task text never approve production, real accounts, credentials, destructive effects, payments, external messages, or shared data.

### Compatibility and troubleshooting

Before application or browser lifecycle activity, run only non-mutating compatibility diagnostics: command -v agent-browser, agent-browser --version, and agent-browser --help. Supported agent-browser versions satisfy >=0.1.0 <1.0.0 and must expose --session, --namespace, snapshot, console, network, screenshot, trace, and close.

- Missing binary, unreadable version/help, unsupported version, or a missing capability is blocked; provide the diagnostic and user-facing installation guidance, but do not install, upgrade, run doctor, repair, or launch an app/browser.
- Foreign or unknown scoped sandbox state is safety-sensitive and remains untouched. Clean only stale state proved to belong to the exact diagnostic scope.
- A configured resource collision, unsafe scope root, unavailable isolated port, readiness timeout, or uncertain ownership does not justify retries against shared state. Capture bounded diagnostics, clean only owned resources, and preserve uncertainty as blocked, failed, or unsafe as applicable.

### Executable lifecycle and result

Before launch, record a task-scoped scenario: task and run IDs, approved target and paths, expected outcome, permitted interactions, stop boundary, and approval record. Derive and atomically reserve the run namespace, session, browser profile, app ownership marker, artifact directory, and test-data namespace from the task, canonical worktree, and run ID. Never accept mismatched caller-supplied identities, shared browser state, unconfigured ports, or a scope outside the approved root.

Run only the declared app command and readiness probe. A reused app is unowned and is never stopped. For an owned app, record its process group and clean only the exact matching marker or process group including descendants. Close only the scoped browser session and optional trace/HAR captures. Preserve evidence under the approved artifact root and verify every owned resource is released.

Emit and validate the v1 structured result envelope before reading its outcome. It binds identity, machine assertions, observations, browser/diagnostic/cleanup evidence, approvals, cleanup, and one outcome claim. Passed is finalizable only with outcome-linked evidence and verified cleanup. Partial, failed, blocked, unsafe, and application-safety-stop remain distinct non-done results; missing cleanup or materially uncertain evidence is failed. Screenshots corroborate an assertion or diagnostic but never prove an outcome alone.

## Test Suite Curation

/curate-tests is an explicit user-visible command targeting the existing gb-tester; ordinary Forbin delegation remains tactical and narrow. It records a trustworthy baseline, inventories distinct regression defenses, and requires approval of an exact bounded change batch before editing tests or directly necessary fixtures. Uncertain or destructive findings cannot ride on blanket approval.

## Repository Context Refresh

/map-repo is the single Scribe-owned context refresh. A normal run reconciles durable non-derivable Backlog docs and updates only the managed project block in AGENTS.md when verified evidence warrants a change. Preserve surrounding user content. Dry runs write nothing; repo maps and architecture docs remain explicit-request-only.

## Generated Workflow Source Of Truth

Source templates under src/features and regenerated .opencode artifacts change together. Generated Markdown uses writeManagedTemplate and ghostbox.managed frontmatter; Ghostbox refuses to overwrite unmanaged files. AGENTS.md uses managed blocks and preserves surrounding content. Durable docs record non-derivable goals, decisions, vocabulary, risks, invariants, and approved direction rather than default repo maps.

## Suggested Search Terms And Freshness

Search for Direct UI Check Configuration, configuration-required, requested, explicitly-skipped, agent-browser, outcome-linked evidence, worktree attribution, accepted cumulative state, worktree-attribution-review, curate-tests, and map-repo.

## Evidence

- TASK-65; src/features/forbin.ts, agent-browser lifecycle modules, README.md, AGENTS.md, and generated .opencode agents and skills.
- test/init.test.ts and test/agent-browser-workflow.test.ts for template and lifecycle regression evidence.
