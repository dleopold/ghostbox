---
id: TASK-113
title: Add cross-client scoped model management with v2 hot apply
status: To Do
assignee: []
created_date: '2026-09-04 16:09'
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
- Register a /gb-model command surface on the server so both OpenCode clients can list and update settings.
- Provide equivalent Global and Repository scope choices in the TUI picker.
- Continue supporting standalone gb model commands as the non-live compatibility path.
- Persist repository changes in the actual repository OpenCode configuration and global changes in the actual effective global OpenCode configuration. Ghostbox ownership metadata may track managed fields, but no Ghostbox override or intermediary model-config file may become a source of truth.
- Preserve OpenCode v1 bootability and normal Ghostbox operation when the same global profile is used after switching back from v2.

## Command contract
The initial web-compatible surface is:
- /gb-model list [effective|global|local]
- /gb-model set <global|local> <target> <provider/model> [variant]
- /gb-model clear local <target>
- /gb-model reset global <target>

Targets include repository default, small model, and named agents where the underlying OpenCode configuration supports them. Variants apply only to named agents. Command results must be visible in the invoking session and state whether the value was persisted, became effective, remained shadowed, or was hot-applied.

## Compatibility boundary
Under v2, effective changes update live policy and the invoking session where applicable. Under v1, the integrated command and picker may be absent and live application may not work, but OpenCode must still start, Ghostbox agents must remain usable, and standalone gb model persistence must continue to work. No v2-only configuration shape may be required for v1 startup.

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
- [ ] #1 Under OpenCode v2, the TUI exposes a native model-management picker with explicit Global and Repository scope choices, while /gb-model commands expose the same persistence capability in both the web interface and TUI.
- [ ] #2 /gb-model list can report effective, global, and repository values for default, small-model, and named-agent targets, including model, agent variant where applicable, and the source that currently wins.
- [ ] #3 A repository-scoped update writes the real repository OpenCode configuration, preserves unrelated configuration, and refuses malformed, ambiguous, or later-shadowed repository edits rather than claiming success.
- [ ] #4 A global-scoped update writes the real effective global OpenCode configuration, preserves unrelated JSON or JSONC content, and reports when a repository or agent-file setting shadows the new global value.
- [ ] #5 Customizing a Ghostbox-managed global agent model or variant safely relinquishes ownership of only the changed field so later global-profile upgrades preserve it; resetting that target restores the current recommended value and returns the applicable field to managed ownership.
- [ ] #6 After a v2 write becomes effective, the server observes OpenCode config and agent-registry reload before reporting hot-apply success. A global write that remains shadowed is persisted but does not switch the active session.
- [ ] #7 An in-flight provider response is not interrupted or rebound. Subsequent provider turns in the invoking session use the newly effective model when its current agent or inherited default is affected, and newly launched subagents resolve the refreshed agent policy.
- [ ] #8 Existing unrelated sessions are not rewritten. The command response states that live session switching is limited to the invoking session and that other sessions retain their recorded selections.
- [ ] #9 Installing the extension in the shared Ghostbox global profile does not prevent the pinned production v1 release from starting and using Ghostbox. Under v1 the extension is inert or safely skipped, no v2-only config is required, and standalone gb model commands retain their restart-required behavior.
- [ ] #10 The managed global-profile lifecycle installs, upgrades, diagnoses, and removes the extension conservatively, with hash and ownership checks consistent with other Ghostbox-managed artifacts.
- [ ] #11 Invalid model references, invalid agent-only variants, unavailable models, RPC unavailability, reload timeout, write failures, and ownership conflicts produce concise actionable errors without partial success claims.
- [ ] #12 Focused automated verification demonstrates the shared persistence behavior, RPC validation and reload synchronization, invoking-session switching, command output, TUI state integration, global-profile ownership transitions, and boot compatibility against the supported v1 and v2 release lines.
- [ ] #13 User-facing guidance explains client availability, Global versus Repository precedence, shadowing, v2 hot-apply limits, v1 fallback behavior, and the recommendation to isolate v2 data/cache directories when testing back-and-forth releases.
<!-- AC:END -->
