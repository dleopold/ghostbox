---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-25 22:50'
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
  - shared-worktree
---
## Development Commands

Use pnpm with pnpm 9.15.9 and Node >=20. Normal verification is pnpm check, pnpm typecheck, and pnpm test. Run pnpm build for CLI, build, emitted-package, or default-init changes. Biome owns lint and formatting with tab indentation.

## Init Target Contract

User-facing init changes align target types, registry, defaults, Commander help, source templates, regenerated .opencode artifacts, test/init.test.ts, README, durable docs, and root AGENTS.md guidance. Default targets are codegraph, backlog, tools, frontend, icculus, forbin, and scribe. CodeGraph is optional. Backlog is the only selected target with external command preflight. Generated workflows are sourced in src/features, retain managed ownership metadata, and do not overwrite unmanaged files.

## Forbin Safety Contracts

Forbin is single-task by default. In requested loop mode, primary Forbin is the sole serial controller. Loop mode accepts exactly three normalized current-user execution forms: /loop with its arguments; an unambiguous instruction to execute named tasks in loop mode; or a standalone ordered chain of valid Backlog task IDs joined by ->, including dotted subtasks. Each accepted form becomes one explicit authorization and queue envelope before work. TASK-72 trigger recognition, chain validation, entry authorization, and root-order normalization are pre-queue boundaries: they are never retried, repaired, or reinterpreted. A requested loop may start with uncommitted changes and preserves unrelated paths without reset, stash, clean, revert, overwrite, ownership claims, or implicit commits. Workers report exact changed paths. The controller has no implementation, Backlog-write, commit, or push authority.

Every non-done transition has one disposition: generation-keyed bounded automatic recovery; visible pause/resume; named-owner deferral; or terminal stop. Automatic work is side-effect-free or exactly bounded, cannot repeat on unchanged material input, and exposes cause, attempts, and downstream effects. Pure deterministic read-only helpers may retry once only with byte-identical input and no intervening state change; repeated, changed, malformed, or semantically invalid results stop visibly. Safe stale approval pauses for renewed exact approval without immediate downstream skips; declined, changed, unsafe, or authority-missing approval blocks. Retained hard stops include concrete worktree overlap, destructive or unsafe operations, failed required verification, unsatisfied dependencies, unresolved owner decisions, ambiguous or expanded scope, incompatible required UI tooling, partial or mismatched Backlog writes, exhausted budgets, and unavailable ownership.

Implementation review and final-phase documentation-proposal validation are distinct lifecycle stages. Before every worker or Scribe dispatch, the controller must validate a complete, current, canonical handoff containing the applicable remediation envelope and evaluator action, review or bypass result, immutable documentation proposal, generation evidence, and task/dependency snapshot. Omitted, malformed, mismatched, stale, or broadened records fail before launch or authorization consumption. A documentation-only proposal correction preserves passed implementation review only when source, generated artifacts, tests, acceptance meaning, and verification are unchanged. After a fail-closed worker response, exactly one visible fresh-worker redispatch may repair only an incomplete controller transport assembly, and only when no writes or state changes occurred and each canonical record plus task, dependency, and repository state is reread unchanged. The controller may restore an omitted available record but never reconstruct semantics. Missing canonical records, repeated assembly failure, partial writes, changed state, stale approval, semantic or ownership uncertainty, and unsafe scope remain blocking or terminal.

review-ready keeps the task In Progress as a serial barrier. repair=bounded is default, repair=ask requires approval, and repair=off forbids remediation. Eligible repair has a 12-pass task cap and a four-unresolved-pass-per-finding cap. A mixed review batch may repair only an independently owned eligible subset whose paths, criteria, and focused verification are disjoint from every blocked finding; uncertain coupling stays whole-batch blocked, and blocked findings remain paused and prevent finalization. The lifecycle is fresh remediate-task, independent re-review, then controller-authorized finalize-task.

## Bounded Split Lifecycle And Manifest Revision

The gb loop evaluate-split-lifecycle helper is a pure, read-only gate. Every lifecycle issue has a machine-readable code and exactly one disposition: controller-fixable, split-reviser-fixable, owner-required, or terminal. Its relevant-state digest contains only the parent, lineage, prerequisites, generated children, and downstream dependency barriers; unrelated active tasks are intentionally excluded. A changed relevant digest is fail-closed. When that digest is unchanged and no write occurred, the controller may make exactly one deterministic repair of an omitted transport or snapshot field; repeated, written, semantic, ownership, unsafe, or ambiguous preflights stop rather than depending on worker-selected wording.

