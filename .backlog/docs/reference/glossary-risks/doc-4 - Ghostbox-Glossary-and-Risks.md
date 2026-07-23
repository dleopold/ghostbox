---
id: doc-4
title: Ghostbox Glossary and Risks
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-23 23:37'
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

- gb: shipped CLI built from src/main.ts into dist/main.js.
- gb init: initializes selected targets at a Git root. Default targets are codegraph, backlog, tools, frontend, icculus, forbin, and scribe.
- forbin: single-task-by-default Backlog execution orchestrator. /forbin-loop is the serial controller.
- Split-manifest revision classification: validator disposition of not-needed, eligible, or terminal for a rejected v1 manifest.
- Exclusive delegated ownership: every parent criterion is delegated to exactly one child. Cross-child contributions are represented through outcomes, dependencies, verification, and parent reconciliation, not duplicate criterion mappings.
- Revision eligibility: only duplicate criterion IDs within one child may be meaning-preservingly deduplicated automatically, and only when there are no revision blockers.
- Terminal cross-child mapping: a criterion mapped to multiple children is terminal unless an explicit owner rule already exists. The reviser cannot choose ownership.
- Terminal ordering defect: incomplete or dependency-invalid execution order is terminal unless an explicit canonical order already exists. The reviser cannot choose order.
- Revision blockers: all non-allowlisted errors and policy failures other than split-mode.requires-approval. They make autonomous revision terminal.
- splitMode=ask: proposal-specific approval remains required after a valid correction. A correction does not authorize automatic materialization.
- Split reviser: fresh language-only worker receiving the exact rejected immutable manifest, validator result, lineage, queue, depth, invocation usage, accepted worktree evidence, and attempt state. Its exact OpenCode permission wildcard is "*": deny, with no exceptions. This permission contract is language-only policy, not containment proof. It may return only a replacement v1 manifest or a conservative terminal result.
- Replacement revalidation: deterministic validation of a returned replacement as a new exact envelope before ordinary authorization or approval presentation. Validity alone does not materialize children or mutate the queue.
- Revision attempt budget: maximum two fresh revision attempts per parent. Exhaustion, exact or equivalent error, no corrective progress, stale state, or other terminal evidence stops the lifecycle.
- Worktree policy: read-only deterministic evaluation producing an accepted-state token with task-owned or preserved-external provenance. It does not prove causation, semantic relevance, complete sensitive coverage, or locking.
- review-ready: serial barrier that keeps the task In Progress through review and remediation; it carries current documentation evidence, refreshed after remediation, for the later finalization gate.
- Documentation-impact classification: source-generated-sync, durable-doc-drift, durable-decision-drift, managed-agents-drift, or no-durable-drift. Exact durable drift triggers one bounded fresh Scribe handoff during finalization without another permission prompt.
- documentation-required: controller transition entered only after passed review or a legitimate bypass and before finalize-task. It pauses the same task while fresh Scribe handles the unchanged bounded proposal; implementation workers never return this status.
- Post-Scribe finalization envelope: exact reviewed or bypassed finalization envelope whose version, task, review or authorization, and audit fields remain byte-for-byte unchanged while only worktree is replaced with the fresh accepted post-Scribe token.
- Durable documentation density: preserve non-derivable context that materially helps a future agent decide or act; consolidate or prune stale, redundant, task-history, inventory, and code-owned prose before adding content.
- Correction-plus-resume: exact same-conversation authorization for one corrective task and one fresh controller dispatch, with ordered original roots, effective modes, and a final accepted handoff worktree baseline. It grants no generic restart or retry authority.
- Direct UI check: task- or user-requested explicit opt-in lifecycle. Configuration evidence never authorizes browser launch; passed requires outcome-linked evidence and verified owned-resource cleanup.

## Risk Register

### Split-Manifest Ownership, Ordering, And Retry Authority

Treating invalid split manifests as authority to choose semantic ownership, contribution, dependency order, scope, or acceptance criteria would hide autonomous planning. Cross-child multiply mappings cannot be fixed by deleting one mapping without an explicit owner. Ordering defects cannot be fixed by reordering without an explicit canonical order.

