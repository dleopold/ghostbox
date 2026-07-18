---
id: TASK-46
title: Prove and document the agent-browser workflow end to end
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-18 20:56'
updated_date: '2026-07-18 21:30'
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
modified_files:
  - test/agent-browser-workflow.test.ts
  - test/init.test.ts
  - src/features/agents.ts
  - .opencode/skills/gb-ui-debug/SKILL.md
  - README.md
  - AGENTS.md
  - >-
    .backlog/docs/workflows/conventions/doc-3-Ghostbox-Workflows-and-Conventions.md
  - .backlog/docs/reference/glossary-risks/doc-4-Ghostbox-Glossary-and-Risks.md
priority: high
ordinal: 34750
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Close the agent-browser workflow milestone with a deterministic local fixture or equivalent hermetic integration check and synchronized user-facing guidance. This task validates the contract and lifecycle behavior delivered by TASK-42 and TASK-45 without introducing new runtime semantics or depending on Forbin loop trigger behavior.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A deterministic local fixture or equivalent hermetic integration check demonstrates app launch, bounded readiness, browser interaction, explicit outcome verification, failure evidence, browser cleanup, and app-process cleanup
- [x] #2 Integration coverage includes both successful execution and representative failure or timeout paths without relying on production services, real credentials, shared persisted state, or destructive external effects
- [x] #3 Managed-template coverage verifies the complete agent-browser contract, lifecycle instructions, safety gates, session isolation, evidence reporting, and cleanup guidance emitted by Ghostbox
- [x] #4 README, AGENTS guidance, and relevant Backlog workflow and risk documents consistently describe the agent-browser direct-check workflow, prerequisites, safety boundaries, evidence model, and troubleshooting behavior
- [x] #5 Focused workflow checks and the normal repository verification commands required by the changed surfaces pass
- [x] #6 The deterministic fixture, evidence artifacts, and cleanup checks are self-contained, collision-safe, and leave no owned browser session, app process, or unmanaged generated file behind
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Add a hermetic test fixture that models scoped app/browser lifecycle success and readiness-timeout failure cleanup without external services. 2. Extend managed-template assertions for the complete TASK-42/TASK-45 contract while preserving reviewed upstream edits. 3. Synchronize README, managed AGENTS guidance, and Backlog workflow/risk docs through the CLI; run focused and normal verification, record evidence, then finalize.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Created as the final executable TASK-42 split slice. It validates TASK-42 and TASK-45 without adding runtime semantics or depending on TASK-43 policy behavior.

Preflight: ready. Test disposition: add the self-contained agent-browser lifecycle fixture because no executable direct-check runner exists; update init-template coverage for emitted managed AGENTS guidance; retain reviewed TASK-45 template contract coverage. The fixture starts an owned localhost app, uses an isolated mock agent-browser session, verifies an explicit passed snapshot, exercises bounded readiness timeout diagnostics, and proves browser-session, app-marker, and owned-process cleanup. Validation passed: focused fixture/template tests (28 selected), pnpm test (146), pnpm check, and pnpm typecheck. Docs synchronized through Backlog CLI in doc-3 and doc-4.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added hermetic success and bounded-timeout lifecycle coverage, synchronized the emitted skill plus README/AGENTS and Backlog docs, and passed normal verification. Documentation drift: none identified; consider /map-repo after the milestone if wider workflow documentation changes.
<!-- SECTION:FINAL_SUMMARY:END -->
