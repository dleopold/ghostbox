---
id: TASK-113
title: Add cross-client scoped model management with v2 hot apply
status: To Do
assignee: []
created_date: '2026-09-04 16:09'
updated_date: '2026-09-04 16:10'
labels:
  - model
  - opencode
  - plugin
  - ui
dependencies: []
references:
  - src/commands/model.ts
  - src/commands/model-tui.ts
  - src/commands/global-profile.ts
  - src/features/model-policy.ts
  - test/init.test.ts
  - test/global-profile.test.ts
  - 'https://github.com/anomalyco/opencode/tree/v2'
  - 'https://github.com/anomalyco/opencode/blob/dev/CONTRIBUTING.md'
documentation:
  - doc-5
modified_files:
  - src/commands/model.ts
  - src/commands/model-tui.ts
  - src/commands/global-profile.ts
  - src/features/model-policy.ts
  - tsup.config.ts
  - package.json
  - test/init.test.ts
  - test/global-profile.test.ts
type: enhancement
ordinal: 171000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
## Outcome
Add a Ghostbox model-management capability that persists real OpenCode global or repository settings and applies effective changes live under OpenCode v2. The feature must be available through server-registered commands in both the web interface and TUI, with an additional native picker in the TUI.

## Scope
- Package one Ghostbox OpenCode extension with separate server, TUI, and shared RPC entrypoints.
- Register a `/gb-model` command surface on the server so both OpenCode clients can list and update settings.
- Provide equivalent Global and Repository scope choices in the TUI picker.
- Continue supporting standalone `gb model` commands as the non-live compatibility path.
- Persist repository changes in the actual repository OpenCode configuration and global changes in the actual effective global OpenCode configuration. Ghostbox ownership metadata may track managed fields, but no Ghostbox override or intermediary model-config file may become a source of truth.
- Preserve OpenCode v1 bootability and normal Ghostbox operation when the same global profile is used after switching back from v2.

## Command contract
The initial web-compatible surface is:
- `/gb-model list [effective|global|local]`
- `/gb-model set <global|local> <target> <provider/model> [variant]`
- `/gb-model clear local <target>`
- `/gb-model reset global <target>`

Targets include repository default, small model, and named agents where the underlying OpenCode configuration supports them. Variants apply only to named agents. For targets without a Ghostbox-recommended global value, global reset removes the explicit global override; for managed Ghostbox agent targets, global reset restores the current recommended value and ownership. Command results must be visible in the invoking session and state whether the value was persisted, became effective, remained shadowed, or was hot-applied.

## Compatibility boundary
Under v2, effective changes update live policy and the invoking session where applicable. Under v1, the integrated command and picker may be absent and live application may not work, but OpenCode must still start, Ghostbox agents must remain usable, and standalone `gb model` persistence must continue to work. No v2-only configuration shape may be required for v1 startup.

## Exclusions
- A custom Ghostbox UI embedded in the OpenCode web application.
- An upstream OpenCode RPC or web-plugin pull request.
- Interrupting an in-flight provider response.
- Rewriting every previously created session after a policy change.
- Restoring the retired Ghostbox loop runtime or introducing another intermediary runtime/config bridge.
- Browser automation unless a later requirement identifies a browser-only uncertainty.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Under OpenCode v2, the TUI exposes a native model-management picker with explicit Global and Repository scope choices, while `/gb-model` commands expose the same persistence capability in both the web interface and TUI.
- [ ] #2 `/gb-model list` can report effective, global, and repository values for default, small-model, and named-agent targets, including model, agent variant where applicable, and the source that currently wins.
- [ ] #3 A repository-scoped update writes the real repository OpenCode configuration, preserves unrelated configuration, and refuses malformed, ambiguous, or later-shadowed repository edits rather than claiming success.
- [ ] #4 A global-scoped update writes the real effective global OpenCode configuration, preserves unrelated JSON or JSONC content, and reports when a repository or agent-file setting shadows the new global value.
- [ ] #5 Customizing a Ghostbox-managed global agent model or variant safely relinquishes ownership of only the changed field so later global-profile upgrades preserve it; resetting that target restores the current recommended value and returns the applicable field to managed ownership.
- [ ] #6 After a v2 write becomes effective, the server observes OpenCode config and agent-registry reload before reporting hot-apply success. A global write that remains shadowed is persisted but does not switch the active session.
- [ ] #7 An in-flight provider response is not interrupted or rebound. Subsequent provider turns in the invoking session use the newly effective model when its current agent or inherited default is affected, and newly launched subagents resolve the refreshed agent policy.
- [ ] #8 Existing unrelated sessions are not rewritten. The command response states that live session switching is limited to the invoking session and that other sessions retain their recorded selections.
- [ ] #9 Installing the extension in the shared Ghostbox global profile does not prevent the pinned production v1 release from starting and using Ghostbox. Under v1 the extension is inert or safely skipped, no v2-only config is required, and standalone `gb model` commands retain their restart-required behavior.
- [ ] #10 The managed global-profile lifecycle installs, upgrades, diagnoses, and removes the extension conservatively, with hash and ownership checks consistent with other Ghostbox-managed artifacts.
- [ ] #11 Invalid model references, invalid agent-only variants, unavailable models, RPC unavailability, reload timeout, write failures, and ownership conflicts produce concise actionable errors without partial success claims.
- [ ] #12 Focused automated verification demonstrates the shared persistence behavior, RPC validation and reload synchronization, invoking-session switching, command output, TUI state integration, global-profile ownership transitions, and boot compatibility against the supported v1 and v2 release lines.
- [ ] #13 User-facing guidance explains client availability, Global versus Repository precedence, shadowing, v2 hot-apply limits, v1 fallback behavior, and the recommendation to isolate v2 data/cache directories when testing back-and-forth releases.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
## Draft Plan

