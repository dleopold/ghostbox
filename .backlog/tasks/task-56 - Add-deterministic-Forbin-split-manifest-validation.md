---
id: TASK-56
title: Add deterministic Forbin split-manifest validation
status: In Progress
assignee: []
created_date: '2026-07-19 15:49'
updated_date: '2026-07-19 18:06'
labels:
  - forbin
  - cli
  - validation
  - safety
dependencies:
  - TASK-54
  - TASK-55
references:
  - TASK-52
  - src/program.ts
  - src/features/forbin.ts
  - src/features/permissions.ts
priority: high
type: feature
ordinal: 45000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Add a stateless Ghostbox CLI command that turns the mechanically checkable parts of bounded dynamic splitting into deterministic validation instead of relying on a controller prompt to perform schema, graph, and threshold checks correctly. The validator consumes an explicit versioned envelope and reports validation results; it does not claim authorization, persistence, locking, replay protection, or semantic product-scope judgment.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The gb CLI exposes a documented loop manifest-validation command that accepts a versioned JSON envelope through a deterministic non-interactive input contract and returns structured machine-readable results with stable success and failure exit behavior.
- [x] #2 Validation covers required manifest fields, split mode, root and immediate-parent lineage shape, unique child identities, criterion-identifier coverage shape, dependency references, acyclicity, declared execution order, child-count limit, supplied invocation usage arithmetic, and automatic-depth policy.
- [x] #3 Malformed input, missing or duplicate identities, uncovered or multiply invalid criterion mappings, dangling dependencies, cycles, inconsistent order, and threshold overages produce specific validation failures without Backlog or repository mutation.
- [x] #4 The controller contract invokes deterministic validation before automatic authorization or an approval presentation, and the materialization contract validates the same exact envelope before any child creation; failed or mismatched validation stops materialization.
- [x] #5 The validator and workflow distinguish mechanical validation from authorization and do not claim to prove semantic scope preservation, intent clarity, worktree certainty, approval freshness, one-attempt consumption, or race-free queue accounting.
- [x] #6 No persistent loop ledger or state store is introduced; projected generated-task usage is computed from explicit supplied usage, and transactional budget or replay enforcement remains out of scope.
- [x] #7 Role-specific permissions permit the read-only controller to run only the validation command needed by its contract without reopening general shell or Backlog write access.
- [x] #8 Tests cover valid manifests, every structural and graph failure, exact threshold boundaries and overages, malformed/version-incompatible input, deterministic output, CLI help, and zero-write behavior.
- [x] #9 Generated workflow artifacts and README command documentation remain synchronized with source, and verification includes focused validator/template tests plus pnpm check, pnpm typecheck, pnpm test, and pnpm build.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 The final summary includes a one-line documentation-drift assessment and recommends /map-repo after the milestone if durable workflow context may be stale.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Canonicalize materialization authorization kinds and require the controller handoff to carry the exact approved envelope and validator policy result. 2. Add focused controller/runner synchronization assertions and isolate the five-child boundary from invocation usage. 3. Regenerate managed Forbin artifacts and run the required focused, full, build, diff, and CLI verification.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented the stateless version-1 manifest validator, stable JSON CLI contract, controller-only validation permission, controller/materializer revalidation wording, generated artifacts, README guidance, and focused structural/graph/threshold/zero-write tests.

Validation passed: focused validator tests (26), focused Forbin template tests (38), pnpm check, pnpm typecheck, full pnpm test (194), pnpm build, and git diff --check. Manual CLI help plus valid/malformed JSON runs confirmed stable machine JSON; the zero-write test executed in an empty temporary directory.

Remediated review gaps: child criteria now require a non-empty unique mapping without false fan-out counts; canonical v1 envelope and authorization-kind revalidation rules are synchronized in source, README, and regenerated controller/runner artifacts; split=off is explicitly disabled/no-write. Focused validator (31) and Forbin template (38) suites plus pnpm check pass.

Final verification passed after artifact regeneration: focused validator 31/31, focused Forbin templates 38/38, pnpm check, pnpm typecheck, full pnpm test 199/199, pnpm build, and git diff --check. Built CLI emitted valid automatic-eligible JSON and malformed-input JSON with exit 1; the focused zero-write test verified an empty temporary directory. No direct UI check was warranted or launched.

Remediated remaining review blockers: controller, runner, command, README, and regenerated artifacts now use , , and ; approved handoffs explicitly carry the exact manifest envelope and exact validator policy result. Added synchronization assertions and isolated the five-child boundary at usage 0 (projected 5), with 12/13 usage coverage retained. Validation passed: focused validator 31/31, focused template 1/1, pnpm check, typecheck, full test 199/199, build, git diff --check, and built CLI help plus valid JSON (exit 0) and malformed JSON (exit 1).

Correction: canonical authorization kinds are automatic, approved-and-run, and approved-create-and-stop; approved handoffs explicitly carry the exact manifest envelope and exact validator policy result. The five-child boundary now uses invocation usage 0 (projected usage 5); separate usage tests retain the 12/13 boundary. Validation: focused validator 31/31, focused template 1/1, pnpm check, pnpm typecheck, full pnpm test 199/199, pnpm build, git diff --check, and built CLI help plus valid exit 0/malformed exit 1 JSON checks.

Final synchronization assertion verifies the controller dispatch and runner acceptance contracts use the identical canonical authorization-kind set. Final validation remains focused validator 31/31, focused template 1/1, pnpm check, pnpm typecheck, full pnpm test 199/199, pnpm build, git diff --check, and built CLI help plus valid exit 0/malformed exit 1 JSON checks.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Canonicalized TASK-56 materialization authorization kinds as automatic, approved-and-run, and approved-create-and-stop; controller-approved handoffs now explicitly include the exact manifest envelope and validator policy result, and runner verification matches them. Isolated the five-child boundary at usage 0 while retaining 12/13 usage coverage; regenerated Forbin artifacts. Verified focused validator 31/31, focused template 1/1, pnpm check, typecheck, full test 199/199, build, git diff --check, and built-CLI help/valid/malformed checks. Documentation drift: recommend /map-repo after the milestone.
<!-- SECTION:FINAL_SUMMARY:END -->
