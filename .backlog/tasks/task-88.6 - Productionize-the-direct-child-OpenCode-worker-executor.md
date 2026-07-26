---
id: TASK-88.6
title: Productionize the direct-child OpenCode worker executor
status: In Progress
assignee: []
created_date: '2026-07-26 16:02'
updated_date: '2026-07-26 20:36'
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
- [ ] #1 Compatibility preflight validates the supported OpenCode version and exact required capabilities and role before creating or dispatching any worker, without installing, starting, restarting, upgrading, or stopping the server.
- [ ] #2 Session creation requires an explicit active parent-session identity, creates one fresh directory-bound direct child, records parent, worker session, role, and message identities, and rejects parentless, stale, duplicate, mismatched, or reparented evidence.
- [ ] #3 The executor commits typed intent before create, dispatch, abort, or other non-idempotent host effects and binds every acknowledgement or reconciliation result to the exact durable run, generation, effect, role, session, message, and payload identity.
- [ ] #4 Lost dispatch or abort acknowledgements remain indeterminate, are never automatically repeated, and reconcile only through supported authoritative host reads; idle status alone is not terminal evidence.
- [ ] #5 Worker output is decoded through versioned role-specific result contracts and cannot choose transitions, broaden scope, inherit parent conversation context, or bypass controller authorization.
- [ ] #6 Focused fake-host and disposable lifecycle tests cover direct-child creation, cross-session resume binding, compatibility failure, lost acknowledgements, cancellation races, malformed results, stale identities, and exact one-worker serial behavior; required project checks pass without a default live model call.
- [ ] #7 Finalization records a one-line documentation-drift assessment and defers map-repo until TASK-88 completion.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Preserve the frozen v1 protocol, host, and tests by manually restoring the prior-attempt edits without destructive Git commands. 2. Add a separate production-v2 OpenCode host that consumes only forbin-production-run-protocol.ts contracts, compatibility-gates externally owned server capabilities, and fail-closes exact typed host effects/reconciliation. 3. Migrate focused lifecycle coverage to production-v2 host tests for direct-child identity, cross-session binding, lost acknowledgements, cancellation, malformed results, stale identities, and seriality. 4. Run focused v2 and frozen-v1 verification plus required project checks; collect criterion and documentation evidence for review.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented compatibility-gated direct-child creation with durable parent identity, authoritative child reconciliation, opaque versioned role-result decoding, and focused lifecycle/protocol/store tests. Tests: focused 36/36; pnpm check; pnpm typecheck; full pnpm test 589/589. Documentation drift: no durable drift; defer /map-repo until TASK-88 completion.

Implemented the separate production-v2 OpenCode host and focused tests. Restored all six prior v1 attempt files manually; their Git diff is empty. Coverage classification: update/add — host authority and lost-ack behaviour have direct regression coverage. Verified focused v2 + frozen-v1 suites 41/41, pnpm check, pnpm typecheck, pnpm build, git diff --check, and full pnpm test 590/590 (a first full run had an unrelated agent-browser SIGTERM cleanup ENOENT; unchanged fresh rerun passed). Documentation drift: no-durable-drift; decision-1/doc-3/doc-4 already establish the production boundary; defer /map-repo until TASK-88 completion.
<!-- SECTION:NOTES:END -->