This plan records researched seams and is advisory. The executor must verify assumptions against the current OpenCode v2 beta and supported v1 release before adopting them.

### Verified findings
- OpenCode v2 package resolution supports distinct `server`, `tui`, and `rpc` entrypoints through `Host.resolve`. Server plugins receive `ctx.rpc.register(...)`, and TUI plugins receive an `OpenCodeClient` whose `client.rpc(definition)` creates a typed, location-aware client over `POST /api/rpc/:rpcID/:method`.
- OpenCode v2 configuration owns filesystem watches. A relevant write causes config reload and `config.updated`; `ConfigAgentPlugin` debounces that signal, reloads parsed agent documents, calls the live agent registry reload, and emits `agent.updated`.
- Calling `agent.reload()` immediately after a file write is insufficient because it can rebuild from stale parsed config. The server operation should subscribe before writing and await the observed config/agent reload, with a bounded timeout and post-reload state check.
- `session.switchModel` records a session-specific model for subsequent provider turns and does not interrupt an already resolved provider request. It does not update agent policy or unrelated sessions.
- The v2 subagent tool resolves the selected agent from the live Agent service when launching work and chooses `agent.model ?? parent.model`. Reloaded agent policy therefore affects new subagent launches without rewriting existing child sessions.
- OpenCode v2 currently exposes plugin UI routes, slots, dialogs, and keymaps to TUI plugins only. There is no equivalent web-plugin UI surface. Server-registered commands are the supported client-neutral interaction seam for the initial web experience.
- Current Ghostbox model code in `src/commands/model.ts` already derives global, repository, agent-file, inherited, effective, and shadowing information. Its mutating path currently targets `.opencode/opencode.json` and always reports restart required.
- Current TUI state and rendering live in `src/commands/model-tui.ts`. Reuse its domain behavior where practical, but adapt presentation to native OpenCode TUI plugin dialogs, routes, keymaps, loading, validation, success, and error states.
- Current managed global defaults and field-level ownership live in `src/features/model-policy.ts` and `src/commands/global-profile.ts`. The manifest already records individually owned model and variant fields, which is the seam for relinquishing or restoring ownership.
- The production v1 plugin loader supports target-specific package entrypoints and server-only modules; the v2 server loader expects a v2 plugin definition. The exact dual-runtime server module shape and import boundary must be proven before the shared profile begins installing it. Static imports of v2-only package exports must not run on the v1 path.
- OpenCode requires an issue first and core-team design review for upstream UI or core product features. This task avoids an upstream feature because v2 RPC and TUI extension points already exist.

