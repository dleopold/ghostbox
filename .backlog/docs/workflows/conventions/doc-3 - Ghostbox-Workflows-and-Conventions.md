---
id: doc-3
title: Ghostbox Workflows and Conventions
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-23 23:36'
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

Use pnpm with pnpm 9.15.9 and Node >=20. Run source CLI commands with pnpm dev --. Normal verification is pnpm check, pnpm typecheck, and pnpm test; run pnpm build for CLI, build, emitted-package, or default-init changes. Biome owns lint and formatting with tab indentation.

## Init Target Contract

User-facing init changes require aligned target types, registry, defaults, Commander help, source templates, regenerated .opencode artifacts, test/init.test.ts, README, durable docs, and managed AGENTS guidance. Default targets are codegraph, backlog, tools, frontend, icculus, forbin, and scribe. CodeGraph is optional; Backlog is the only selected target with external command preflight. Generated workflows are sourced in src/features, must retain managed ownership metadata, and must not overwrite unmanaged files.

## Forbin Safety Contracts

Forbin is single-task by default; /forbin-loop is serial and uses deterministic read-only worktree, remediation, manifest, and resume evaluators. Do not replace those evaluators with manual Git, filename, diff, eligibility, authorization, or causation reasoning. Accepted-state tokens distinguish task-owned from preserved-external provenance. Later unowned control-plane or prior-task drift blocks, while Backlog-only drift requires semantic rereads before adoption. Worktree attribution never proves causation, semantic relevance, complete coverage, race-free locking, or authority to alter Git history.

review-ready keeps the task In Progress as a serial barrier. repair=bounded is default, repair=ask requires approval, and repair=off forbids remediation. Eligible repair has a 12-pass task cap and a four-unresolved-pass-per-finding cap; it stops for no progress, regression, or owner decisions. The lifecycle is fresh remediate-task, independent re-review, then controller-authorized finalize-task.

## Bounded Split-Manifest Revision

A rejected v1 manifest is deterministically not-needed, eligible, or terminal. Child criteria are exclusive delegated ownership of parent criteria. Contributions belong in outcomes, dependencies, verification, and parent reconciliation, not duplicate cross-child criterion mappings. The sole eligible mechanical correction is meaning-preserving duplicate criterion-ID deduplication within one child, with no revision blockers.

Cross-child multiply-mapped criteria are terminal without an explicit owner signal. Incomplete or dependency-invalid execution order is terminal without an explicit canonical order. V1 does not let a reviser choose missing ownership or ordering rules. Malformed-envelope and all other non-allowlisted errors are terminal, as are child-count or invocation-usage limits, splitMode=off, excessive depth, semantic or unsafe ambiguity, scope expansion, owner decisions, stale task or queue state, and worktree uncertainty. splitMode=ask remains approval-only after any valid correction; a correction never makes materialization automatic.

For one eligible rejected parent, the controller provides a fresh language-only split reviser the immutable rejected manifest, validator result, lineage, queue context, depth, invocation usage, accepted worktree evidence, and attempt state. The exact OpenCode permission wildcard is "*": deny with no exceptions. This is a declared language-only permission contract, not a containment guarantee. The reviser can return only a replacement v1 manifest or a conservative terminal result; it cannot edit implementation or Backlog files, create or materialize tasks, mutate the queue, interview, commit, or push.

At most two revision attempts are allowed per parent. Reread task, queue, approval-bound state, and worktree evidence before dispatch and after return. Revalidate every replacement as a new exact envelope before normal authorization or approval presentation. Stop on exhaustion, exact or equivalent errors, no corrective progress, malformed or non-eligible replacements, or semantic, stale, unsafe, owner, threshold, disabled, or changed-state evidence. Valid replacements use the normal authorization and materialization path; approval boundaries, generated-task accounting, depth and child limits, parent reconciliation, and serial queue handling remain unchanged. Reports expose disposition, validator errors, attempt and limit, fresh-worker transition, replacement validation, generated-task usage, and queue or dependency consequence without scratch reasoning.

## Correction-Plus-Resume And Documentation Handoffs

Correction-plus-resume is a narrow same-conversation current-user authorization for one named corrective task and one fresh loop-controller dispatch. It binds an exact ordered original queue and effective review, split, and repair modes. The first controller invocation consumes authorization regardless of outcome and creates no generic retry or restart authority. Resume requires a final accepted worktree token, fresh task and dependency rereads, exact structural validation, semantic validation, and worktree reevaluation.

Documentation impact is source-generated-sync, durable-doc-drift, durable-decision-drift, managed-agents-drift, or no-durable-drift. Source/generated work stays task-owned. Every review-ready result carries current documentation evidence, and remediation refreshes it before re-review. Only after review passes or a legitimate bypass exists does the loop controller enter documentation-required and automatically dispatch one bounded fresh Scribe without another permission prompt; normal Forbin applies the same gate during finalization. The controller uses the immutable proposal only after fresh task, dependency, review/finalization, approval-record, and worktree rereads. Scribe changes only named outputs, records only established facts or decisions, and cannot resolve owner decisions. After Scribe, all finalization-envelope fields remain exact except worktree, which is replaced with the fresh accepted post-Scribe token after semantic rereads and worktree reevaluation. Only then may finalize-task run; this transition never resumes implementation.

## Other Workflow Constraints

Scribe curates durable docs for compact, high-density, non-derivable value: consolidate or prune before adding, cite rather than duplicate code-owned facts, and exclude task narration, generic advice, and exhaustive inventories. Direct UI checks are explicit opt-in only. After approved configuration and task-specific inputs, run non-mutating agent-browser compatibility diagnostics; unsupported tooling blocks without repair. Passed results require validated outcome-linked evidence and verified cleanup. /curate-tests is explicit approval-gated whole-suite curation. /map-repo is the sole durable-context refresh; repo maps and architecture docs are explicit-request-only. Model defaults live in .opencode/opencode.json and active-session overrides are in-memory only.

## Suggested Search Terms And Freshness

Search for split-manifest revision, revisionClassification, revisionEligible, revisionBlockers, exclusive delegated ownership, same-child duplicate criterion deduplication, cross-child multiply-mapped terminal, canonical execution order, split reviser, reviser wildcard deny, rejected manifest, replacement validation, maxRevisionAttemptsPerParent, splitMode=ask approval-only, worktree attribution, correction-plus-resume, documentation impact, durable-doc-drift, documentation-required, review-ready documentation evidence, post-Scribe finalization envelope, final-phase Scribe handoff, information density, Direct UI Check Configuration, and map-repo.

TASK-71 defines exclusive delegated child-criterion ownership and allows only same-child duplicate-ID deduplication. Cross-child multiply mappings and ordering defects without explicit ownership or canonical-order rules are terminal. It retains the two-attempt lifecycle, replacement revalidation, stale and no-progress stops, ask-mode approval-only handling, and the exact deny-all reviser contract.

## Evidence

- TASK-71; src/features/forbin-policy.ts, src/commands/forbin-manifest.ts, src/features/forbin.ts, src/features/agents.ts, src/features/permissions.ts, test/forbin-manifest.test.ts, and test/init.test.ts.
- TASK-68 and TASK-70; resume and documentation-handoff source templates, generated workflows, focused tests, README.md, and AGENTS.md.
- TASK-66, TASK-66.4, TASK-69, TASK-61, and TASK-65; relevant workflow contracts and regression tests.
