---
id: doc-4
title: Ghostbox Glossary and Risks
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-08-16 05:20'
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
- **Repository enrollment:** conservative `gb init` migration of project-specific state. Normal mode retires only byte-identical current managed copies; `--force` may retire matching Ghostbox-managed copies despite content drift. Forbin migration does not add `.gb/loop/` and preserves any existing loop ignore rule and state.
- **Readiness result:** strictly read-only `gb start` result covering Git root, compatible global profile, Backlog, Context7, and any existing CodeGraph expectation.
- **Configured model provenance:** merged configuration source reported by CLI/TUI; it is not runtime or active-session proof.
- **Observed session evidence:** optional bounded read-only evidence from paired explicit server URL and session ID; it is separate from configured provenance and never persists a model choice.
- **Forbin:** interactive executor for exactly one existing Backlog task per explicit request and small direct non-task work. It may coordinate focused workers but is not an autonomous multi-task orchestrator.
- **Harpua:** the exclusive autonomous multi-task orchestrator established by decision-3 and shipped with the managed global profile and explicit model policy. It uses OpenCode's checklist as session-local ordered working state; Backlog and Git remain durable authority.
- **Workflow receipt:** lightweight durable record of the exact ordered task IDs and the workflow facts needed to reconstruct a checklist. It is not a ledger, runtime state machine, or a synchronization channel.
- **Checkpoint:** a meaningful verified worker, review, remediation, commit/finalization, or deliberate-stop record in Backlog with exactly STATE, EVIDENCE, SURPRISES OR DEAD ENDS, REVIEW, and NEXT headings.
- **Retired charter-loop runtime:** the `gb loop` CLI, ledger source, continuation and compaction plugin, loop skill, loop-specific permissions and budgets, park/resume protocol, generated guidance, and the decision-2 runtime requirements. They are historical rationale, not supported or current behavior.

## Risk Register

### Managed Artifact Safety

A migration or global-profile upgrade can destroy user state if ownership recognition is too broad. Mitigation: require byte identity or manifest hash evidence as applicable, preserve unmanaged and foreign-managed files, fail closed on conflicts and symlinks, and retire old plugin and skill artifacts only when they are unchanged and manifest-recorded. Changed recorded artifacts fail closed with their path. Unrecorded, unmanaged, foreign, or non-empty retired loop residue remains preserved and is visibly reported by install. Never delete the profile manifest to bypass a conflict. Existing `.gb/loop` state, unmanaged or changed artifacts, repository overrides, and existing ignore rules remain preserved, not deleted or migrated.

### Cutover And Recovery Limits

The retired charter runtime can be mistaken for active authority, or a partially evidenced checklist can be mistaken for exact recovery. Mitigation: decision-3 makes Harpua the active contract. Only a schema-valid completed v1 legacy ledger bypasses the profile cutover gate; malformed JSON and structurally or invariant-invalid all-done-looking `.gb/loop/state.json` remain blocked. Otherwise, a current-repository non-complete or unreadable state blocks profile retirement until its owner finishes under the old promoted runtime or explicitly acknowledges abandonment or Harpua reconstruction; acknowledgement preserves the state. Safe paired promotion forwards that acknowledgement through `GHOSTBOX_RETIRE_LOOP_STATE=abandon pnpm local:install` or `GHOSTBOX_RETIRE_LOOP_STATE=reconstruct pnpm local:install`; direct source-profile installation remains discouraged. A current-user continue uses the existing checklist when available; otherwise Harpua rebuilds from Backlog, Git, and a lightweight receipt when needed. Ambiguous active tasks, order, ownership, receipt data, or dirty overlap stop before mutation for one owner decision. The deliberate tradeoff is loss of repository-level deterministic transition enforcement and exact recovery guarantees.

### Authority And Scope Drift

Treating the checklist as durable authority, synchronizing it with Backlog, or inferring unrecorded scope can cause false progress and unsafe work. Mitigation: Backlog owns task status, assignee, verified executable plan, latest meaningful checkpoint, review state, and final summary; Git owns branch, dirty paths, implementation state, verification-relevant diff, and commits. Harpua reconciles checklist and Backlog claims against Git before mutation or finalization. Its multi-task scope is only the exact ordered set explicitly named by the user or recorded in a workflow receipt; it never adds goals, creates tasks, or silently changes order.

### Worktree And Task Scope

An executor can overwrite unrelated concurrent work or silently expand one task into broader changes. Mitigation: Forbin preserves unrelated changes, avoids destructive Git operations, executes one selected task, delegates only bounded slices, and stops for conflicting acceptance, expanded ownership, unsafe operations, or material uncertainty. Harpua delegates substantive implementation and remediation only to gb-builder or gb-tester with bounded ownership, verifies actual diffs and named checks, requires independent gb-reviewer before finalization, and sends implementation commits through gb-committer without pushing. Backlog automatic commits are distinct durable workflow records.

### Model Evidence Confusion

Configured model values can be mistaken for proof of the active session, while optional server evidence can be over-trusted. Mitigation: configured provenance and observed session evidence are displayed separately; observation requires explicit paired inputs, healthy bounded responses, exact session identity, and provider/model fields. It performs no ambient discovery, persistence, credential use, redirects, or exact-version gate.

### UI Authorization

Frontend relevance or persisted defaults can be mistaken for permission to operate a browser or shared application. Mitigation: `gb-ui-check` runs only after an explicit current-user request or assigned-task requirement and succeeds only with expected-outcome evidence and verified owned-resource cleanup.

### Documentation Drift

Generated workflow behavior and durable guidance can diverge. Mitigation: synchronize source templates, generated artifacts, README, tests, and exact stale AGENTS guidance during implementation. Use Scribe only for established bounded durable drift; historical task narratives are not active contracts. TASK-108 accepts the contract; TASK-109 implements the completed profile/runtime cutover; TASK-112 owns checkpoint and continue behavior; TASK-110 owns end-to-end proof.

## Evidence

Decision-3 is active authority and decision-2 is superseded historical rationale. TASK-108, TASK-109, TASK-112, and TASK-110 bound the contract, completed runtime cutover, continuation behavior, and proof respectively. Current behavior remains derivable from `src/features/forbin.ts`, `src/features/tools.ts`, `src/commands/global-profile.ts`, model-policy sources, `src/commands/model-session-evidence.ts`, `src/program.ts`, README, AGENTS guidance, and focused tests. TASK-88, TASK-90, TASK-91, and TASK-94 retain historical details of the superseded architecture.
