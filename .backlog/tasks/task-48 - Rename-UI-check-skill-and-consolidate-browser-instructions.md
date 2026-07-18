---
id: TASK-48
title: Rename UI-check skill and consolidate browser instructions
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-18 23:12'
updated_date: '2026-07-18 23:12'
labels: []
dependencies:
  - TASK-44
references:
  - src/features/forbin.ts
  - src/features/agents.ts
  - test/init.test.ts
ordinal: 37000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Rename the managed gb-ui-debug skill to gb-ui-check so its name reflects verification, evidence collection, interaction checks, and debugging. Make the renamed skill the canonical detailed agent-browser contract, safely migrate only Ghostbox-managed legacy artifacts, preserve unmanaged user files, and reduce duplicated browser lifecycle and safety prose in always-on and agent-level guidance without weakening Forbin-loop enforcement.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Fresh Forbin installation writes the managed gb-ui-check skill and all generated agents reference that name
- [ ] #2 Upgrade removes the legacy gb-ui-debug skill only when Ghostbox managed ownership is proven and preserves unmanaged or customized files
- [ ] #3 The renamed skill remains the canonical detailed contract for agent-browser preflight, launch, readiness, isolation, approvals, evidence, ownership, cleanup, and result reporting
- [ ] #4 AGENTS, Forbin-loop, task-runner, README, and durable workflow guidance retain only the minimum policy needed at their layer and avoid duplicating detailed skill mechanics
- [ ] #5 Normal Forbin remains explicitly opt-in while the loop retains warranted, not-warranted, and explicitly-skipped decisions plus required-check finalization and dependency-stop semantics
- [ ] #6 No Playwright MCP or agent-browser MCP default is reintroduced and Context7 plus unrelated OpenCode configuration remain unchanged
- [ ] #7 Tests cover fresh installation, managed legacy removal, unmanaged legacy preservation, regenerated artifacts, renamed references, instruction-size regression, and idempotence
- [ ] #8 Focused tests and normal check, typecheck, test, and build verification pass
<!-- AC:END -->
