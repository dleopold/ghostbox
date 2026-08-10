---
id: TASK-80.3
title: Report model precedence and supported session evidence accurately
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-09 21:50'
updated_date: '2026-08-10 00:05'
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
- [ ] #1 Native OpenCode session model selection remains non-persistent, takes precedence for the active session, and does not modify global or repository configuration
- [ ] #2 No Ghostbox session override command, router, plugin, ambient process discovery, or unsupported private OpenCode storage dependency is introduced
- [ ] #3 gb model list and the TUI distinguish inherited global configuration, repository override, effective configured model, and restart requirements without claiming unavailable provenance
- [ ] #4 When an explicit supported server and session identity provide runtime model evidence, output distinguishes that observed session model from configured defaults; otherwise session state and unavailable variant provenance are reported honestly
- [ ] #5 Repository override editing and clearing in the TUI preserve unrelated project configuration and expose the inherited global default after clearing
- [ ] #6 Automated tests cover global-only, repository override, clearing, explicit supported session evidence, unavailable or malformed session evidence, source labels, variant uncertainty, and non-persistence
- [ ] #7 README, affected generated artifacts, and durable workflow context document the final model precedence and supported session-observability contract
<!-- AC:END -->
