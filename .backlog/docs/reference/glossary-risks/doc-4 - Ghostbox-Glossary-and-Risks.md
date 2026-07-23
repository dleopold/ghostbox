---
id: doc-4
title: Ghostbox Glossary and Risks
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-23 14:07'
tags:
  - ghostbox
  - glossary
  - risks
  - safety
  - verification
  - forbin
  - icculus
  - delegation
  - worktree-attribution
---
## Glossary

- gb: shipped binary built from src/main.ts into dist/main.js.
- gb init: initializes selected targets in the current Git-root repository.
- Init target: selectable bootstrap unit; defaults are codegraph, backlog, tools, frontend, icculus, forbin, and scribe.
- gb-ui-check: canonical lazy, explicit-opt-in, task-scoped agent-browser contract for direct UI verification, evidence, and debugging. A check runs only when the current user request or assigned Backlog task explicitly requires browser/UI validation; its presence is not permission to launch a browser or guess app setup.
- Direct UI Check Configuration: exact-title, user-approved Backlog guide containing stable repository lifecycle defaults for direct checks. It is consulted only after a check is explicitly requested and never authorizes a check. It excludes secrets, credentials, task-specific outcomes, and safety-sensitive approval.
- Configuration proposal: safe repository evidence, source citations, confidence, precedence outcome, and unresolved values offered for owner decisions. Evidence is never authority and is never silently adopted.
- configuration-required: narrow non-terminal /forbin-loop pause in which a hidden discovery worker returns a proposal, the visible controller interviews, and a fresh worker persists approved values and resumes the same task.
- Direct-check decision: /forbin-loop record of requested, not-requested, or explicitly-skipped. requested requires an explicit current-user request or assigned Backlog task requirement; explicitly-skipped is a current-user instruction that disables an otherwise task-requested check.
- Agent-browser compatibility gate: the non-mutating command lookup, version, and help diagnostics that start only an approved execution/resume lifecycle. It requires agent-browser >=0.1.0 <1.0.0 plus --session, --namespace, snapshot, console, network, screenshot, trace, and close capabilities.
- Agent-browser scope: deterministic task/worktree/run identity for owned resources, isolated browser state, and safe cleanup.
- Outcome-linked evidence: observed page assertion or snapshot tied to the expected result with concise relevant diagnostics; screenshots alone are corroboration, not proof.
- Structured direct-check result: validated v1 envelope binding identity, assertions, observations, evidence, approvals, cleanup, and one outcome. Passed is finalizable only with verified cleanup.
- Owned app: app launched and recorded by one scoped direct check. Reused apps are unowned and must never be stopped.
- /curate-tests: explicit user-visible whole-suite curation mode of the existing gb-tester; tactical Forbin delegation remains separate.
- Curation disposition: retain, repair, consolidate, remove, add, or uncertain, based on distinct regression defense rather than coverage volume.
- /map-repo: single Scribe-owned repository context refresh for durable non-derivable Backlog docs and evidence-gated compact managed AGENTS.md project guidance. Repo maps remain explicit-request-only.
- Tela: primary product design and frontend craft agent; it follows approved project direction and keeps browser tooling opt-in.
- Project UI Style Guide: exact-title user-owned Backlog guide created lazily by Scribe when durable design guidance is needed.
- forbin: single-task-by-default Backlog execution orchestrator.
- Accepted cumulative worktree state: the controller-audited baseline plus exact effects attributed to completed or resumed workers and declared Backlog operations in one serial /forbin-loop invocation. It is the only dirty state a later worker may inherit.
- Worktree attribution envelope: compact worker return containing start/end HEAD and status, changed paths, direct/delegated/tool/Backlog effects, and an exact unexplained delta or none.
- worktree-attribution-review: narrow non-terminal worker result for a provisional foreign-drift claim. The read-only controller audits the envelope and repository state before either same-task resume without downstream skips or conversion to blocked.
- icculus: planning-only primary agent that creates Backlog tasks when asked or approved.
- Scribe: documentation agent that curates durable Backlog docs/decisions and the managed project guidance block.
- Worker agents: scoped exploration, research, review, implementation, and test subagents.
- Managed ownership metadata: ghostbox.managed proof that Ghostbox may update a generated workflow artifact.
- Managed block: named AGENTS.md region Ghostbox may update while preserving surrounding content.
- Backlog.md / Backlog: CLI-backed task, document, and decision system.
- CodeGraph: optional repository index and exploration tool.

