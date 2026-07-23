---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-23 14:06'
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
## Development Commands

Use pnpm. The lockfile and package metadata declare pnpm@9.15.9 and Node >=20.

- Install: pnpm install.
- Run source CLI: pnpm dev -- init --help or pnpm dev -- init [targets...]; place options before variadic targets.
- Model UI and scripts: pnpm dev -- model, model list, set, unset, set-default, and set-small.
- Verify: pnpm check, pnpm typecheck, and pnpm test; run pnpm build for CLI entrypoint, build configuration, emitted package shape, or default init-surface changes.
- Focused init/template tests: pnpm vitest run test/init.test.ts -t "forbin templates|scribe templates|initCommand".

Biome owns lint and format with tab indentation.

## Init Target Contract

When changing user-facing init behavior, update target types/registry/defaults when applicable, Commander help, source templates, regenerated .opencode artifacts, test/init.test.ts, README, durable docs, and compact managed AGENTS.md guidance. External command preflight applies only to selected features whose command is non-null; currently this is Backlog. CodeGraph remains optional.

Default target order: codegraph, backlog, tools, frontend, icculus, forbin, scribe.

- frontend: Tela plus gb-frontend-design; browser work remains explicit opt-in through gb-ui-check.
- icculus: planning-only workflow plus /interrogate.
- forbin: single-task execution, explicit /forbin-loop, tactical workers, /curate-tests, commit commands, and lazy UI-check/parallel-wave skills.
- scribe: durable Backlog documentation, the lazy Project UI Style Guide, and /map-repo as the single context refresh. It does not install /init-gb.

## Forbin Loop Worktree Attribution

/forbin-loop is serial and begins from one invocation worktree baseline. A clean baseline seeds its accepted cumulative state. An initially dirty worktree blocks before worker dispatch: retain the baseline evidence, do not clean, reset, stash, commit, or adopt changes, and require the user to resolve it before a new invocation.

After a controller audit, later serial workers may start dirty only when their exact start state matches accepted effects of earlier workers and Backlog operations. With one active worker, task-relevant post-start changes are presumed to arise from that worker, its declared delegates, or tools it launched unless exact contrary evidence exists. A dirty filename or an overlapping file is not sufficient evidence.

Each worker returns a compact attribution envelope: start/end HEAD and status, changed paths, direct/delegated/tool/Backlog effects, and an exact unexplained delta when present. The controller compares repository evidence with the accepted state and envelope. An unmatched text hunk, artifact, deletion, forbidden-scope change, or HEAD movement is required for a provisional worktree-attribution-review; large diff dumps and scratch reasoning are not part of the handoff.

The read-only controller audits that provisional result before downstream skips. Unsupported claims accept the audited state and resume the same task in a fresh worker; supported claims become terminal blocked and retain normal dependency-skip semantics. Backlog auto-commit HEAD movement is acceptable only when it exactly matches declared Backlog effects. It grants no commit authority or implicit checkpoint; all other commit/push actions remain explicit /commit or /commit-push requests.

## Direct UI Check Configuration

gb-ui-check is the canonical lazy agent-browser lifecycle and safety contract. A direct check runs only when the current user request or assigned Backlog task explicitly requires browser/UI validation. Only after that explicit opt-in, search for the exact-title Direct UI Check Configuration Backlog document. This document supplies lifecycle defaults only and never authorizes a check. One complete approved exact match supplies stable repository defaults without adding always-on schema text. Multiple exact matches, unavailable Backlog, unsafe evidence, declined approval, or unresolved required values block setup without a write or launch.

The canonical record contains launch command, base URL, readiness probe and bound, reusable-app policy, environment allowlist, isolation inputs, owned cleanup and ownership scope, artifact root, default interaction boundary, default safety boundary, evidence references, confidence, and approval status. It excludes credentials, secrets, auth state, real-account data, task-specific paths/outcomes, and safety-sensitive action approvals.

When absent or incomplete, inspect only safe likely sources such as package scripts, README/AGENTS guidance, framework/test configuration, Compose files, health routes, and environment-example variable names. Evidence proposes values only. Ask unresolved or low-confidence owner decisions one at a time, then show the complete proposed record and exact CLI write for final explicit approval. Use direct Backlog CLI commands only; never edit Backlog Markdown.

