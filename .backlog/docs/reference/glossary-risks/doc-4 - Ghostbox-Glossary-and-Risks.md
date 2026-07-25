---
id: doc-4
title: Ghostbox Glossary and Risks
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-25 14:45'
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

- gb: shipped CLI built from src/main.ts into dist/main.js.
- gb init: initializes selected targets at a Git root. Default targets are codegraph, backlog, tools, frontend, icculus, forbin, and scribe.
- forbin: single-task-by-default Backlog execution orchestrator and the sole serial controller in requested loop mode. Loop mode accepts exactly three normalized current-user execution forms: /loop with its arguments; an unambiguous instruction to execute named tasks in loop mode; or a standalone ordered chain of valid Backlog task IDs joined by ->.
- Pre-queue boundary: TASK-72 trigger recognition, ordered-chain validation, entry authorization, and root-order normalization. It is non-recoverable: loop mode never retries interpretation, repairs a malformed chain, reorders explicit roots, or derives execution authority from ambiguity.
- Recovery disposition: exactly one outcome for every non-done loop transition: generation-keyed bounded automatic recovery, visible pause/resume, named-owner deferral, or terminal stop.
- Generation-keyed automatic recovery: side-effect-free or exactly bounded mechanical action tied to material input generation; unchanged input cannot repeat it or conceal oscillation/no progress.
- Concrete overlapping edit: repository evidence that an assigned task cannot proceed safely because its required change conflicts with another change. It is a terminal blocked condition for the current loop path.
- Changed paths: every path changed by direct work, declared delegates, launched tools, or Backlog commands that a loop worker must report before returning.
- Exclusive delegated ownership: every parent criterion is delegated to exactly one child. Cross-child contributions are represented through outcomes, dependencies, verification, and parent reconciliation, not duplicate criterion mappings.
- Revision eligibility: meaning-preserving duplicate criterion-ID deduplication within one child, or canonical execution-order correction only where dependencies plus children declaration order determine one scope-preserving acyclic order without unconstrained inversions. Eligibility never changes child scope.
- Terminal cross-child mapping: a criterion mapped to multiple children is terminal unless an explicit owner rule already exists.
- Terminal ordering defect: an ordering defect is terminal when canonical dependencies plus declaration order do not determine one scope-preserving acyclic correction, including cycles, unconstrained inversions, ownership ambiguity, stale or changed state, and expansion.
- Split reviser: fresh language-only worker receiving the exact rejected immutable manifest, validator result, lineage, queue and dependency context, depth, usage, and attempt state. It can return only a replacement v1 manifest or a conservative terminal result.
- Replacement revalidation: validation of a returned replacement as a new exact envelope before ordinary authorization or approval presentation. Validity alone does not materialize children or mutate the queue.
- Revision attempt budget: maximum two fresh revision attempts per parent. Exhaustion, exact or equivalent error, no corrective progress, stale state, or other terminal evidence stops the lifecycle.
- Disjoint subset repair: mixed review findings may automatically repair only an independently owned eligible subset whose paths, criteria, and focused verification are disjoint from every blocked finding. Blocked findings pause and prevent finalization; uncertain coupling blocks the whole batch.
- Identical-input helper retry: a pure deterministic read-only helper may retry once after transient invocation or malformed output only with byte-identical input and no intervening state change. Repeated, changed, or semantically invalid results stop visibly.
- Stale approval renewal: safe stale approval pauses for renewed exact approval without immediate downstream skips. Declined, changed, unsafe, or authority-missing approval blocks.
- review-ready: serial barrier that keeps the task In Progress through review and remediation. It carries current documentation evidence, refreshed after remediation, for the later finalization gate.
- Documentation-impact classification: source-generated-sync, durable-doc-drift, durable-decision-drift, managed-agents-drift, or no-durable-drift. A durable classification binds its effective generation: implementation state and verification, fresh task reread, dependency snapshot, and documentation baseline of named outputs; it is independent of controller identity and entry form.
- Fresh read-only reclassification: the single permitted final-phase response to stale or contradictory classification evidence for an unchanged effective generation. Matching evidence needs none; a second attempt for unchanged inputs is prohibited to prevent oscillation.
- Structured deferred obligation: aggregate, cross-task, or milestone-level durable drift assigned to a validated named parent, root, or milestone owner with exact outputs, classifications, evidence, and origin provenance. Same-output sibling obligations deduplicate without discarding origins.
- documentation-required: finalization transition entered only after passed review or a legitimate bypass and before finalize-task. It pauses the same task while fresh Scribe handles the unchanged bounded proposal. Implementation workers never return this status.
- Unchanged finalization envelope: reviewed or bypassed finalization evidence that must still match after Scribe rereads before finalize-task can run.
- Correction-plus-resume: exact same-conversation authorization for one corrective task and one same-root-session continuation of the unchanged original queue, with ordered original roots and effective modes. Its first loop-mode transition consumes authorization regardless of outcome and grants no generic restart or retry authority.
- Direct UI check: task- or user-requested explicit opt-in lifecycle. Configuration evidence never authorizes browser launch. Passed requires outcome-linked evidence and verified owned-resource cleanup.

