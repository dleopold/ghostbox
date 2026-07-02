---
id: TASK-13
title: Wire model tooling into Ghostbox init
status: Done
assignee:
  - '@forbin'
created_date: '2026-07-02 20:03'
updated_date: '2026-07-02 20:35'
labels: []
dependencies:
  - TASK-11
  - TASK-12
ordinal: 5000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Install and document the model management workflow through Ghostbox initialization once the repo config commands, full-screen TUI, and active-session plugin exist. This task should make the feature easy to discover in initialized repositories without overwriting unmanaged user configuration.

Scope:
- Update init wiring only after the standalone CLI and plugin behavior are proven.
- Preserve existing Ghostbox safety rules for managed templates and opencode config merging.
- Add guidance that persistent defaults require opencode restart, while the plugin handles active-process overrides.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 `gb init tools` or the appropriate init target installs/enables the model-router plugin without overwriting conflicting unmanaged plugin/config entries.
- [x] #2 Generated help text, command descriptions, or installed guidance make `gb model` and the active-session override workflow discoverable.
- [x] #3 Init tests assert expected plugin/config output and conflict behavior.
- [x] #4 Project guidance or durable docs are updated only if needed, with Scribe assessment before any durable documentation changes.
- [x] #5 Final verification includes `pnpm check`, `pnpm typecheck`, and `pnpm test`; `pnpm build` is run if CLI entrypoint or package shape changes.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Wire the managed model-router plugin template into the `tools` init target by writing `.opencode/plugin/gb-model-router.ts` with the standard managed-template safety guard.
2. Add discoverability through CLI descriptions and plugin tool descriptions already introduced by TASK-10/12, and verify generated plugin content is installed by init.
3. Add init tests for plugin installation, managed refresh, and unmanaged conflict refusal.
4. Apply the Scribe-approved durable guidance update for model management if practical via Backlog docs/AGENTS project guidance; otherwise record the assessment and rationale.
5. Run full final verification: `corepack pnpm check`, `corepack pnpm typecheck`, `corepack pnpm test`, and `corepack pnpm build` because CLI entrypoint/package output changed.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Wired the model-router plugin into the `tools` init target: `installTools` now writes `.opencode/plugin/gb-model-router.ts` using `writeManagedTemplate` and the model-router managed marker, so managed files refresh and unmanaged conflicts are refused. Added init tests for initial plugin install, managed refresh, unmanaged conflict refusal, and existing MCP config behavior. Updated project guidance in `AGENTS.md` with `gb model` TUI/scriptable commands, model management source files, persistent config path, restart requirement, and active-session plugin boundary. Final verification completed with `corepack pnpm check`, `corepack pnpm typecheck`, `corepack pnpm test`, and `corepack pnpm build`; all passed. Direct `pnpm` remains unavailable on PATH in this environment, so corepack pnpm was used.

Scribe final assessment requested additional durable docs beyond AGENTS.md. Updated `README.md` plus Backlog docs doc-1, doc-2, doc-3, and doc-4 through `backlog doc update` to cover `gb model`, persistent `.opencode/opencode.json` defaults, `gb-model-router` active-session overrides, managed plugin safety, restart/session boundaries, and model-management risks/glossary. Re-ran final verification after documentation updates: `corepack pnpm check`, `corepack pnpm typecheck`, `corepack pnpm test`, and `corepack pnpm build` all passed.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Wired model management into Ghostbox initialization by installing the managed `gb-model-router` opencode plugin from the `tools` target with managed-template conflict safety. Added init coverage for plugin install, managed refresh, and unmanaged conflict refusal. Updated README, AGENTS project guidance, and Backlog docs to document persistent `gb model` defaults versus temporary active-session overrides. Verified with `corepack pnpm check`, `corepack pnpm typecheck`, `corepack pnpm test`, and `corepack pnpm build`.
<!-- SECTION:FINAL_SUMMARY:END -->
