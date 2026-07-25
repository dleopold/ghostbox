---
id: TASK-74
title: Reconcile loop-mode documentation impact after remediation
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-24 23:23'
updated_date: '2026-07-25 03:42'
labels:
  - forbin
  - loop
  - scribe
  - documentation
  - finalization
dependencies: []
references:
  - TASK-70
  - TASK-72
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - src/features/scribe.ts
  - test/init.test.ts
priority: high
type: bug
ordinal: 88000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Prevent loop finalization from stopping on documentation-impact evidence that remediation or another material state change superseded. Make documentation classification independent of controller identity and entry form so TASK-72 can reuse the same generation-bound behavior after moving loop control into primary Forbin and adding `/loop`, explicit loop-mode instructions, and ordered task-chain entry. Bind classification to the latest effective task generation, automatically obtain one fresh bounded classification when evidence is stale, and defer aggregate durable-context maintenance to an explicit parent or milestone owner instead of blocking child completion. Trigger recognition, chain parsing, and entry authorization remain outside this task. Preserve strict boundaries for task-local required documentation, unresolved decisions, unsafe scope, and Scribe writes.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A documentation proposal is bound to the effective implementation, task, dependency, and documentation baseline generation rather than a controller identity or command spelling; remediation or another material input change supersedes stale proposals without mutating their audit record.
- [x] #2 A stale or contradictory documentation proposal triggers at most one fresh read-only classification for the current generation instead of immediately blocking finalization; unchanged inputs cannot cause repeated classification or oscillation.
- [x] #3 Current `no-durable-drift` proceeds to finalization, while exact bounded task-local durable drift automatically routes through one fresh Scribe handoff and verifies the named outputs before finalization.
- [x] #4 Aggregate, cross-task, or milestone-level documentation drift may be deferred without blocking a child only when a named parent, root, or milestone owns a structured obligation; sibling obligations for the same output are deduplicated without losing provenance.
- [x] #5 Documentation remains task-local and non-deferrable when required by acceptance criteria, needed by a downstream task, recording an established prerequisite decision, or correcting managed `AGENTS.md` guidance needed for correct subsequent execution.
- [x] #6 Parent or root finalization consumes, discharges, or routes every inherited deferred obligation; orphaned, ambiguous, owner-decision-dependent, broadened, unsafe, or exhausted-Scribe obligations remain blocking.
- [x] #7 Documentation reclassification and bounded documentation-only updates preserve a passed implementation review; any product, source, generated artifact, test, acceptance meaning, or verification change invalidates the relevant review evidence.
- [x] #8 Classification and finalization are entry-form agnostic and remain reusable when TASK-72 normalizes `/loop`, explicit loop-mode, ordered-chain, and correction-plus-resume entries; entry metadata may be retained for provenance but cannot alter classification, recognize triggers, reinterpret root order, or grant authorization.
- [x] #9 Focused tests cover remediation from durable drift to no drift, no drift to exact durable drift, deferred child drift, sibling deduplication, downstream-required documentation, orphaned obligations, same-generation oscillation defense, retained hard blockers, and controller-identity-independent classification without duplicating TASK-72 trigger tests.
- [x] #10 Source templates, generated Forbin and Scribe artifacts, README, compact managed guidance, and durable workflow and risk documentation avoid coupling documentation generation to a retired controller identity or command name; pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Final summary reports superseded proposal handling, immediate and deferred documentation outcomes, Scribe dispatch count, verification evidence, and a one-line documentation-drift assessment; recommend `/map-repo` after the completed milestone.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Preflight: classify task (ready - single coherent documentation-classification subsystem) and inspect current contract in forbin-policy.ts, forbin.ts, scribe.ts, README, compact guidance. 2. Add generation-bound documentation classification policy to forbin-policy.ts: effective-generation inputs (implementation state, task reread, dependency snapshot, documentation baseline), controller-identity/entry-form independence, supersession without audit mutation, at-most-one fresh read-only reclassification with oscillation defense, structured deferral to named parent/root/milestone with sibling dedup and non-deferrable task-local cases, review preservation for reclassification/doc-only updates. 3. Wire the policy into forbin.ts loop controller final-phase gate, gb-task-runner proposal/classification duties, parent reconciliation obligation consumption, and gb-forbin-remediation skill; keep text free of controller-identity/command-name coupling. 4. Make scribe.ts handoff wording entry-form agnostic. 5. Sync README and compact AGENTS guidance. 6. Add focused template tests for AC9 scenarios in test/init.test.ts. 7. Regenerate managed forbin/scribe/agents artifacts; run pnpm check, typecheck, test, build, git diff --check; return review-ready.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Remediation pass 1 (automatic-repair, bounded): TASK74-GENERATION-DEPENDENCY-CONTRACT — normal Forbin handoff envelope now carries taskDependencySnapshot and binds all four generation inputs; Scribe receiver requires the same four inputs and rejects dependency-snapshot omission. TASK74-MILESTONE-OWNER-VALIDATION — deferral policy and loop controller validate parent/root owners in queue or lineage and milestone owners through fresh milestone/task metadata rereads; failed validation leaves the obligation blocking; final-report milestone provenance retained. TASK74-DIRECTIONAL-TEST-COVERAGE — distinct assertions for durable-drift-to-no-drift (proposal dropped, no handoff) and no-drift-to-durable (fresh bounded proposal attached/carried) in runner and loop templates, plus dependency and milestone contract regression assertions. Changed: src/features/forbin-policy.ts, src/features/forbin.ts, src/features/scribe.ts, test/init.test.ts; regenerated .opencode/agent/forbin.md, gb-forbin-loop.md, gb-task-runner.md, scribe.md. Incidental .opencode/opencode.json model-variant sync from init regeneration restored as out of scope. Verification: focused vitest cases pass; pnpm check, typecheck, test (393 passed), build, git diff --check all pass. Documentation classification refreshed: source-generated-sync (implementation-owned, synced) and no-durable-drift; suggest /map-repo after the milestone. Returned review-ready for independent re-review.

