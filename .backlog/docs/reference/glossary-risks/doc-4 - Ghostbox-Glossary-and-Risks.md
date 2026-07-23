---
id: doc-4
title: Ghostbox Glossary and Risks
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-23 13:57'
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
# Ghostbox Glossary And Risks

## Glossary

- gb: shipped binary built from src/main.ts into dist/main.js.
- gb init: initializes selected targets in the current Git-root repository.
- Init target: selectable bootstrap unit; defaults are codegraph, backlog, tools, frontend, icculus, forbin, and scribe.
- gb-ui-check: canonical lazy, explicit-opt-in, task-scoped agent-browser contract for direct UI verification, evidence, and debugging.
- Direct UI Check Configuration: one exact-title, user-approved Backlog guide containing stable repository lifecycle defaults. It is consulted only after a check is requested and never authorizes a check.
- Direct-check decision: requested, not-requested, or explicitly-skipped record. Requested requires an explicit current-user request or assigned Backlog task requirement.
- Agent-browser compatibility gate: non-mutating diagnostics requiring agent-browser >=0.1.0 <1.0.0 plus --session, --namespace, snapshot, console, network, screenshot, trace, and close capabilities.
- Agent-browser scope: deterministic task/worktree/run identity for owned resources, isolated browser state, and safe cleanup.
- Outcome-linked evidence: observed page assertion or snapshot tied to an expected result with concise relevant diagnostics; screenshots alone are corroboration, not proof.
- Structured direct-check result: validated v1 envelope binding identity, assertions, observations, evidence, approvals, cleanup, and one outcome. Passed is finalizable only with verified cleanup.
- Owned app: app launched and recorded by one scoped direct check. Reused apps are unowned and must never be stopped.
- configuration-required: narrow non-terminal /forbin-loop pause where a hidden discovery worker returns a proposal, the visible controller interviews, and a fresh worker persists approved values and resumes the same task.
- Accepted cumulative worktree state: controller-audited baseline plus exact attributed worker and Backlog effects in one serial /forbin-loop invocation.
- Worktree attribution envelope: compact worker return containing start/end HEAD and status, changed paths, direct/delegated/tool/Backlog effects, and an exact unexplained delta or none.
- worktree-attribution-review: narrow non-terminal result for a provisional foreign-drift claim. The read-only controller audits repository evidence before same-task resume or conversion to blocked.
- /curate-tests: explicit user-visible whole-suite curation mode of gb-tester; tactical Forbin delegation remains separate.
- /map-repo: single Scribe-owned repository context refresh for durable Backlog docs and evidence-gated compact managed AGENTS guidance. Repo maps remain explicit-request-only.
- Managed ownership metadata: ghostbox.managed proof that Ghostbox may update a generated workflow artifact.

## Risk Register

### Direct-Check Authorization Drift

Material visible web changes, apparent verification value, or the presence of Direct UI Check Configuration could be mistaken for permission to run a direct check. Defaults, task text, or repository evidence could also be mistaken for approval of production, real accounts, credentials, destructive effects, payments, external messages, or shared data.

Mitigation: run a direct check only for an explicit current-user request or assigned task requirement. Record requested, not-requested, or explicitly-skipped. Discover one exact-title configuration document only after opt-in; treat evidence as proposal input, use explicit approval precedence, and block ambiguity without writing or launching.

### Agent-Browser Compatibility Drift

A missing binary, changed command surface, unreadable version, unsupported major version, or missing scoped capability could be treated as a recoverable setup problem and lead to uncontrolled repair or launch.

Mitigation: before app or browser activity, run only command lookup, version, and help diagnostics. Accept only agent-browser >=0.1.0 <1.0.0 with --session, --namespace, snapshot, console, network, screenshot, trace, and close. Missing or incompatible tooling is blocked with diagnostics; do not install, upgrade, run doctor, repair, or guess an alternative backend.

### Agent-Browser Lifecycle Drift

A direct check can collide with another run, mistake shared resources for owned resources, leave processes behind, expose sensitive data, or overstate an outcome.

Mitigation: derive and atomically reserve scope from task, canonical worktree, and run ID; reject mismatched caller identities and shared profiles. Run only the declared app command, port, and readiness probe. Reused apps are unowned. Close only the scoped session and cleanup only the exact matching ownership marker or owned process group including descendants. Preserve evidence inside the approved artifact root and verify cleanup before finalization.

### Result And Finalization Drift

Free-form browser summaries, screenshots, missing cleanup, or stale identities can overstate a successful outcome or bypass loop stop semantics.

Mitigation: emit and validate the structured v1 result before reading its outcome. Require identity, outcome-linked browser and diagnostic evidence, approval, and verified cleanup for passed. Keep partial, failed, blocked, unsafe, and application-safety-stop distinct. Missing cleanup or materially uncertain evidence is failed and stops serial processing.

### Loop Interview And Resume Drift

A hidden worker could interview the owner, persist unapproved values, or resume from stale inputs. A configuration pause could bypass attribution, dependency, terminal-state, verification, or cleanup rules.

Mitigation: hidden discovery returns only configuration-required. The visible controller asks decisions and obtains final approval. A fresh worker persists and re-reads the exact approved record before launch. The pause never counts as done and preserves all ordinary stop, skip, verification, and cleanup rules.

### Loop Worktree Attribution Drift

A loop can self-block by treating its own cumulative edits as foreign dirtiness or adopt pre-existing changes without evidence.

Mitigation: require one clean invocation baseline and an audited accepted state. A changed filename alone is insufficient. Only an unmatched hunk, artifact, deletion, forbidden-scope change, or HEAD movement supports review. Backlog auto-commit must exactly match declared Backlog effects and never grants commit authority.

### Test Curation Deletion Drift

Coverage volume, age, similarity, slowness, snapshots, brittleness, or flakiness can be mistaken for proof that a test is expendable.

Mitigation: require a trustworthy baseline, distinct-defense inventory, exact approved batch, and focused verification. Removal or consolidation needs current contract evidence and equal or stronger remaining protection.

### Managed Template And Documentation Drift

Installed .opencode files, source templates, README, AGENTS.md, Backlog docs, and tests can diverge or a refresh can overwrite user-owned content.

Mitigation: source templates under src/features remain authoritative; generated Markdown requires managed ownership proof. Update source, generated artifacts, focused tests, README, compact AGENTS guidance, and durable docs together. Use /map-repo for durable refresh and preserve unmanaged files and surrounding AGENTS content.

## Suggested Search Terms And Freshness

Search for Direct UI Check Configuration, configuration-required, requested, explicitly-skipped, agent-browser, compatibility gate, outcome-linked evidence, worktree attribution, accepted cumulative state, worktree-attribution-review, curate-tests, and map-repo.

## Evidence

- TASK-65; src/features/forbin.ts, agent-browser lifecycle modules, README.md, AGENTS.md, and generated .opencode agents and skills.
- test/init.test.ts and test/agent-browser-workflow.test.ts for template and lifecycle regression evidence.
