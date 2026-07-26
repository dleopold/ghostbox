---
id: TASK-88.6
title: Productionize the direct-child OpenCode worker executor
status: In Progress
assignee: []
created_date: '2026-07-26 16:02'
updated_date: '2026-07-26 20:24'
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
1. Revalidated the host API boundary against the current official OpenCode server documentation.
2. Implemented direct-child, parent-identity, compatibility/effect/result safeguards in the focused host and run-protocol modules.
3. Added focused fake/disposable lifecycle coverage for parent binding, compatibility, lost acknowledgements, malformed results, stale identities, and serial dispatch.
4. Ran focused and project verification; collect criterion evidence for review.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented compatibility-gated direct-child creation with durable parent identity, authoritative child reconciliation, opaque versioned role-result decoding, and focused lifecycle/protocol/store tests. Tests: focused 36/36; pnpm check; pnpm typecheck; full pnpm test 589/589. Documentation drift: no durable drift; defer /map-repo until TASK-88 completion.
<!-- SECTION:NOTES:END -->
