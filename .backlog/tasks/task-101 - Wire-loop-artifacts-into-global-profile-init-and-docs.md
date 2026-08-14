---
id: TASK-101
title: 'Wire loop artifacts into global profile, init, and docs'
status: To Do
assignee: []
created_date: '2026-08-14 18:41'
labels: []
dependencies:
  - TASK-100
priority: medium
ordinal: 159000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Give the loop artifacts the standard Ghostbox managed lifecycle: global-profile install/remove/diagnose coverage for the gb-loop skill and plugin, .gb/loop gitignore handling in the forbin init target, README and AGENTS.md guidance updates, and retirement or reclamation of the stale empty gb-forbin-loop and gb-forbin-remediation skill directories left over from the decision-1 teardown.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Global profile install and remove manage the new artifacts with manifest hash verification like existing managed files
- [ ] #2 gb init handles .gb/loop gitignore state idempotently and conservatively
- [ ] #3 Stale gb-forbin-loop and gb-forbin-remediation remnants are removed locally and from the global profile
- [ ] #4 README and AGENTS.md describe loop mode, its charter gate, and its proposed status until decision-2 acceptance
<!-- AC:END -->
