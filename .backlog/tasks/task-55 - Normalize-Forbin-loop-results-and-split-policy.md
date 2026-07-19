---
id: TASK-55
title: Normalize Forbin loop results and split policy
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-19 15:49'
updated_date: '2026-07-19 17:36'
labels:
  - forbin
  - workflow
  - loop
  - contracts
dependencies: []
references:
  - TASK-52
  - src/features/forbin.ts
  - src/features/agents.ts
  - README.md
  - test/init.test.ts
priority: high
type: bug
ordinal: 44000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Make the bounded Forbin loop contract internally exhaustive and keep its behavioral policy values synchronized across source templates, generated artifacts, compact guidance, documentation, and tests. This closes the missing materialization and pause-state vocabulary while eliminating hand-copied threshold wording without claiming transactional enforcement.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The worker result taxonomy explicitly classifies done, split-proposed, materialized, materialization-stopped, configuration-required, blocked, failed, needs-split, and unsafe, including whether each result ends the worker, pauses or resumes the same task, stops the loop, and propagates downstream skips.
- [x] #2 An exact materialized result remains a controller-handled success that permits queue recomputation, while materialization-stopped always prevents child execution and reports any partial creation evidence.
- [x] #3 Configuration-required is consistently represented as a narrow same-task controller pause rather than done or permission to advance the queue.
- [x] #4 The default split mode and numeric limits for children per proposal, generated tasks per invocation, and automatic depth have one canonical source used by Forbin templates and compact generated guidance.
- [x] #5 Generated agent and command artifacts, AGENTS guidance, and README wording remain synchronized with the canonical split policy; historical Backlog task records are not treated as generated policy sources.
- [x] #6 Tests derive expected policy values from the canonical source rather than separately spelling number words, and cover every worker result and its controller behavior.
- [x] #7 Documentation continues to describe the limits as behavioral automation and approval thresholds, not transactional enforcement guarantees.
- [x] #8 Verification includes focused Forbin template tests plus pnpm check, pnpm typecheck, pnpm test, and pnpm build.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 The final summary includes a one-line documentation-drift assessment and recommends /map-repo after the milestone if durable workflow context may be stale.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Preflight: ready. 1. Define one exported canonical Forbin split-policy source and derive controller, worker, command, compact guidance, README, and generated artifacts from it without changing behavioral/non-transactional semantics. 2. Normalize the exhaustive worker-result taxonomy and controller handling, including materialization and configuration pauses. 3. Update focused template assertions to derive policy expectations from that source, regenerate managed artifacts, run required validation, and finalize with evidence.

Remediation: qualify compact Forbin terminal-state guidance with the controller-handled materialized, configuration-required, and split-proposed exceptions; assert source-generated AGENTS synchronization; regenerate artifacts and rerun required verification.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented canonical split-policy values and an exhaustive worker-result taxonomy in source templates, compact guidance, README, focused assertions, and regenerated managed Forbin artifacts. Test disposition: update existing Forbin template coverage because it now derives policy expectations from the canonical source and verifies every result behavior.

Validation passed: focused Forbin template tests (38/38), pnpm check, pnpm typecheck, full pnpm test (168/168), pnpm build, and git diff --check. The managed Forbin artifacts and AGENTS guidance were regenerated from source; the focused test derives policy values/result behavior from the canonical exports and verifies README synchronization.

Remediation corrected compact AGENTS guidance: materialized recomputes/resumes the queue, configuration-required pauses/resumes only the same task, split-proposed pauses for validation without immediate skips, and only other non-done results stop/skip downstream work. Added source/generated synchronization assertions and regenerated Forbin artifacts. Validation passed: focused Forbin templates (38/38), pnpm check, pnpm typecheck, pnpm test (168/168), pnpm build, and git diff --check.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Remediated compact Forbin guidance so materialized recomputes/resumes, configuration-required pauses/resumes the same task, and split-proposed pauses without immediate skips; only other non-done results stop/skip downstream work. Regenerated AGENTS guidance and added source/generated synchronization coverage. Verified focused templates (38/38), pnpm check, pnpm typecheck, pnpm test (168/168), pnpm build, and git diff --check. UI check not warranted (workflow/template/docs/tests only; no browser tooling). Documentation drift: durable workflow context may be stale; recommend /map-repo after the milestone. Review triggers: generated workflow guidance changed (hard); workflow-state/template/test/documentation changes (soft); controller-owned review was not invoked.
<!-- SECTION:FINAL_SUMMARY:END -->
