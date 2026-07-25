---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-25 02:10'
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

User-facing init changes align target types, registry, defaults, Commander help, source templates, regenerated .opencode artifacts, test/init.test.ts, README, durable docs, and managed AGENTS guidance. Default targets are codegraph, backlog, tools, frontend, icculus, forbin, and scribe. CodeGraph is optional. Backlog is the only selected target with external command preflight. Generated workflows are sourced in src/features, retain managed ownership metadata, and do not overwrite unmanaged files.

## Forbin Safety Contracts

Forbin is single-task by default. forbin-loop is serial. A requested loop may start with uncommitted changes and preserves unrelated paths without reset, stash, clean, revert, overwrite, ownership claims, or implicit commits. Workers report exact changed paths. Stop when repository evidence shows a concrete overlap or conflict with the assigned task, or when verification, task or dependency state, scope, or required approval is unsafe or unresolved. The controller has no implementation, Backlog-write, commit, or push authority.

review-ready keeps the task In Progress as a serial barrier. repair=bounded is default, repair=ask requires approval, and repair=off forbids remediation. Eligible repair has a 12-pass task cap and a four-unresolved-pass-per-finding cap. It stops for no progress, regression, or owner decisions. The lifecycle is fresh remediate-task, independent re-review, then controller-authorized finalize-task.

## Bounded Split-Manifest Revision

A rejected v1 manifest is deterministically not-needed, eligible, or terminal. Child criteria are exclusive delegated ownership of parent criteria. Contributions belong in outcomes, dependencies, verification, and parent reconciliation, not duplicate cross-child criterion mappings. The sole eligible mechanical correction is meaning-preserving duplicate criterion-ID deduplication within one child.

Cross-child multiply-mapped criteria and invalid execution ordering are terminal without an explicit owner or canonical-order rule. Other non-allowlisted errors are terminal, as are child-count or invocation-usage limits, splitMode=off, excessive depth, semantic or unsafe ambiguity, scope expansion, owner decisions, and stale task, queue, or approval state. splitMode=ask remains approval-only after a valid correction. A correction never makes materialization automatic.

For one eligible rejected parent, the controller gives a fresh language-only split reviser the immutable rejected manifest, validator result, lineage, queue and dependency context, depth, usage, and attempt state. The exact OpenCode permission wildcard denies all tools, without exceptions. It returns only a replacement v1 manifest or a conservative terminal result. It cannot edit implementation or Backlog files, create or materialize tasks, mutate the queue, interview, commit, or push.

At most two revision attempts are allowed per parent. Re-read task, queue, and approval-bound state before dispatch and after return. Revalidate every replacement as a new exact envelope before normal authorization or approval presentation. Stop on exhaustion, exact or equivalent errors, no corrective progress, malformed or non-eligible replacements, or semantic, stale, unsafe, owner, threshold, disabled, or changed-state evidence. Approval boundaries, generated-task accounting, depth and child limits, parent reconciliation, and serial queue handling remain unchanged.

## Correction-Plus-Resume And Documentation Handoffs

Correction-plus-resume is a narrow same-conversation current-user authorization for one named corrective task and one fresh loop-controller dispatch. It binds an exact ordered original queue and effective review, split, and repair modes. The correction must be Done and its finalization evidence reread. Fresh entry validates the envelope and rereads requested roots, dependency closure, statuses, parent and child relationships, approval records, and options before reconstructing the queue. The first controller invocation consumes authorization regardless of outcome and creates no generic retry or restart authority.

Documentation impact is source-generated-sync, durable-doc-drift, durable-decision-drift, managed-agents-drift, or no-durable-drift. Source and generated work stays task-owned. Every review-ready result carries current documentation evidence, and remediation refreshes it before re-review. Only after review passes or a legitimate bypass exists does the loop controller enter documentation-required and automatically dispatch one bounded fresh Scribe without another permission prompt. Normal Forbin applies the same finalization gate. The immutable proposal is dispatched only after fresh task, dependency, review or finalization, and approval-record rereads. Scribe changes only named outputs, records only established facts or decisions, and cannot resolve owner decisions. After Scribe, reread affected durable outputs and finalization evidence. Dispatch finalize-task only when the unchanged finalization envelope still matches. Documentation never resumes implementation.

## Other Workflow Constraints

Scribe curates durable docs for compact, high-density, non-derivable value. Consolidate or prune before adding, cite rather than duplicate code-owned facts, and exclude task narration, generic advice, and exhaustive inventories. Direct UI checks are explicit opt-in only. After approved configuration and task-specific inputs, run non-mutating agent-browser compatibility diagnostics. Unsupported tooling blocks without repair. Passed results require validated outcome-linked evidence and verified cleanup. curate-tests is explicit approval-gated whole-suite curation. map-repo is the sole durable-context refresh. Repo maps and architecture docs are explicit-request-only. Model defaults live in .opencode/opencode.json; persistent changes require an OpenCode restart before affecting running sessions.

## Suggested Search Terms And Freshness

Search for concrete overlapping edit, changed paths, correction-plus-resume, split-manifest revision, revisionClassification, revisionEligible, exclusive delegated ownership, same-child duplicate criterion deduplication, cross-child multiply-mapped terminal, split reviser, replacement validation, splitMode=ask approval-only, documentation-required, review-ready documentation evidence, final-phase Scribe handoff, Direct UI Check Configuration, and map-repo.

## Evidence

- Current loop contract: src/features/forbin.ts, src/features/forbin-policy.ts, src/features/permissions.ts, src/program.ts, and src/features/agents.ts.
- Validator and regression coverage: src/commands/forbin-manifest.ts, src/commands/forbin-resume.ts, test/forbin-manifest.test.ts, and test/init.test.ts.
- Published contract: README.md, AGENTS.md, and regenerated .opencode agent templates.