### Recommended implementation sequence
1. Build a minimal compatibility fixture proving that one installed package can be loaded safely by the pinned production v1 release and activated by the v2 beta. Keep the v1 server behavior inert and ensure v1 never resolves v2-only imports. Stop before changing profile installation if this proof fails, and redesign the entrypoint boundary rather than weakening the v1 requirement.
2. Extract or extend a shared model-configuration service from `src/commands/model.ts`. Model explicit Global and Repository scopes, effective precedence, agent-file shadowing, default/small/agent targets, variant validation, and structured results independently of CLI or plugin presentation.
3. Add targeted JSON/JSONC mutation for the selected real OpenCode source. Preserve unrelated fields and comments where the chosen source permits them. Retain malformed-shape, ambiguous-agent, and shadowing guards. Do not create another persistent override source.
4. Extend global-profile ownership transitions. A custom write removes only changed Ghostbox-owned model or variant fields from ownership metadata. A managed reset restores the current policy value and ownership. Unmanaged global default or small-model reset removes the explicit override without inventing Ghostbox ownership.
5. Define portable RPC schemas in the shared `rpc` entrypoint for list and apply operations, including structured validation and operational errors. Keep definitions presentation-neutral and location-scoped.
6. Implement the v2 server entrypoint. Register the RPC handlers and the `gb-model` command. Parse command arguments strictly, invoke the shared service, return results through a concise synthetic session message, and make cancellation and timeout behavior explicit.
7. For effective v2 writes, subscribe to reload evidence before persistence, wait for the refreshed Agent view, and compare the requested target with live effective state. Switch only the invoking session when its current agent or inherited default is affected. Never interrupt active execution and never claim hot application for a shadowed or timed-out change.
8. Implement the v2 TUI entrypoint using native OpenCode plugin APIs. Provide a discoverable command or route, explicit scope selection, current/effective/source columns, provider/model/variant selection, reset or clear actions, validation, disabled and loading states, and concise completion feedback. The TUI calls the same RPC contract as the web-compatible server command.
9. Add the packaged extension to the managed global profile only after compatibility proof succeeds. Extend manifest hashing, upgrade, diagnosis, removal, and conservative ownership checks. Do not register a v1 TUI plugin in its separate TUI config.
10. Update standalone `gb model` wording so non-live execution remains honest, while preserving existing command compatibility. Add user guidance for web commands, TUI availability, scope precedence, session limits, v1 fallback, and isolated v2 data/cache directories during rollback testing.
11. Verify focused model persistence and provenance behavior, RPC schema and reload ordering, command responses, TUI state transitions, current-session switching, subagent resolution, profile lifecycle, and clean startup under pinned v1 and v2 versions. Run the normal repository checks and build because CLI entrypoints, build output, and installed package shape are affected.

### Relevant OpenCode seams
- `packages/plugin/src/host.ts`: server/TUI/RPC entrypoint resolution.
- `packages/core/src/plugin/module.ts` and `packages/core/src/plugin/host.ts`: v2 server plugin loading and host services.
- `packages/plugin/src/effect/rpc.ts`, `packages/plugin/src/promise/rpc.ts`, and `packages/client/src/promise/rpc.ts`: typed RPC registration and clients.
- `packages/protocol/src/groups/rpc.ts` and `packages/server/src/handlers/rpc.ts`: location-scoped RPC transport.
- `packages/core/src/config.ts` and `packages/core/src/config/plugin/agent.ts`: watched reload path.
- `packages/core/src/session/session.ts` and `packages/core/src/tool/plugin/subagent.ts`: session-local model switching and new-subagent model selection.
- `packages/plugin/src/tui/context.ts` and `packages/tui/src/plugin/context.tsx`: native v2 TUI plugin context.

### Approaches ruled out
- Do not propose another OpenCode RPC mechanism; v2 already provides one.
- Do not build a Ghostbox web application or patch the OpenCode web app for the initial release; command-based web support satisfies the accepted scope.
- Do not use `session.switchModel` as the source of truth; it neither persists policy nor updates future subagent resolution.
- Do not use a Ghostbox intermediary model file as a message bus or override layer; persist directly to OpenCode config and treat profile metadata only as ownership records.
- Do not call `agent.reload()` immediately after writing and assume success; wait for the config-owned reload path and verify effective state.
- Do not mutate all recorded sessions. Limit immediate switching to the invoking session and report that boundary.
- Do not install a v2-only module into the shared profile until pinned v1 startup has been demonstrated.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
The accepted product decision is command-based web support plus a richer v2 TUI picker. A custom web UI is intentionally deferred. Browser inspection is unnecessary unless implementation later exposes a concrete browser-only uncertainty.

For rollback testing, share the normal OpenCode configuration so both releases see the Ghostbox profile, but recommend separate `XDG_DATA_HOME` and `XDG_CACHE_HOME` values for the v2 beta so OpenCode session/database or cache migrations cannot damage the v1 rollback path. This isolation is operational guidance, not an additional model-config source.

Successful finalization requires objective verification evidence, a terminal task summary, and `backlog task complete TASK-113` after implementation and review are complete.
<!-- SECTION:NOTES:END -->