Mitigation: treat child criteria as exclusive delegated ownership. Permit only same-child duplicate-ID deduplication when deterministic validation finds no blockers. Treat cross-child mappings and ordering defects as terminal without their respective explicit rule. Keep malformed, non-allowlisted, threshold, disabled, excessive-depth, semantic, unsafe, scope-expanding, owner-gated, stale, and worktree-uncertain evidence terminal. splitMode=ask stays approval-only. Send the exact rejected immutable envelope and state handoff only to a fresh language-only reviser with exact "*": deny permission wildcard and no exceptions. This permission is a language-only contract rather than containment proof. Reread task, queue, approvals, and worktree before dispatch and after return; cap attempts at two; stop on equivalent failures, no progress, changed state, or terminal evidence; revalidate a replacement before normal authorization or materialization.

### Worktree Attribution And Controller Authority

Initial or concurrent external changes can be mistaken for task output, while filename or diff overlap does not prove causation. Stale, malformed, or unsupported worktree evidence can hide sensitive control-plane, prior-task, topology, or state drift.

Mitigation: use deterministic read-only worktree evaluation at startup and transitions, preserve stable external provenance without adopting it, reread Backlog semantics for admissible Backlog-only drift, and fail closed for sensitive, overlapping, unstable, stale, unsupported, or uncertain evidence. The evaluator grants no commit, push, reset, cleanup, history-rewrite, or implicit-checkpoint authority.

### Remediation, Resume, And Documentation Authority

Review remediation can broaden scope or self-certify. A correction request can be misread as generic loop restart authority. Automatic Scribe delegation can be misread as authority to make unresolved decisions, broaden outputs, document pre-review state, or accumulate derivable and low-value prose. Reusing the pre-Scribe worktree token would make finalization stale, while rebuilding the whole envelope could weaken review evidence.

Mitigation: review-ready remains a serial barrier; bounded remediation has fixed budgets, owner gates, fresh workers, and independent re-review. Correction-plus-resume binds one corrective task, exact ordered roots and modes, fresh rereads, a handoff worktree token, and a first-dispatch consumption rule. Workers carry and refresh documentation evidence but never invoke Scribe or return documentation-required. Only a passed review or legitimate bypass opens the bounded permission-free handoff before finalize-task. Scribe changes only named outputs, records only decisions already established outside Scribe, blocks unresolved owner choices, curates for compact non-derivable value, and returns reread evidence. After semantic rereads and worktree reevaluation, preserve every non-worktree finalization-envelope field byte-for-byte and replace only worktree with the fresh accepted token. Documentation never resumes implementation.

### Direct UI And Generated-Workflow Drift

Visible UI relevance, stored configuration, or generated artifacts can be mistaken for direct-check authority or source of truth.

Mitigation: direct UI checks remain explicit opt-in and blocked on incomplete approval or tooling. Source templates, generated workflows, tests, README, compact guidance, and durable docs must be deliberately synchronized; unmanaged generated files are never overwritten.

## Suggested Search Terms And Freshness

Search for split-manifest revision, revisionClassification, revisionEligible, revisionBlockers, exclusive delegated ownership, same-child duplicate criterion deduplication, cross-child multiply-mapped terminal, canonical execution order, split reviser, reviser wildcard deny, rejected manifest, replacement validation, maxRevisionAttemptsPerParent, splitMode=ask approval-only, worktree attribution, review-ready documentation evidence, correction-plus-resume, documentation impact, durable-doc-drift, documentation-required, post-Scribe finalization envelope, final-phase Scribe handoff, durable documentation density, Direct UI Check Configuration, and worker scope.

TASK-71 establishes exclusive delegated child-criterion ownership; contributions belong in outcomes, dependencies, verification, and parent reconciliation. Only same-child duplicate-ID deduplication is eligible. Cross-child multiply mapping and ordering defects without explicit owner or canonical-order rules are terminal. The two-attempt, replacement-revalidation, stale, no-progress, and invariant rules remain, and the language-only reviser uses exact "*": deny permission wildcard without exceptions.

## Evidence

- TASK-71; src/features/forbin-policy.ts, src/commands/forbin-manifest.ts, src/features/forbin.ts, src/features/agents.ts, src/features/permissions.ts, test/forbin-manifest.test.ts, and test/init.test.ts.
- TASK-68 and TASK-70; resume and documentation-handoff source templates, generated workflows, focused tests, README.md, and AGENTS.md.
- TASK-66, TASK-66.4, TASK-69, TASK-61, and TASK-65; relevant workflow contracts and regression tests.