Precedence is explicit current user approval, task instructions, then approved repository defaults. Lower-authority conflicts are shown as overridden; same-authority ambiguity blocks. Task text and persisted defaults never approve production, real accounts, credentials, destructive effects, payments, external messages, or shared data. Configuration discovery performs no browser/app launch, agent-browser preflight/install/upgrade/doctor, package installation, cleanup, or stateful interaction.

Normal Forbin owns the visible interview and can persist the approved record. In /forbin-loop, a discovery worker returns configuration-required without interviewing, writing, preflighting, or launching. The visible controller asks the decisions and obtains final approval; a fresh worker receives the compact approved resume envelope, persists and re-reads the record, then resumes the same task. This narrow pause never weakens attribution, serial stop, dependency skips, failed verification, non-done terminal states, or owned cleanup. Worker prompts reference stable defaults and carry only task-specific paths, expected outcome, override evidence, run/artifact identifiers, and approval boundaries.

### Approved execution/resume compatibility and troubleshooting

Only after approved configuration and task-specific inputs and approvals are available, the execution/resume lifecycle first runs non-mutating compatibility diagnostics: command -v agent-browser, agent-browser --version, and agent-browser --help. Supported agent-browser versions satisfy >=0.1.0 <1.0.0 and must expose --session, --namespace, snapshot, console, network, screenshot, trace, and close.

- Missing binary, unreadable version/help, unsupported version, or a missing capability is blocked; provide the diagnostic and user-facing installation guidance, but do not install, upgrade, run doctor, repair, or launch an app/browser.
- Foreign or unknown scoped sandbox state is safety-sensitive and remains untouched. Clean only stale state proved to belong to the exact diagnostic scope.
- A configured resource collision, unsafe scope root, unavailable isolated port, readiness timeout, or uncertain ownership does not justify retries against shared state. Capture bounded diagnostics, clean only owned resources, and preserve uncertainty as blocked, failed, or unsafe as applicable.

### Executable lifecycle and result

Before launch, record a task-scoped scenario: task and run IDs, approved target and paths, expected outcome, permitted interactions, stop boundary, and approval record. Derive and atomically reserve the run namespace, session, browser profile, app ownership marker, artifact directory, and test-data namespace from the task, canonical worktree, and run ID. Never accept mismatched caller-supplied identities, shared browser state, unconfigured ports, or a scope outside the approved root.

Run only the declared app command and readiness probe. A reused app is unowned and is never stopped. For an owned app, record its process group and clean only the exact matching marker or process group including descendants. Close only the scoped browser session and optional trace/HAR captures. Preserve evidence under the approved artifact root and verify every owned resource is released.

Emit and validate the v1 structured result envelope before reading its outcome. It binds identity, machine assertions, observations, browser/diagnostic/cleanup evidence, approvals, cleanup, and one outcome claim. Passed is finalizable only with outcome-linked evidence and verified cleanup. Partial, failed, blocked, unsafe, and application-safety-stop remain distinct non-done results; missing cleanup or materially uncertain evidence is failed. Screenshots corroborate an assertion or diagnostic but never prove an outcome alone.

## Direct Check Finalization

For every runnable loop task, record requested, not-requested, or explicitly-skipped. requested means the current user request or assigned Backlog task explicitly requires browser/UI validation. not-requested means neither does. explicitly-skipped means a current-user instruction disables an otherwise task-requested check. /forbin-loop must never infer requested from material visible web changes, apparent verification value, or the presence of Direct UI Check Configuration. Only a requested check loads gb-ui-check and may finalize done only after a passed expected outcome, outcome-linked evidence, and verified cleanup of every owned resource. Failed, blocked, unsafe, or materially uncertain checks stop serial processing and preserve dependency-skip semantics.

## Test Suite Curation

/curate-tests is an explicit user-visible command targeting the existing gb-tester; ordinary Forbin delegation remains tactical and narrow. Curation discovers repository-declared test commands and scope, records a trustworthy baseline, inventories candidate and overlapping regression defenses, and classifies findings as retain, repair, consolidate, remove, add, or uncertain.

