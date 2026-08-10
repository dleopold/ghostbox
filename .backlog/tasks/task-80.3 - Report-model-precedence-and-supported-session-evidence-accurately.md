---
id: TASK-80.3
title: Report model precedence and supported session evidence accurately
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-09 21:50'
updated_date: '2026-08-10 00:20'
labels: []
dependencies:
  - TASK-80.2
parent_task_id: TASK-80
ordinal: 145000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Reconcile gb model list and the full-screen TUI with inherited global policy, repository overrides, and native OpenCode session selection. Preserve TASK-77's decision not to restore Ghostbox active-session override tools: native session choices remain non-persistent, and Ghostbox reports runtime state only when supported explicit server/session evidence is available.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Native OpenCode session model selection remains non-persistent, takes precedence for the active session, and does not modify global or repository configuration
- [x] #2 No Ghostbox session override command, router, plugin, ambient process discovery, or unsupported private OpenCode storage dependency is introduced
- [x] #3 gb model list and the TUI distinguish inherited global configuration, repository override, effective configured model, and restart requirements without claiming unavailable provenance
- [x] #4 When an explicit supported server and session identity provide runtime model evidence, output distinguishes that observed session model from configured defaults; otherwise session state and unavailable variant provenance are reported honestly
- [x] #5 Repository override editing and clearing in the TUI preserve unrelated project configuration and expose the inherited global default after clearing
- [x] #6 Automated tests cover global-only, repository override, clearing, explicit supported session evidence, unavailable or malformed session evidence, source labels, variant uncertainty, and non-persistence
- [x] #7 README, affected generated artifacts, and durable workflow context document the final model precedence and supported session-observability contract
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Preflight: ready. The change is bounded to model observation, CLI/TUI presentation, focused tests, and established documentation; no split is needed. 1. Add a read-only session-evidence adapter that accepts only explicit server URL and session ID, performs bounded credential-free health and session GETs without redirects or ambient discovery, requires canonical OpenCode >=1.18.5 <1.19.0 health plus exact response identity, and treats unavailable or malformed evidence as non-fatal unavailable state. 2. Extend gb model and gb model list with paired explicit --server-url/--session options, keep configured rows and repository edits unchanged, and render observed session model/provider plus optional variant separately in CLI and TUI without claiming unavailable provenance. 3. Add focused regressions for global-only and repository precedence, clear behavior, valid/missing-variant session evidence, malformed/unavailable/unsupported evidence, explicit-input pairing, non-persistence, and CLI/TUI labels. Coverage choice: add a dedicated unit suite for HTTP evidence and update existing model/TUI tests because this introduces a new external response boundary and reporting contract. 4. Reconcile README and exact durable model-observability guidance established by verification, then run focused tests, pnpm check, pnpm typecheck, the full suite, pnpm build, and git diff --check.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented the bounded session-evidence slice. gb model and gb model list now accept paired explicit --server-url/--session inputs; the adapter performs credential-free GET-only health and exact-session reads with redirects disabled, a three-second bound, canonical >=1.18.5 <1.19.0 validation, exact identity and narrow model/provider/optional-variant response checks, and no ambient discovery or persistence. CLI/TUI render observed evidence separately from configured provenance; unsupported, malformed, HTTP, JSON, network, or absent evidence remains visibly unavailable. Added a dedicated 11-test response-boundary suite plus CLI-help/TUI rendering coverage, and updated README source guidance. Focused verification passed: pnpm check, pnpm typecheck, model-session evidence 11/11, init 205/205; source CLI probes confirmed paired-input rejection and unavailable-server reporting.

Final validation passed after documentation reconciliation: pnpm check; pnpm typecheck; focused model/session and model/TUI 63/63; full suite 814/814 with NODE_OPTIONS=--no-deprecation; pnpm build; git diff --check. Source CLI probes verified paired-input rejection and credential-free unavailable-server behavior. Scribe generation task-80.3-final-g1 updated and primary reread doc-3, doc-4, and only the stale compact AGENTS model guidance. Documentation impact: README/tests are source-generated-sync; durable-doc-drift and managed-agents-drift are synchronized; no durable decision drift. No live OpenCode server exercise was run, so runtime evidence remains covered by the validated HTTP boundary fixtures rather than a live compatibility claim.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added optional paired explicit OpenCode server/session observation to gb model list and the TUI without restoring session overrides or ambient discovery. Read-only bounded health/session evidence is validated against canonical >=1.18.5 <1.19.0, exact identity, provider/model, and optional variant fields, then displayed separately from configured global/repository provenance; malformed or unavailable evidence stays honest and non-fatal. Updated focused tests, README, AGENTS, doc-3, and doc-4. Verified with check, typecheck, focused 63/63, full suite 814/814, build, source CLI probes, and diff-check.
<!-- SECTION:FINAL_SUMMARY:END -->