Finalization (finalize-task): exact passed-review envelope validated (version 1, taskId TASK-74 x3, verdict pass, zero findings, all 10 criteria bound to evidence). Passed implementation review confirmed current: the only post-review change was one automatic final-phase Scribe handoff limited to doc-3 and doc-4, both reread and verified to contain the generation-bound classification, one fresh read-only reclassification, validated deferral/provenance/blocking, and review-preservation contract; documentation-only, so review is preserved. No source/generated/test/acceptance/verification change after review. Direct UI check not-requested. No split. All 10 acceptance criteria checked against bound audit evidence.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Loop finalization no longer stops on superseded documentation-impact evidence: classification and proposals bind the latest effective generation (implementation state and verification, fresh task reread, dependency snapshot, named-output documentation baseline) independent of controller identity and entry form; material changes supersede stale proposals without mutating their audit record; stale/contradictory evidence gets at most one fresh read-only reclassification with oscillation defense; exact bounded task-local durable drift routes through one automatic final-phase Scribe handoff with output rereads while no-durable-drift proceeds directly; aggregate drift defers only to validated named parent/root/milestone owners with sibling deduplication and provenance retention, while acceptance-required, downstream-needed, prerequisite-decision, and execution-critical AGENTS.md documentation stays non-deferrable; parent/root finalization consumes or routes inherited obligations with orphaned/ambiguous/unsafe cases blocking; documentation-only reclassification and Scribe updates preserve a passed review. Superseded proposal handling: stale proposals are superseded by generation binding without audit mutation; none blocked this finalization. Documentation outcomes: immediate - doc-3 and doc-4 updated and reread with the exact contract; deferred - none. Scribe dispatch count: 1. Verification: focused vitest documentation-classification tests passed; pnpm check, pnpm typecheck, pnpm test (393 passed), pnpm build, and git diff --check all passed; fresh independent review verdict pass with all three prior finding keys resolved. Documentation-drift assessment: no-durable-drift after the completed bounded Scribe sync. Recommend /map-repo after the completed milestone.
<!-- SECTION:FINAL_SUMMARY:END -->