## Risk Register

### Direct-Check Authorization Drift

Material visible web changes, apparent verification value, or the presence of Direct UI Check Configuration could be mistaken for permission to run a direct check. Guessed launch details, broad document matches, stale approval, or repository evidence treated as authority can also launch the wrong app or environment. Persisted defaults can also be mistaken for approval to use credentials, production, real accounts, destructive effects, payments, external messages, or shared data.

Mitigation: run a direct check only when the current user request or assigned Backlog task explicitly requires browser/UI validation; /forbin-loop records requested, not-requested, or explicitly-skipped and never infers requested from those signals. Consult one exact-title canonical document only after a check is requested. Require a complete approved schema, per-field evidence/confidence, one-decision-at-a-time interview for unresolved values, final approval for the exact CLI write, and deterministic precedence: current user approval, task values, approved defaults, then evidence as proposal only. Block multiple matches, unavailable Backlog, unsafe evidence, declined/ambiguous approval, and unresolved values without writing or launching.

### Loop Interview And Resume Drift

A hidden worker could interview the owner, stream scratch context, persist unapproved values, or resume from stale inputs. A special pause could accidentally bypass attribution, dependency, terminal-state, verification, or cleanup rules.

Mitigation: the hidden discovery worker returns only configuration-required; the visible controller asks decisions and final approval; a fresh worker receives the compact approval envelope, persists/re-reads the canonical record, validates task/run/artifact inputs, and resumes the same task. The pause never counts as done and preserves every ordinary stop/skip/check rule.

### Loop Worktree Attribution Drift

A loop can self-block by treating its own cumulative edits as foreign dirtiness, or can adopt pre-existing/foreign changes without evidence. Filename overlap, a changed path, or unexplained HEAD movement can be mistaken for sufficient attribution; a provisional claim can also trigger downstream skips before controller audit.

Mitigation: require one clean invocation baseline and an audited accepted cumulative state. Initially dirty worktrees block before dispatch and require user resolution plus a new invocation; neither worker nor controller cleans, resets, stashes, commits, or adopts the state. Compare end state with the baseline, accepted state, and compact worker envelope. Only an unmatched hunk, artifact, deletion, forbidden-scope change, or HEAD movement supports foreign-drift escalation. The controller audits every provisional worktree-attribution-review before skips: unsupported claims resume the same task with the accepted state, while supported claims become blocked. Backlog auto-commit is accepted only when declared effects exactly match repository evidence, and it never grants commit authority or creates a checkpoint.

### Configuration Setup Side Effects

Discovery could accidentally install or preflight agent-browser, launch an app/browser, touch state, or expose secrets while merely proposing defaults.

Mitigation: configuration setup performs no browser/app launch, agent-browser install/upgrade/doctor/preflight, package installation, cleanup, or stateful interaction. Safe evidence sources exclude secret values and real credentials. The existing gb-ui-check lifecycle begins only after an explicitly requested check, approved configuration, and task-specific inputs exist.

### Agent-Browser Compatibility Drift

A missing binary, changed command surface, unreadable version, unsupported major version, or missing scoped capability could be treated as a recoverable setup problem and lead to uncontrolled repair or launch.

Mitigation: only after approved configuration and task-specific inputs, run command lookup, version, and help diagnostics before application or browser activity. Accept only agent-browser >=0.1.0 <1.0.0 with --session, --namespace, snapshot, console, network, screenshot, trace, and close. Missing or incompatible tooling is blocked with diagnostics; do not install, upgrade, run doctor, repair, or guess an alternative backend.

### Agent-Browser Lifecycle Drift

