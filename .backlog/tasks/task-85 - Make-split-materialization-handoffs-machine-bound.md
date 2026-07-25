---
id: TASK-85
title: Make split materialization handoffs machine-bound
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-25 21:18'
updated_date: '2026-07-25 21:19'
labels:
  - forbin
  - loop
  - split
  - recovery
dependencies:
  - TASK-84
references:
  - TASK-79
  - TASK-82
  - TASK-84
  - src/commands/forbin-split-lifecycle.ts
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - test/forbin-split-lifecycle.test.ts
priority: high
type: bug
ordinal: 103000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Fix the remaining end-to-end split materialization brittleness exposed by the latest TASK-79 run. The controller validated one immutable manifest and lifecycle envelope as proceed, but the fresh materializer reconstructed or invoked a different effective helper input and received manifest.revision-evidence-required; the exact helper input bytes were not returned, so the no-write retry was exhausted without a diagnosable semantic defect. Replace prose-mediated canonical-record reconstruction with a machine-bound, digest-verifiable handoff while preserving fail-closed state, safety, ownership, and write-boundary rules. This corrective task does not resume or implement TASK-79.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The controller produces one canonical versioned split-materialization bundle whose manifest, state snapshots, transport fields, authorization, validator result, and provenance are consumed without semantic reconstruction by a worker
- [ ] #2 The handoff binds canonical input to a stable digest, and the materializer reports the exact helper input identity and parseable helper result so controller and worker evaluations can be compared objectively
- [ ] #3 A valid controller-evaluated manifest cannot become manifest.revision-evidence-required solely because of handoff wrapping, nesting, omission, quoting, or worker-selected reconstruction
- [ ] #4 A deterministic pre-write transport mismatch with unchanged relevant state is classified and corrected mechanically within the bounded recovery policy without consuming write authorization or a semantic split-revision attempt
- [ ] #5 Relevant-state drift, malformed or digest-mismatched canonical input, missing canonical source records, partial or conflicting writes, semantic ambiguity, unsafe scope, and exhausted recovery remain fail-closed
- [ ] #6 Regression tests reproduce the exact TASK-79 direct-proceed versus materializer-revision-evidence-required contradiction and prove successful no-write recovery plus terminal unsafe variants
- [ ] #7 Source templates, generated Forbin and task-runner artifacts, compact workflow guidance, and durable context are synchronized with the machine-bound handoff contract
- [ ] #8 Focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass; finalization records documentation drift and whether TASK-79 is safe to retry separately
<!-- AC:END -->
