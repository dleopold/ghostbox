---
id: doc-4
title: Ghostbox Glossary and Risks
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-26 05:41'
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
- Split-lifecycle evaluator: the pure gb loop evaluate-split-lifecycle gate that reports a current action, relevant-state digests, write-authorization consumption, deterministic child provenance, and machine-readable issues. It is not a source of Backlog I/O, semantic interpretation, approval, or write authority.
- Relevant-state digest: canonical digest of only the split parent, lineage, prerequisites, generated children, and downstream dependency barriers. It deliberately excludes unrelated active tasks; a changed relevant digest is stale and fail-closed.
- Split issue disposition: one explicit classification on every lifecycle issue: controller-fixable, split-reviser-fixable, owner-required, or terminal. A code without exactly one disposition cannot authorize recovery.
- Write-boundary consumption: materialization authorization is consumed only when the write boundary is crossed. Pre-write failures leave it available; partial, conflicting, and mismatched writes remain terminal and cannot be automatically retried.
- Child provenance: deterministic identity derived from a manifest child and its lineage. An exact completed generated-child set may be inspected for known-state continuation without duplication; absent or mismatched provenance is terminal.
- Canonical materialization bundle: a versioned canonical byte record containing the complete lifecycle input, validator result, authorization, attempt, provenance, and expected result; a worker consumes it without semantic reconstruction.
- Opaque materialization receipt: the strict six-field identifier and digest binding for one canonical materialization bundle; it is the only materialization transport given to a worker.
- Canonical remediation bundle: private canonical bytes that bind the exact remediation evaluator input and result, task and attempt identity, authorization evidence, and derived plan. The controller prepares and retains it; a worker cannot reconstruct or replace its semantics from prompt text.
- Opaque remediation receipt: the compact identity- and digest-bound transport for one retained remediation bundle. It is the only remediation evidence carried to a remediate-task worker.
- Receipt evaluation: gb loop evaluate-remediation-bundle verifies private ownership, identity, digests, and freshly derived evidence before returning the complete machine-consumed remediation plan; cleanup may remove only the verified bundle after controller acknowledgement.
- Receipt-only recovery: one unchanged no-write recovery may resend only the same retained receipt. It cannot construct a replacement receipt, reconstruct bundle semantics, renew authorization, or cross the write boundary.
- Fixed private bundle storage: canonical bundles exist only beneath /tmp/opencode/ghostbox/forbin-handoffs, whose directory-fd-anchored, symlink-free traversal and operations require current-user-owned private storage and artifact identity checks.
- Generation-keyed automatic recovery: side-effect-free or exactly bounded mechanical action tied to material input generation; unchanged input cannot repeat it or conceal oscillation/no progress.
- Event-derived remediation history: version 2 derives completed passes, immediately prior keys, transition-local resolutions, novelty streak, and per-finding budgets from ordered canonical review finding-key snapshots. A key cannot reappear after absence, and no review may follow an empty passed snapshot.
- Pre-write controller correction: the sole legacy version 1 correction is one controller-visible retry for a cumulative-resolution envelope defect. It requires older canonical provenance for every dropped key, exact final-snapshot agreement with immediately prior keys, unchanged state digests, no write boundary, and unconsumed authorization; it never authorizes semantic reinterpretation.
- Typed digest-bound no-write assembly recovery: one visible fresh-worker redispatch may restore an omitted available handoff record only when typed handoff.transport-omission evidence binds its canonical ID/digest and matching baseline/current task, dependency, repository, approval, and generation digests, with no observed writes, writeBoundary: not-reached, and unconsumed authorization. It may normalize generic blocked or handoff-assembly-no-write, but never prose alone.
- No-write assembly retry: the bounded redispatch resulting from qualified typed digest-bound recovery. Missing records, repeated assembly failure, partial or unknown writes, changed state, stale approval, semantic or owner uncertainty, or unsafe scope remain terminal.
- Canonical handoff custody: controller retention and pre-dispatch validation of the complete role-appropriate review or bypass result, immutable documentation proposal, generation evidence, and task/dependency snapshot. Remediation bundle semantics remain in retained canonical bytes rather than worker prompts.
- Concrete overlapping edit: repository evidence that an assigned task cannot proceed safely because its required change conflicts with another change. It is a terminal blocked condition for the current loop path.
- Changed paths: every path changed by direct work, declared delegates, launched tools, or Backlog commands that a loop worker must report before returning.
- Exclusive delegated ownership: every parent criterion is delegated to exactly one child. Cross-child contributions are represented through outcomes, dependencies, verification, and parent reconciliation, not duplicate criterion mappings.
- Revision eligibility: meaning-preserving duplicate criterion-ID deduplication within one child, or canonical execution-order correction only where dependencies plus children declaration order determine one scope-preserving acyclic order without unconstrained inversions. A parent-entry correction is eligible only when executionOrder contains every child exactly once plus the exact immediate parent once and no other entry: remove only that parent when the child order is dependency-safe; otherwise use only the existing canonical child-order policy. Every correction retains every child exactly once and preserves the valid parent fan-in in resultingQueue. Eligibility never changes child scope.
- Terminal cross-child mapping: a criterion mapped to multiple children is terminal unless an explicit owner rule already exists.
- Terminal ordering defect: incomplete, duplicate, unknown, wrong-lineage, cyclic, or ambiguous parent-entry shapes are terminal; so are corrections that would introduce unconstrained inversions or expand scope. Exact immediate-parent removal is not incomplete ordering, but it remains gated by fresh validation and the ordinary authorization, budget, materialization, and queue-recomputation path.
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
- Correction-plus-resume: exact same-conversation authorization for one corrective task and one same-root-session continuation of the unchanged original queue, with ordered original roots and effective modes. Its first loop-mode transition consumes authorization regardless of outcome and grants no generic restart authority.
- Direct UI check: task- or user-requested explicit opt-in lifecycle. Configuration evidence never authorizes browser launch. Passed requires outcome-linked evidence and verified owned-resource cleanup.