## Risk Register

### Shared Worktree And Controller Authority

Existing or concurrent changes can be mistaken for assigned task output. Broad ownership claims can authorize overwriting another change. Destructive Git operations can erase unrelated work.

Mitigation: requested loops allow existing uncommitted changes but preserve unrelated paths. Workers report exact changed paths. Stop on concrete overlap or conflict rather than inferring authorship. No controller or worker gains reset, stash, clean, revert, overwrite, commit, push, history-rewrite, or implicit-checkpoint authority from the loop contract.

### Recovery, Split-Manifest Ownership, Ordering, And Retry Authority

Treating any non-done state as permission for invisible retries, semantic ownership changes, contribution changes, dependency-order changes, scope changes, or acceptance-criterion changes would hide autonomous planning. Cross-child multiply mappings cannot be fixed by deleting one mapping without an explicit owner. Canonical ordering can be mistaken for authority when no unique scope-preserving acyclic order exists. A coupled review batch can be partially repaired unsafely, and helper retries can turn malformed or changing results into an unbounded loop.

Mitigation: assign every non-done transition exactly one bounded recovery, pause/resume, named-owner deferral, or terminal-stop disposition. Key automatic action to material input generation and stop unchanged-input repetition. Permit only same-child duplicate-ID deduplication and the uniquely determined canonical order from dependencies plus children declaration order; cycles, unconstrained inversions, ambiguity, ownership uncertainty, stale/changed state, and expansion remain terminal. Keep malformed, non-allowlisted, threshold, disabled, excessive-depth, semantic, unsafe, scope-expanding, owner-gated, stale, and changed-state evidence terminal. A mixed batch repairs only a paths/criteria/focused-verification-disjoint eligible subset; blocked findings stay paused and prevent finalization, while uncertain coupling blocks all repair. A pure deterministic read-only helper gets one byte-identical retry with no intervening state change. splitMode=ask stays approval-only. Send the exact rejected immutable envelope only to a fresh language-only reviser with no tool permissions. Reread task, queue, and approvals before dispatch and after return. Cap revision attempts at two, stop on equivalent failures or no progress, and revalidate a replacement before normal authorization or materialization.

### Approval, Pre-Queue, And Hard-Stop Boundaries

Stale approval can be misread as authority to skip downstream work, and trigger ambiguity or an invalid root chain can be misread as authority to enter or reorder the queue. Recovery can weaken established safety stops.

Mitigation: safe stale approval pauses for renewed exact approval; declined, changed, unsafe, or missing authority blocks. TASK-72 trigger, chain, authorization, and explicit-root boundaries are never retried or repaired. Retain terminal stops for concrete overlap, destructive or unsafe work, failed required verification, unsatisfied dependencies, unresolved owner decisions, ambiguous scope, required incompatible UI tooling, partial or mismatched Backlog writes, exhausted budgets, and unavailable ownership.

