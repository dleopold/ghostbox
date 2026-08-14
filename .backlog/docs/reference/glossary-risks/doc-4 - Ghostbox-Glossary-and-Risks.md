---
id: doc-4
title: Ghostbox Glossary and Risks
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-08-14 15:49'
tags:
  - ghostbox
  - glossary
  - risks
  - safety
  - verification
  - forbin
  - icculus
  - delegation
  - shared-worktree
---
## Glossary

- **gb:** shipped CLI built from `src/main.ts` into `dist/main.js`.
- **Global profile:** reusable user-level OpenCode workflow installation managed by `gb global-profile`; its manifest binds exact managed artifacts and only configuration fields Ghostbox added.
- **Repository enrollment:** conservative `gb init` migration of project-specific state. Normal mode retires only byte-identical current managed copies; `--force` may retire matching Ghostbox-managed copies despite content drift.
- **Readiness result:** strictly read-only `gb start` result covering Git root, compatible global profile, Backlog, Context7, and any existing CodeGraph expectation.
- **Configured model provenance:** merged configuration source reported by CLI/TUI; it is not runtime or active-session proof.
- **Observed session evidence:** optional bounded read-only evidence from paired explicit server URL and session ID; it is separate from configured provenance and never persists a model choice.
- **Single-task Forbin:** execution orchestrator for exactly one existing Backlog task per explicit request. It may coordinate focused workers but has no multi-task loop mode.
- **Retired loop architecture:** the removed `gb loop` controller, production protocol, dispatch hosts, journals, runtime identity tool, loop workers, and loop-only skills. Historical task records describe experiments, not available behavior.

## Risk Register

### Managed Artifact Safety

A migration or global-profile upgrade can destroy user state if ownership recognition is too broad. Mitigation: require byte identity or manifest hash evidence as applicable, preserve unmanaged and foreign-managed files, fail closed on conflicts and symlinks, and remove retired artifacts only through their existing ownership records. Never delete the profile manifest to bypass a conflict.

### Stale Loop Guidance

Historical controller guidance can falsely imply that multi-task execution, resume, inspection, or journal recovery still exists. Mitigation: active source templates, README, AGENTS guidance, durable docs, CLI help, and model policy describe only single-task Forbin. Completed loop-development tasks remain historical records. Decision-1 is superseded. A replacement multi-task design requires a new explicit decision and proof rather than compatibility with the retired protocol.

### Worktree And Task Scope

An executor can overwrite unrelated concurrent work or silently expand one task into broader changes. Mitigation: Forbin preserves unrelated changes, avoids destructive Git operations, executes one selected task, delegates only bounded slices, and stops for conflicting acceptance, expanded ownership, unsafe operations, or material uncertainty.

### Model Evidence Confusion

Configured model values can be mistaken for proof of the active session, while optional server evidence can be over-trusted. Mitigation: configured provenance and observed session evidence are displayed separately; observation requires explicit paired inputs, healthy bounded responses, exact session identity, and provider/model fields. It performs no ambient discovery, persistence, credential use, redirects, or exact-version gate.

### UI Authorization

Frontend relevance or persisted defaults can be mistaken for permission to operate a browser or shared application. Mitigation: `gb-ui-check` runs only after an explicit current-user request or assigned-task requirement and succeeds only with expected-outcome evidence and verified owned-resource cleanup.

### Documentation Drift

Generated workflow behavior and durable guidance can diverge. Mitigation: synchronize source templates, generated artifacts, README, tests, and exact stale AGENTS guidance during implementation. Use Scribe only for established bounded durable drift; historical task narratives are not active contracts.

## Evidence

Current behavior is derived from `src/features/forbin.ts`, `src/features/tools.ts`, `src/commands/global-profile.ts`, `src/commands/model-session-evidence.ts`, `src/program.ts`, README, AGENTS guidance, and focused tests. TASK-88, TASK-90, TASK-91, and TASK-94 retain historical details of the retired architecture.