A direct check can collide with another run, mistake shared resources for owned resources, leave processes behind, expose sensitive data, or overstate an outcome.

Mitigation: derive and atomically reserve scope from task, canonical worktree, and run ID; reject mismatched caller identities and shared profiles. Run only the declared app command, port, and readiness probe. Reused apps are unowned. Close only the scoped session and cleanup only the exact matching ownership marker or owned process group including descendants. Preserve evidence inside the approved artifact root and verify cleanup before finalization.

### Result And Finalization Drift

Free-form browser summaries, screenshots, missing cleanup, or stale identities can overstate a successful outcome or bypass loop stop semantics.

Mitigation: emit and validate the structured v1 result before reading its outcome. Require identity, outcome-linked browser and diagnostic evidence, approval, and verified cleanup for passed. Keep partial, failed, blocked, unsafe, and application-safety-stop distinct. Missing cleanup or materially uncertain evidence is failed and stops serial processing.

### Test Curation Deletion Drift

Coverage volume, age, similarity, slowness, snapshots, brittleness, or flakiness can be mistaken for evidence that a test is expendable. Broad approval can hide uncertain deletions or widen into production/config changes.

Mitigation: require a trustworthy baseline, coverage inventory, exact disposition batch, visible approval before any edit, and reapproval for changes. Removal/consolidation requires current contract evidence, a named surviving/replacement defense, and equal or stronger protection; missing proof is uncertain. Scope defaults to tests and directly necessary fixtures, with separate approval for production/dependency/framework/CI/coverage/snapshot work. Focused and completion-suite failures stop destructive work and remain visible in the final report.

### Scribe Context-Refresh Drift

Two overlapping refresh commands can diverge, stale guidance can remain, or cleanup can delete user-owned commands and opencode vanilla /init.

Mitigation: /map-repo is the sole refresh. Normal runs reconcile durable docs and update only the managed project block when needed; dry runs write nothing; repo maps are explicit-only. Init removes legacy /init-gb only with managed ownership proof and preserves unmanaged files and vanilla /init.

### Writes Into User Repositories

gb init writes workflow/config surfaces. Safety depends on Git-root guards, ownership metadata, structured JSON conflict checks, explicit opt-ins, idempotence, and managed-only stale-file removal. Tests cover these boundaries.

### Template Source-Of-Truth Drift

Installed .opencode files are artifacts; source templates live under src/features. Update templates, generated artifacts, focused tests, README, compact guidance, and durable docs together. Ghostbox must refuse unmanaged overwrite.

### Documentation Freshness

README, AGENTS.md, Backlog docs, source templates, generated artifacts, and tests can diverge. Treat code as current when docs conflict, then refresh durable context deliberately through /map-repo.

### Worker Scope Laundering

Workers must not redefine task scope or acceptance criteria. Orchestrators own Backlog writes and verify worker claims. Parallel workers stop at shared or forbidden files instead of widening ownership.

## Suggested Search Terms And Freshness

Search for Direct UI Check Configuration, configuration-required, requested, explicitly-skipped, worktree attribution, accepted cumulative state, worktree-attribution-review, Backlog auto-commit, curate-tests, map-repo, gb-ui-check, outcome-linked evidence, managed ownership, Project UI Style Guide, and worker scope.

TASK-61 added the worktree-attribution vocabulary and risk controls. TASK-49 added configuration authority and visible interview safeguards. TASK-50 retired /init-gb in favor of /map-repo. TASK-51 added approval-gated suite curation. TASK-48 remains the source of the canonical renamed direct-check lifecycle. TASK-65 synchronized executable agent-browser compatibility, lifecycle, result, and cleanup guidance.

## Evidence

- TASK-61 and TASK-65; src/features/forbin.ts, src/features/forbin-policy.ts, src/features/scribe.ts, src/features/agents.ts, README.md, AGENTS.md, and agent-browser lifecycle modules.
- Generated .opencode agents, commands, and skills.
- test/init.test.ts and test/agent-browser-workflow.test.ts.