No test or fixture edit occurs before explicit approval of one exact bounded batch. uncertain findings are never included by blanket approval. Removal or consolidation requires current contract evidence, a named surviving/replacement defense, and equal or stronger remaining regression protection. Age, similarity, line coverage, slowness, snapshots, brittleness, or flakiness alone do not justify deletion. New tests defend observable contracts and plausible regressions rather than implementation details or every uncovered line.

Approved changes stay within tests and directly necessary fixtures. Production code, dependencies, framework migrations, test-runner/CI/coverage configuration, and broad snapshot changes require separate approval. Run focused checks after each batch and the original baseline suite at completion when feasible; untrustworthy baselines or failures stop destructive work. The final report includes dispositions, files/test counts, verification, unresolved gaps, pre-existing failures, and risks. The workflow creates no tasks and performs no commit or push implicitly.

## Repository Context Refresh

/map-repo is the single Scribe-owned context refresh. A normal run reconciles the durable non-derivable Backlog doc set and updates only the managed project block in AGENTS.md when verified evidence shows a change is needed. Preserve all surrounding user and Ghostbox operational content. dry run and dry-run report proposed Backlog and managed-project-block changes without writing files, docs, decisions, or tasks. Repo-map and architecture docs remain explicit-request-only.

The Scribe installer removes .opencode/command/init-gb.md only when Ghostbox managed ownership is proven and preserves unmanaged files plus opencode vanilla /init.

## Generated Workflow Source Of Truth

Source templates under src/features and regenerated .opencode artifacts change together. Generated Markdown uses writeManagedTemplate and ghostbox.managed frontmatter; legacy HTML markers remain accepted. Ghostbox refuses to overwrite unmanaged files. AGENTS.md uses managed blocks and preserves surrounding content.

Repository structure is re-derivable from source and CodeGraph when available. Durable docs prioritize non-derivable goals, decisions, vocabulary, risks, invariants, and approved direction rather than default repo maps.

## Project UI Style Guide Lifecycle

- The canonical document is a user-owned Backlog guide titled exactly Project UI Style Guide; init never prepopulates it.
- Tela follows approved guidance without reopening settled choices. New products, major redesigns, or unresolved top-level direction require comparable style tiles and explicit approval.
- Scribe creates or updates the guide lazily through the Backlog CLI. Multiple exact matches require clarification.
- Guidance is provisional or approved and classified as extension, project-wide revision, or local exception. Project-wide revisions require explicit approval.
- Keep design direction, qualities/anti-goals, references, palette/type roles, density/layout, geometry/surfaces, imagery/iconography, motion, responsive/accessibility guidance, implementation references, exceptions, open questions, and a short change log.

## Model And Backlog Conventions

gb model edits persistent .opencode/opencode.json defaults; restart opencode for running sessions. The model-router plugin provides temporary in-memory overrides only. Repository policy defaults Tela to Sol/high while generated templates remain provider-neutral.

Use direct Backlog CLI commands for durable knowledge and never edit .backlog Markdown by hand. Visible .backlog diffs are expected when auto-commit is disabled. CodeGraph is optional.

## Suggested Search Terms And Freshness

Search for init target checklist, managed-file safety, worktree attribution, accepted cumulative state, worktree-attribution-review, Direct UI Check Configuration, configuration-required, curate-tests, map-repo, gb-ui-check, Project UI Style Guide, Backlog auto-commit, and model router.

TASK-61 added evidence-based serial worktree attribution and controller audit. TASK-49 added interview-backed direct-check defaults and visible loop handoff. TASK-50 consolidated Scribe context refresh into /map-repo. TASK-51 added explicit test-suite curation. TASK-48 established the renamed canonical direct-check skill. TASK-65 synchronized executable agent-browser compatibility, lifecycle, result, and cleanup guidance.

## Evidence

- TASK-61 and TASK-65; src/features/forbin.ts, src/features/forbin-policy.ts, src/features/scribe.ts, src/features/agents.ts, and agent-browser lifecycle modules.
- Generated .opencode agents, commands, and skills.
- README.md, AGENTS.md, test/init.test.ts, and test/agent-browser-workflow.test.ts for contract and regression evidence.