A materialization attempt consumes authorization only at the write boundary. Pre-write failures leave it unconsumed; partial, conflicting, or mismatched writes are never retried. Deterministic per-child provenance binds a manifest child and its lineage, so an exact known generated-child set after a completed boundary can be inspected and continued without duplicate creation; missing or mismatched provenance stops. A revision worker receives the exact rejected manifest and disposition-bearing validator evidence, has the bounded per-parent budget, and every replacement is revalidated as a new envelope. Equivalent failure, no progress, stale relevant state, scope expansion, ambiguity, unsafe evidence, owner decisions, and exhaustion remain terminal or blocking.

Machine-bound materialization uses gb loop prepare-materialization to store canonical private bytes at the fixed allowlisted /tmp/opencode/ghostbox/forbin-handoffs root. The worker receives only the strict six-field opaque receipt; gb loop evaluate-materialization derives exact helper input/result evidence and the plan from the retained bytes. Only the same retained receipt may recover once with unchanged no-write evidence; malformed, missing, symlinked, non-private, identity- or digest-mismatched, derived-evidence, or write-boundary evidence remains fail-closed. Cleanup follows the acknowledged result and required rereads.

A rejected v1 manifest is deterministically not-needed, eligible, or terminal. Child criteria are exclusive delegated ownership of parent criteria. Contributions belong in outcomes, dependencies, verification, and parent reconciliation, not duplicate cross-child criterion mappings. Meaning-preserving duplicate criterion-ID deduplication within one child is eligible. An execution-order defect is eligible only when dependencies and children declaration order determine one scope-preserving acyclic canonical order; the correction may not alter the child set or introduce unconstrained inversions. The narrow immediate-parent shape is eligible only when executionOrder contains every declared child exactly once plus the exact immediate parent exactly once and no other entry: retain a dependency-safe child order while removing only the parent. If that child order is dependency-invalid, correction remains limited to the existing canonical child-order policy. Every correction retains every child exactly once and preserves the valid parent fan-in in resultingQueue. Cross-child multiply-mapped criteria, incomplete or ambiguous ordering, cycles, wrong lineage, stale or changed state, and scope expansion remain terminal.

Other non-allowlisted errors are terminal, as are child-count or invocation-usage limits, splitMode=off, excessive depth, semantic or unsafe ambiguity, owner decisions, and stale task, queue, or approval state. splitMode=ask remains approval-only after a valid correction. A correction never makes materialization automatic.

For one eligible rejected parent, the controller gives a fresh language-only split reviser the immutable rejected manifest, validator result, lineage, queue and dependency context, depth, usage, and attempt state. The exact OpenCode permission wildcard denies all tools, without exceptions. It returns only a replacement v1 manifest or a conservative terminal result. It cannot edit implementation or Backlog files, create or materialize tasks, mutate the queue, interview, commit, or push.

At most two revision attempts are allowed per parent. Re-read task, queue, and approval-bound state before dispatch and after return. Revalidate every replacement as a new exact envelope before normal authorization or approval presentation. A freshly corrected envelope must pass the existing authorization, generated-task accounting, materialization, and queue-recomputation gates. Stop on exhaustion, exact or equivalent errors, no corrective progress, malformed or non-eligible replacements, or semantic, stale, unsafe, owner, threshold, disabled, or changed-state evidence. Approval boundaries, generated-task accounting, depth and child limits, parent reconciliation, and serial queue handling remain unchanged.

## Correction-Plus-Resume And Documentation Handoffs

Correction-plus-resume is a narrow same-conversation current-user authorization for one named corrective task and one same-root-session continuation of the unchanged original queue. It binds an exact ordered original queue and effective review, split, and repair modes. The correction must be Done and its finalization evidence reread. Before the same-session continuation, validate the unchanged envelope and reread requested roots, dependency closure, statuses, parent and child relationships, approval records, and options before reconstructing the queue. The first loop-mode transition consumes authorization regardless of outcome and creates no generic retry or restart authority; it never spawns or impersonates a separate controller.

