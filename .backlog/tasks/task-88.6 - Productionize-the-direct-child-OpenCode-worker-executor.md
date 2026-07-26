---
id: TASK-88.6
title: Productionize the direct-child OpenCode worker executor
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 16:02'
updated_date: '2026-07-26 21:45'
labels:
  - forbin
  - loop
  - opencode
  - controller
dependencies:
  - TASK-88.3
references:
  - src/commands/opencode-worker-host.ts
  - test/opencode-worker-host.test.ts
  - test/forbin-host-boundary.test.ts
documentation:
  - decision-1
  - doc-3
  - doc-4
modified_files:
  - src/commands/forbin-production-run-protocol.ts
  - src/commands/opencode-production-worker-host.ts
  - test/forbin-production-run-protocol.test.ts
  - test/opencode-production-worker-host.test.ts
parent_task_id: TASK-88
priority: high
type: enhancement
ordinal: 117000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Turn the TASK-88.1 OpenCode host proof into the production typed effect executor required by decision-1. Use a compatibility-gated externally owned OpenCode server and create exactly one fresh role-scoped worker as a direct child of the active main Forbin session for owner navigation. Parenthood conveys no inherited conversation context or transition authority: each worker receives only its canonical bounded handoff, and the executable controller remains the sole transition decision-maker. Cross-session named resume attaches only newly created workers to the new active parent and never reparents old sessions. This task does not manage the OpenCode server, add a daemon, dispatch parallel writers, infer completion from idle state, redispatch uncertain work, or authorize production cutover. Current documented host semantics must be revalidated during execution; unsupported direct-child or compatibility behavior blocks for owner review rather than triggering prompt fallback.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Compatibility preflight validates the supported OpenCode version and exact required capabilities and role before creating or dispatching any worker, without installing, starting, restarting, upgrading, or stopping the server.
- [x] #2 Session creation requires an explicit active parent-session identity, creates one fresh directory-bound direct child, records parent, worker session, role, and message identities, and rejects parentless, stale, duplicate, mismatched, or reparented evidence.
- [x] #3 The executor commits typed intent before create, dispatch, abort, or other non-idempotent host effects and binds every acknowledgement or reconciliation result to the exact durable run, generation, effect, role, session, message, and payload identity.
- [x] #4 Lost dispatch or abort acknowledgements remain indeterminate, are never automatically repeated, and reconcile only through supported authoritative host reads; idle status alone is not terminal evidence.
- [x] #5 Worker output is decoded through versioned role-specific result contracts and cannot choose transitions, broaden scope, inherit parent conversation context, or bypass controller authorization.
- [x] #6 Focused fake-host and disposable lifecycle tests cover direct-child creation, cross-session resume binding, compatibility failure, lost acknowledgements, cancellation races, malformed results, stale identities, and exact one-worker serial behavior; required project checks pass without a default live model call.
- [x] #7 Finalization records a one-line documentation-drift assessment and defers map-repo until TASK-88 completion.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Amend only the production-v2 protocol so durable host effects carry the compatibility attestation, active parent identity, and canonical handoff digest needed by the executor; preserve frozen v1 contracts. 2. Harden the production-v2 OpenCode host to enforce fresh compatibility evidence, pre/post direct-child set reconciliation, exact canonical dispatch bytes, structured assistant errors, and authoritative single-result extraction. 3. Expand focused fake-host lifecycle coverage for stale attestations, parent/child races, altered handoffs, lost acknowledgements, abort/error contradictions, malformed or duplicate results, and exact request counts; add protocol assertions for the new durable bindings. 4. Run focused v2 and frozen-v1 suites, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check; then obtain the required independent review before finalization.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented compatibility-gated direct-child creation with durable parent identity, authoritative child reconciliation, opaque versioned role-result decoding, and focused lifecycle/protocol/store tests. Tests: focused 36/36; pnpm check; pnpm typecheck; full pnpm test 589/589. Documentation drift: no durable drift; defer /map-repo until TASK-88 completion.

Implemented the separate production-v2 OpenCode host and focused tests. Restored all six prior v1 attempt files manually; their Git diff is empty. Coverage classification: update/add — host authority and lost-ack behaviour have direct regression coverage. Verified focused v2 + frozen-v1 suites 41/41, pnpm check, pnpm typecheck, pnpm build, git diff --check, and full pnpm test 590/590 (a first full run had an unrelated agent-browser SIGTERM cleanup ENOENT; unchanged fresh rerun passed). Documentation drift: no-durable-drift; decision-1/doc-3/doc-4 already establish the production boundary; defer /map-repo until TASK-88 completion.

Remediated the six production-v2 review findings directly: protocol effects now persist compatibility-attestation, active-parent, and canonical-handoff identities; create is a recorded non-idempotent write; host preflight is enforced across lifecycle effects; child creation uses before/after parent-child evidence and at-most-once attempts; dispatch verifies exact canonical JSON before transport; reconcile decodes exact OpenCode errors and one complete role-specific result. Coverage disposition: update/add. Focused production host + production protocol tests pass 35/35; typecheck passes.

Verification after remediation: focused production-v2 host/protocol 37/37; frozen-v1 host/protocol/store boundary 33/33 within combined 68/68; pnpm check; pnpm typecheck; pnpm build; git diff --check. First full pnpm test hit the known unrelated agent-browser SIGTERM cleanup race (597/598); the isolated failing test passed, then an unchanged full rerun passed 598/598. Added a no-model disposable HTTP lifecycle covering preflight, parent/child creation, dispatch, and authoritative result reconciliation.

Second review returned three must-fix findings. After required Oracle critique and direct inspection of official OpenCode v1.18.5 session schema/processor source, corrected them: worker results now bind immutable dispatch identity while result events bind the later observing reconcile effect, including resumed-generation reconciliation and an exact observation-result digest link; dispatch sends a canonical envelope exposing that origin identity to the worker; error decoding now accepts the exact v1.18.5 union and legitimate completed timestamps while rejecting malformed/contradictory shapes; host/protocol tests cover completion-wins and abort-wins cancellation races with one abort and exact request counts. Focused tests pass 39/39; typecheck passes.

Final verification: focused production-v2 host/protocol 39/39, pnpm check, pnpm typecheck, pnpm build, full pnpm test 600/600, and git diff --check all pass. Fresh independent re-review passed with no must-fix findings and confirmed frozen-v1 files have no diff. Documentation drift: no-durable-drift; decision-1/doc-3/doc-4 remain accurate, and /map-repo stays deferred until TASK-88 completion.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented the separate production-v2 OpenCode worker executor without changing frozen v1: durable effects now bind exact compatibility attestation, active-parent/direct-child evidence, canonical dispatch envelopes, at-most-once lifecycle writes, dispatch-origin worker results across resumed reconciliation, and authoritative OpenCode 1.18.5 terminal/error evidence. Added focused fake-host, race, malformed-contract, cross-generation, and disposable no-model HTTP lifecycle coverage. Verified with focused 39/39, frozen-v1 coverage, pnpm check, pnpm typecheck, pnpm build, full pnpm test 600/600, git diff --check, and a passed independent re-review. Documentation drift: no durable drift; defer /map-repo until TASK-88 completion.
<!-- SECTION:FINAL_SUMMARY:END -->
