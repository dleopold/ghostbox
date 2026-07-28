---
id: TASK-90
title: Preserve sanitized lost-dispatch diagnostics
status: Done
assignee:
  - '@forbin'
created_date: '2026-07-28 15:27'
updated_date: '2026-07-28 15:29'
labels: []
dependencies: []
references:
  - src/commands/opencode-production-worker-host.ts
  - test/opencode-production-worker-host.test.ts
modified_files:
  - src/commands/opencode-production-worker-host.ts
  - test/opencode-production-worker-host.test.ts
priority: high
type: bug
ordinal: 140000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Production-v2 currently collapses timeout, network, unexpected HTTP status, and unexpected response-body failures from OpenCode prompt_async into indistinguishable lost-acknowledgement evidence. Preserve a bounded sanitized cause while retaining indeterminate authorization, exact-message reconciliation, and the prohibition on automatic redispatch.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Indeterminate worker dispatch observations distinguish timeout, network failure, oversized response, unexpected status, and unexpected body without retaining response bodies, credentials, or unbounded error text
- [x] #2 Every lost-acknowledgement classification remains write-boundary unknown and cannot trigger automatic redispatch
- [x] #3 An exact 204 empty response remains dispatch-accepted
- [x] #4 Focused tests cover each sanitized classification and non-repeatability
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add a closed sanitized dispatch-failure classification at the OpenCode production host boundary. 2. Preserve the classification in indeterminate observation evidence without changing reducer or retry semantics. 3. Add focused host tests and run relevant verification.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented closed dispatch evidence causes: timeout, network-error, response-too-large, unexpected-status with bounded HTTP status, unexpected-body, and unknown-error. Raw response bodies and exception messages are not persisted. All classifications preserve indeterminate outcome, unknown write boundary, writes observed, and durable message non-repeatability.

Verification passed: pnpm vitest run test/opencode-production-worker-host.test.ts (23/23), pnpm check, pnpm typecheck, pnpm test (772/772), and git diff --check.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Preserved bounded sanitized diagnostics for lost OpenCode prompt_async acknowledgements without weakening production-v2 fail-closed or no-redispatch behavior. Exact 204 empty responses remain accepted; timeout, network, oversized response, unexpected status/body, and fallback failures remain indeterminate and non-repeatable. Verified by the focused 23-test host suite and the full 772-test repository suite, plus check, typecheck, and diff validation.
<!-- SECTION:FINAL_SUMMARY:END -->