## Risk Register

### Shared Worktree And Controller Authority

Existing or concurrent changes can be mistaken for assigned task output. Broad ownership claims can authorize overwriting another change. Destructive Git operations can erase unrelated work.

Mitigation: requested loops allow existing uncommitted changes but preserve unrelated paths. Workers report exact changed paths. Stop on concrete overlap or conflict rather than inferring authorship. No controller or worker gains reset, stash, clean, revert, overwrite, commit, push, history-rewrite, or implicit-checkpoint authority from the loop contract.

### Recovery, Remediation, Split-Manifest Ownership, Ordering, And Retry Authority

Treating any non-done state as permission for invisible retries, semantic ownership changes, contribution changes, dependency-order changes, scope changes, or acceptance-criterion changes would hide autonomous planning. A controller could also mistake an incomplete handoff envelope or misleading remediation chronology for semantic evidence and permanently stop a no-write task.

Mitigation: assign every non-done transition exactly one bounded recovery, pause/resume, named-owner deferral, or terminal-stop disposition. Key automatic action to material input generation and stop unchanged-input repetition. Event-derived remediation history uses ordered canonical snapshots, transition-local resolutions, and per-finding budgets; reappearing keys and reviews after an empty passed snapshot fail closed. The one legacy cumulative-resolution correction is pre-write, provenance-gated, mechanically determined, and limited to one reevaluation: older canonical provenance must support every removed key and its final snapshot must exactly match the immediately prior key set. Typed handoff.transport-omission evidence may normalize a generic blocked or handoff-assembly-no-write result only with exact canonical record and baseline/current state digests, writeBoundary: not-reached, no observed writes, and unconsumed authorization. One visible redispatch restores an available record, never semantics. Split evaluation uses only parent, lineage, prerequisites, generated children, and downstream barriers for freshness, not unrelated active tasks. At most one unchanged pre-write transport/snapshot repair is allowed; it is not a retry after the write boundary. Consume write authority only at that boundary. Provenance permits only exact known-state continuation, never duplicate creation. Stale or missing evidence, ambiguity, unsafe or scope-expanded evidence, owner decisions, partial/conflicting/mismatched or unknown writes, repeated or equivalent failures, no progress, regression, and exhausted repair or revision budgets remain non-healable stops. Split safeguards remain unchanged: only same-child duplicate-ID deduplication and uniquely determined canonical order are revision-eligible. An execution order with every child once plus its exact immediate parent once may remove only that parent when dependency-safe, retaining the parent in resultingQueue; dependency-invalid child order uses only existing canonical policy and then fresh validation and ordinary gates. Incomplete, duplicate, unknown, wrong-lineage, cyclic, ambiguous, stale/changed, threshold, unsafe, or scope-expanding cases remain terminal. A mixed batch repairs only a paths/criteria/focused-verification-disjoint eligible subset; blocked findings stay paused and prevent finalization, while uncertain coupling blocks all repair.

Machine-bound remediation and materialization transport are separate hard-stop boundaries. Remediation preparation retains exact evaluator input/result, task/attempt identity, authorization, and derived plan as private canonical bytes; workers receive only opaque receipts, and receipt evaluation freshly verifies ownership, identity, digest, and derived evidence before returning the full plan. Cleanup is acknowledgement-gated and verifies the retained receipt before removal. Directory-fd anchored fixed private storage prevents arbitrary-path transport and symlink substitution. One unchanged no-write recovery may resend only the same retained receipt; prompt reconstruction, replacement bundles, malformed, missing, symlinked, non-private, stale, mismatched, tampered, write-crossed, repeated, semantic, owner, and unsafe cases are terminal.

