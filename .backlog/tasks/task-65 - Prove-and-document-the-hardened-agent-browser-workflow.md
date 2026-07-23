---
id: TASK-65
title: Prove and document the hardened agent-browser workflow
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-22 16:09'
updated_date: '2026-07-23 15:52'
labels:
  - agent-browser
  - ui-check
  - integration
  - documentation
  - testing
dependencies:
  - TASK-64
references:
  - test/agent-browser-workflow.test.ts
  - test/init.test.ts
  - src/features/forbin.ts
  - README.md
  - AGENTS.md
  - >-
    .backlog/docs/workflows/conventions/doc-3-Ghostbox-Workflows-and-Conventions.md
  - .backlog/docs/reference/glossary-risks/doc-4-Ghostbox-Glossary-and-Risks.md
priority: high
type: task
ordinal: 54000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Close the hardened direct UI-check milestone by exercising the shipped executable path against a real supported agent-browser and a hermetic local application, then synchronize user-facing and durable workflow guidance. This task proves the integrated preflight, lifecycle, scenario, result, and cleanup contracts without introducing another browser backend or requiring external services.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A hermetic local fixture is exercised through the shipped direct UI-check CLI with a real supported agent-browser version and verifies app launch, readiness, browser interaction, explicit outcome evaluation, evidence capture, structured results, and cleanup
- [x] #2 Real-tool coverage exercises a repository and artifact layout near relevant Unix path limits and confirms the reserved socket, session, namespace, profile, and evidence paths remain valid
- [x] #3 Integration coverage includes successful execution plus representative incompatible-tool, browser-startup, readiness-timeout, assertion-failure, interruption, application-safety-stop, and cleanup-failure paths, using deterministic simulation where a host condition cannot be safely reproduced
- [x] #4 The workflow uses no production service, real credential, shared persisted browser state, destructive external effect, or globally scoped browser cleanup
- [x] #5 Post-run verification proves that no owned browser session, daemon, application process, port, profile, ownership marker, temporary state, or unmanaged generated file remains while preserved evidence stays within the approved artifact root
- [x] #6 Managed gb-ui-check, Forbin worker and controller templates, compact AGENTS guidance, README, and relevant Backlog workflow and risk documentation consistently describe executable lifecycle behavior, supported agent-browser compatibility, result meanings, safety boundaries, and troubleshooting
- [x] #7 Generated source and installed workflow artifacts remain synchronized and idempotent under Ghostbox initialization tests
- [x] #8 Focused real-tool and fixture checks plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass
- [x] #9 The final summary includes a one-line documentation-drift assessment and records whether a milestone-level map-repo refresh was run or remains recommended
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Parent reconciliation classified light: no implementation edits were required. Re-read dependency TASK-64 and children TASK-65.1-.5; all are Done and map evidence to parent criteria #1-#9. Preserved TASK-65.1 run task-65-1-20260723-1834 remains under .artifacts/ui-check with validator version 1 valid:true, passed outcome, 104-byte socket path, matching TASK-65.1/run identity, and verified owned-resource cleanup. Parent verification passed: focused agent-browser workflow/preflight 46/46; init synchronization 177/177; pnpm check; pnpm typecheck; full pnpm test 319/319; pnpm build; git diff --check. Test disposition: none — reconciliation changed no implementation and existing focused/full coverage defends the milestone. Documentation drift: none found; /map-repo was not run and remains recommended after this milestone.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Reconciled TASK-65 across completed dependency TASK-64 and children TASK-65.1-.5. The preserved real-tool run task-65-1-20260723-1834 has valid structured evidence and verified scoped cleanup; deterministic failure coverage and synchronized workflow guidance satisfy the remaining milestone criteria. Parent verification passed with focused agent-browser tests (46/46), init tests (177/177), pnpm check, pnpm typecheck, full pnpm test (319/319), pnpm build, and git diff --check. Documentation drift: none found; /map-repo was not run and remains recommended after this milestone.
<!-- SECTION:FINAL_SUMMARY:END -->