Documentation impact is source-generated-sync, durable-doc-drift, durable-decision-drift, managed-agents-drift, or no-durable-drift. Source and generated work stays task-owned. Each classification and final-phase documentation-required proposal binds the latest effective generation: implementation state (changed paths and focused verification), a fresh task reread, the dependency snapshot, and the documentation baseline for every named output. It is independent of controller identity, agent name, command spelling, and entry form; entry metadata is provenance only. A material change supersedes prior classification and proposal without mutating its audit record.

At the final-phase gate, rereads compare carried evidence with the current generation. Matching evidence proceeds; stale or contradictory evidence gets at most one fresh read-only reclassification for that unchanged generation. Clean evidence then proceeds, while ambiguous, owner-decision-dependent, unsafe, or still-contradictory evidence blocks. An unchanged generation cannot be repeatedly classified or oscillate.

Only aggregate, cross-task, or milestone-level drift may defer through a structured obligation naming exact outputs, classifications, evidence, origin, and a parent, root, or milestone owner. Validate a parent or root against queue or lineage and a milestone against fresh metadata rereads. Deduplicate sibling obligations for one output while retaining all origin provenance. Acceptance-criterion documentation, downstream-needed guidance, established prerequisite decisions, and execution-critical AGENTS.md corrections needed for subsequent execution remain task-local and non-deferrable. A parent or root must consume, discharge with fresh evidence, or route every inherited obligation; orphaned, invalid, ambiguous, broadened, unsafe, owner-decision-dependent, or exhausted-Scribe obligations block finalization.

Only after passed review or a legitimate bypass does the final-phase gate route one exact bounded Scribe handoff; no-durable-drift proceeds to finalization. Documentation reclassification and bounded documentation-only Scribe updates preserve a passed implementation review. Any product, source, generated artifact, test, acceptance-meaning, or verification change invalidates relevant review evidence and requires fresh review. Scribe changes only named outputs, records only established facts or decisions, and cannot resolve owner decisions. After Scribe, reread affected durable outputs and finalization evidence. Dispatch finalize-task only when the unchanged finalization envelope still matches. Documentation never resumes implementation.

## Other Workflow Constraints

Scribe curates durable docs for compact, high-density, non-derivable value. Consolidate or prune before adding, cite rather than duplicate code-owned facts, and exclude task narration, generic advice, and exhaustive inventories. Direct UI checks are explicit opt-in only. After approved configuration and task-specific inputs, run non-mutating agent-browser compatibility diagnostics. Unsupported tooling blocks without repair. Passed results require validated outcome-linked evidence and verified cleanup. curate-tests is explicit approval-gated whole-suite curation. map-repo is the sole durable-context refresh. Repo maps and architecture docs are explicit-request-only. Model defaults live in .opencode/opencode.json; persistent changes require an OpenCode restart before affecting running sessions.

## Suggested Search Terms And Freshness

Search for concrete overlapping edit, changed paths, bounded recovery disposition, no-write assembly retry, canonical handoff custody, unchanged-state reread, helper retry, stale approval renewal, split lifecycle evaluator, relevant-state digest, controller-fixable, split-reviser-fixable, write-boundary consumption, child provenance, split-manifest revision, canonical order correction, disjoint subset repair, exclusive delegated ownership, same-child duplicate criterion deduplication, cross-child multiply-mapped terminal, split reviser, replacement validation, splitMode=ask approval-only, documentation generation, fresh read-only reclassification, structured deferred obligation, review preservation, documentation-required, Direct UI Check Configuration, and map-repo.

## Evidence

- Current loop contract: src/features/forbin.ts, src/features/forbin-policy.ts, src/features/permissions.ts, src/program.ts, and src/features/agents.ts.
- Split lifecycle evaluator and validator: src/commands/forbin-split-lifecycle.ts and src/commands/forbin-manifest.ts.
- Validator and regression coverage: src/commands/forbin-remediation.ts, src/commands/forbin-resume.ts, test/forbin-split-lifecycle.test.ts, test/forbin-manifest.test.ts, test/forbin-recovery.test.ts, and test/init.test.ts.
- Published contract: README.md, AGENTS.md, and regenerated .opencode agent templates.