### Approval, Pre-Queue, And Hard-Stop Boundaries

Stale approval can be misread as authority to skip downstream work, and trigger ambiguity or an invalid root chain can be misread as authority to enter or reorder the queue. Recovery can weaken established safety stops.

Mitigation: safe stale approval pauses for renewed exact approval; declined, changed, unsafe, or missing authority blocks. TASK-72 trigger, chain, authorization, and explicit-root boundaries are never retried or repaired. Retain terminal stops for concrete overlap, destructive or unsafe work, failed required verification, unsatisfied dependencies, unresolved owner decisions, ambiguous scope, required incompatible UI tooling, partial or mismatched Backlog writes, exhausted budgets, and unavailable ownership.

### Generation-Bound Documentation Authority

Stale documentation evidence can route obsolete work, repeatedly reclassify unchanged state, or make classification depend on a retired controller or entry form. Documentation-only edits can be mistaken for implementation changes, or implementation-meaning changes can incorrectly retain a passed review.

Mitigation: bind every classification and proposal to implementation state and verification, a fresh task reread, dependency snapshot, and named-output documentation baseline. Material changes supersede prior evidence without altering its audit record. Documentation-only proposal correction and bounded Scribe updates retain passed implementation review only when source, generated artifacts, tests, acceptance meaning, and verification are unchanged; any such change requires fresh review. Defer only aggregate, cross-task, or milestone drift to a validated owner; acceptance-criterion and downstream-needed documentation remain task-local.

### Remediation, Resume, And Documentation Scope

Review remediation can broaden scope or self-certify. A correction request can be misread as generic loop restart authority. Scribe delegation can be misread as authority to make unresolved decisions, broaden outputs, document pre-review state, or accumulate derivable and low-value prose.

Mitigation: review-ready remains a serial barrier. Bounded remediation has fixed budgets, owner gates, fresh workers, independent re-review, and only disjoint-subset recovery. The sole controller correction repairs an evidence-proven pre-write envelope defect once; it does not retry a failed remediation or convert safety/liveness ambiguity into progress. Correction-plus-resume binds one corrective task, exact ordered roots and modes, finalization rereads, and a first loop-mode-transition consumption rule for a same-root-session continuation. Workers carry and refresh documentation evidence but never invoke Scribe or return documentation-required. Only a passed review or legitimate bypass opens the bounded permission-free handoff before finalize-task. Scribe changes only named outputs, records only decisions already established outside Scribe, blocks unresolved owner choices, curates for compact non-derivable value, and returns reread evidence. Finalize only when the same finalization envelope still matches the reread evidence. Documentation never resumes implementation.

### Direct UI And Generated-Workflow Drift

Visible UI relevance, stored configuration, or generated artifacts can be mistaken for direct-check authority or source of truth.

Mitigation: direct UI checks remain explicit opt-in and blocked on incomplete approval or tooling. Source templates, generated workflows, tests, README, compact guidance, and durable docs must be deliberately synchronized. Unmanaged generated files are never overwritten.

## Suggested Search Terms And Freshness

Search for remediation bundle, remediation receipt, evaluate-remediation-bundle, receipt-only recovery, private bundle storage, machine-bound transport, split lifecycle evaluator, relevant-state digest, controller-fixable, split-reviser-fixable, owner-required, write-boundary consumption, child provenance, no-write assembly retry, canonical handoff custody, unchanged-state reread, helper retry, stale approval renewal, canonical order correction, disjoint subset repair, concrete overlapping edit, changed paths, correction-plus-resume, split-manifest revision, revisionClassification, revisionEligible, exclusive delegated ownership, documentation generation, fresh read-only reclassification, structured deferred obligation, review preservation, documentation-required, durable documentation density, Direct UI Check Configuration, and worker scope.

## Evidence

- Current loop contract: src/features/forbin.ts, src/features/forbin-policy.ts, src/features/permissions.ts, src/program.ts, and src/features/agents.ts.
- Remediation receipt lifecycle: src/commands/forbin-private-bundle-store.ts and src/commands/forbin-remediation-bundle.ts.
- Remediation and recovery coverage: test/forbin-remediation-bundle.test.ts, test/forbin-recovery.test.ts, and test/forbin-remediation.test.ts.
- Split lifecycle evaluator, validator, and materialization bundle transport: src/commands/forbin-split-lifecycle.ts, src/commands/forbin-manifest.ts, and src/commands/forbin-materialization-bundle.ts.
- Validator and regression coverage: test/forbin-split-lifecycle.test.ts, test/forbin-manifest.test.ts, test/forbin-recovery.test.ts, test/forbin-materialization-bundle.test.ts, and test/init.test.ts.
- Published contract: README.md, AGENTS.md, and regenerated .opencode agent templates.
