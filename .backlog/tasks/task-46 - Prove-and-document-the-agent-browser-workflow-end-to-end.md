---
id: TASK-46
title: Prove and document the agent-browser workflow end to end
status: To Do
assignee: []
created_date: '2026-07-18 20:56'
labels:
  - workflow
  - testing
  - frontend
  - agent-browser
  - documentation
dependencies:
  - TASK-45
references:
  - test/init.test.ts
  - README.md
  - AGENTS.md
  - .backlog/docs/reference/workflows/doc-3
  - .backlog/docs/reference/glossary-risks/doc-4
priority: high
ordinal: 38000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Close the agent-browser workflow milestone with a deterministic local fixture or equivalent hermetic integration check and synchronized user-facing guidance. This task validates the contract and lifecycle behavior delivered by TASK-42 and TASK-45 without introducing new runtime semantics or depending on Forbin loop trigger behavior.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A deterministic local fixture or equivalent hermetic integration check demonstrates app launch, bounded readiness, browser interaction, explicit outcome verification, failure evidence, browser cleanup, and app-process cleanup
- [ ] #2 Integration coverage includes both successful execution and representative failure or timeout paths without relying on production services, real credentials, shared persisted state, or destructive external effects
- [ ] #3 Managed-template coverage verifies the complete agent-browser contract, lifecycle instructions, safety gates, session isolation, evidence reporting, and cleanup guidance emitted by Ghostbox
- [ ] #4 Source templates and regenerated managed artifacts remain synchronized and retain managed-file overwrite safety
- [ ] #5 README, AGENTS guidance, and relevant Backlog workflow and risk documents consistently describe the agent-browser direct-check workflow, prerequisites, safety boundaries, evidence model, and troubleshooting behavior
- [ ] #6 Focused workflow checks and the normal repository verification commands required by the changed surfaces pass
<!-- AC:END -->