### Generation-Bound Documentation Authority

Stale documentation evidence can route obsolete work, repeatedly reclassify unchanged state, or make classification depend on a retired controller or entry form. Deferral can strand aggregate obligations, silently discard sibling provenance, or let a child defer documentation it must complete. Documentation-only edits can be mistaken for implementation changes, or implementation-meaning changes can incorrectly retain a passed review.

Mitigation: bind every classification and proposal to implementation state and verification, a fresh task reread, dependency snapshot, and named-output documentation baseline. Material changes supersede prior evidence without altering its audit record. At the final-phase gate, permit one fresh read-only reclassification only for stale or contradictory evidence; unchanged inputs cannot retry. Defer only aggregate, cross-task, or milestone drift through a structured obligation to a validated parent, root, or milestone owner; parent/root lineage or queue membership and milestone metadata are reread, same-output siblings deduplicate with provenance, and failed validation blocks. Acceptance-criterion, downstream-needed, established prerequisite-decision, and execution-critical managed AGENTS.md guidance remain task-local. Parent or root finalization must consume, discharge, or safely route inherited obligations; orphaned, ambiguous, broadened, unsafe, owner-decision-dependent, or exhausted-Scribe obligations block. Reclassification and bounded documentation-only Scribe updates retain passed implementation review; product, source, generated-artifact, test, acceptance-meaning, or verification changes invalidate it and require fresh review.

### Remediation, Resume, And Documentation Scope

Review remediation can broaden scope or self-certify. A correction request can be misread as generic loop restart authority. Scribe delegation can be misread as authority to make unresolved decisions, broaden outputs, document pre-review state, or accumulate derivable and low-value prose.

Mitigation: review-ready remains a serial barrier. Bounded remediation has fixed budgets, owner gates, fresh workers, independent re-review, and only disjoint-subset recovery. Correction-plus-resume binds one corrective task, exact ordered roots and modes, finalization rereads, and a first loop-mode-transition consumption rule for a same-root-session continuation. Workers carry and refresh documentation evidence but never invoke Scribe or return documentation-required. Only a passed review or legitimate bypass opens the bounded permission-free handoff before finalize-task. Scribe changes only named outputs, records only decisions already established outside Scribe, blocks unresolved owner choices, curates for compact non-derivable value, and returns reread evidence. Finalize only when the same finalization envelope still matches the reread evidence. Documentation never resumes implementation.

### Direct UI And Generated-Workflow Drift

Visible UI relevance, stored configuration, or generated artifacts can be mistaken for direct-check authority or source of truth.

Mitigation: direct UI checks remain explicit opt-in and blocked on incomplete approval or tooling. Source templates, generated workflows, tests, README, compact guidance, and durable docs must be deliberately synchronized. Unmanaged generated files are never overwritten.

## Suggested Search Terms And Freshness

Search for recovery disposition, generation-keyed recovery, unchanged-input defense, helper retry, stale approval renewal, canonical order correction, disjoint subset repair, concrete overlapping edit, changed paths, correction-plus-resume, split-manifest revision, revisionClassification, revisionEligible, exclusive delegated ownership, same-child duplicate criterion deduplication, cross-child multiply-mapped terminal, split reviser, replacement validation, splitMode=ask approval-only, documentation generation, fresh read-only reclassification, structured deferred obligation, review preservation, documentation-required, durable documentation density, Direct UI Check Configuration, and worker scope.

## Evidence

- Current loop contract: src/features/forbin.ts, src/features/forbin-policy.ts, src/features/permissions.ts, src/program.ts, and src/features/agents.ts.
- Validator and regression coverage: src/commands/forbin-manifest.ts, src/commands/forbin-remediation.ts, src/commands/forbin-resume.ts, test/forbin-manifest.test.ts, test/forbin-recovery.test.ts, and test/init.test.ts.
- Published contract: README.md, AGENTS.md, and regenerated .opencode agent templates.
