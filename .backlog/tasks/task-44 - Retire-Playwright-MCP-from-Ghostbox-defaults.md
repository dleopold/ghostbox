---
id: TASK-44
title: Retire Playwright MCP from Ghostbox defaults
status: In Progress
assignee: []
created_date: '2026-07-18 20:46'
updated_date: '2026-07-18 22:58'
labels:
  - migration
  - tools
  - mcp
  - agent-browser
dependencies:
  - TASK-47
references:
  - src/features/tools.ts
  - src/commands/init.ts
  - src/program.ts
  - test/init.test.ts
priority: high
ordinal: 36000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Complete the agent-browser adoption by removing Playwright MCP from new Ghostbox default tool configuration and safely migrating existing Ghostbox-initialized repositories. Remove only the exact historical Ghostbox Playwright MCP entry that can be recognized as the prior managed default; preserve customized or user-owned Playwright entries without rewriting or deleting them. Do not replace it with agent-browser MCP: the intended default remains the agent-browser CLI and lazy managed skill so ordinary coding contexts do not pay MCP schema overhead. Preserve Context7, model-router configuration, structured JSON conflict safety, idempotence, and unrelated OpenCode configuration.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Fresh `gb init` tool installation no longer adds or enables a Playwright MCP entry and does not add agent-browser as an MCP server
- [x] #2 The exact historical Ghostbox Playwright MCP entry is removed during upgrade only when it matches the known prior default configuration
- [x] #3 Customized, differently named, or otherwise user-owned Playwright MCP entries are preserved without deletion or modification
- [x] #4 Context7, the model-router plugin, standard agent task policy, unrelated MCP entries, and unrelated OpenCode configuration remain unchanged
- [x] #5 The migration is idempotent and retains existing malformed-structure and conflicting-managed-entry refusal behavior where still applicable
- [x] #6 Agent-browser CLI availability remains governed by the TASK-42 runtime/preflight contract rather than package installation or MCP startup during `gb init`
- [x] #7 Tests cover fresh configuration, exact legacy removal, customized Playwright preservation, unrelated MCP preservation, repeated initialization, malformed configuration, and managed artifact regeneration
- [x] #8 CLI help, README, AGENTS guidance, source templates, generated `.opencode` artifacts, and relevant Backlog durable docs no longer describe Playwright MCP as the Ghostbox default and consistently identify agent-browser CLI as the direct-check backend
- [x] #9 Final verification includes focused init/config tests plus the normal check, typecheck, test, and build commands required for tool configuration and emitted package changes
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Replace the fresh tools default with Context7 only and remove only the exact historical managed Playwright entry during structured OpenCode config upgrades. 2. Add focused migration, preservation, malformed-config, idempotence, and generated-artifact regression coverage while retaining the model-router and agent policy contracts. 3. Regenerate managed artifacts and synchronize any stale user-facing/durable guidance, then run focused and full required verification before finalization.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight reassessment: ready without subdivision. This remains one bounded structured-config migration task with focused preservation, idempotence, documentation, and full verification slices. It now depends on TASK-47, which transitively gates the complete replacement workflow.

Implemented Context7-only fresh tools configuration and an exact legacy Playwright-entry migration that preserves customized/differently named entries and existing Context7 conflict/malformed-structure safeguards. Regenerated root tools artifacts with gb init tools --force. Test disposition: update existing init coverage because this is a bounded config migration; added fresh, migration, preservation, idempotence, malformed, conflict, help, and managed-artifact assertions. Validation passed: focused tools tests (15), pnpm check, pnpm typecheck, pnpm test (153), pnpm build, and git diff --check. Direct UI decision: not-warranted; CLI/config/docs/tests only, browser not launched.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Retired the fresh Playwright MCP default and migrated only the exact historical entry, preserving custom/unrelated config, Context7, task policy, and model-router behavior. Regenerated the root tools config, updated README/help coverage, and passed focused tools tests plus pnpm check, typecheck, test (153), build, and diff check. Direct UI check was not warranted; no browser resources were created.
<!-- SECTION:FINAL_SUMMARY:END -->
