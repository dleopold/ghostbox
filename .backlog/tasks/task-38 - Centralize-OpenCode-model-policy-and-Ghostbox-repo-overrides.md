---
id: TASK-38
title: Separate global OpenCode defaults from Ghostbox repo model policy
status: To Do
assignee: []
created_date: '2026-07-09 23:59'
updated_date: '2026-07-10 00:55'
labels:
  - models
  - workflow
  - opencode
  - cli
dependencies: []
references:
  - ~/.config/opencode/opencode.json
priority: high
ordinal: 30000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Separate universal OpenCode model defaults from Ghostbox-specific agent routing so non-Ghostbox repositories remain clean and safe. Native `~/.config/opencode/opencode.json` should configure only global fallbacks, OpenCode built-in/system agents, provider options, and universally applicable behavior. It must not contain model-only entries for custom Ghostbox agent names: OpenCode materializes such entries in every repository as promptless `mode: all` agents with default permissions.

Ghostbox generated agent markdown remains the source of prompts, modes, permissions, visibility, step budgets, and managed metadata, but must omit provider-specific `model:` values and `reasoningEffort`. Ghostbox-specific model and reasoning policy must instead live in an installed repository `.opencode/opencode.json`, or in a separately designed Ghostbox user profile that is consumed conditionally only when Ghostbox is installed. The task must compare those two approaches and obtain owner approval before introducing a new global Ghostbox profile location or runtime mechanism.

Agreed starting policy: no fast models; `icculus` and `forbin` use Sol; `gb-builder`, `gb-tester`, `gb-task-runner`, and `gb-librarian` use Terra; `gb-scout`, `gb-committer`, and `gb-commit-pusher` use Luna. Global fallback and `small_model` should be reviewed for Terra and Luna respectively. Assignments for `gb-oracle`, `gb-reviewer`, `gb-forbin-loop`, Scribe, Designer, built-in Scout, and other system agents remain explicit owner decisions rather than assumptions.

This task also evaluates a Sol-orchestrator and Terra-executor Forbin workflow. The current mechanical delegation policy from TASK-35 must not be changed on general encouragement alone. Before any Forbin instruction edit is applied, present the exact proposed generated-instruction diff, rationale, delegation scenarios, and direct-execution escape hatches to the user and receive explicit approval. References: TASK-10, TASK-11, TASK-13, TASK-31, and TASK-35.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 The effective model-resolution contract is verified against the current OpenCode schema and `opencode debug config`/`opencode debug agent`, covering global defaults, same-name global agent settings, repo config, agent frontmatter, caller inheritance, command or session overrides where observable, and restart requirements.
- [ ] #2 `gb model list` and the full-screen TUI distinguish effective model, source, and repository override instead of reporting globally configured values as unset; behavior is covered by focused tests.
- [ ] #3 `gb model set <agent> <provider/model>` creates only a repository override, and a supported unset/reset operation removes that override so the agent returns to its effective global or caller-inherited model without disturbing unrelated config.
- [ ] #4 Precedence conflicts between `.opencode/opencode.json` and agent markdown are eliminated or surfaced accurately; the CLI and TUI do not claim an override is effective when OpenCode resolves another source.
- [ ] #5 Managed Ghostbox agent templates and regenerated project artifacts omit provider-specific `model:` pins and omit `reasoningEffort`; model and reasoning-effort policy is represented in the reviewed global OpenCode configuration instead.
- [ ] #6 A proposed global config diff covers the agreed no-fast Sol/Terra/Luna mapping, global fallback, `small_model`, built-in agents, same-name Ghostbox agents, variants or direct reasoning options, and unresolved agent assignments; the user explicitly approves the final mapping before `~/.config/opencode/opencode.json` is changed.
- [ ] #7 Legacy `provider.openai.models` overrides and empty `options` or `permission` objects are assessed against the current 5.6 catalog; only demonstrably redundant entries are removed, and intentionally retained compatibility entries are explained.
- [ ] #8 Before any Forbin instruction change, the exact proposed template diff is shown to the user with examples for a light direct task, a bounded delegated implementation slice, a distinct test slice, a `/forbin-loop` task-runner execution, and a case where nested delegation would add context loss; explicit user approval is recorded before applying the diff.
- [ ] #9 Any approved Forbin guidance keeps mechanical triggers, single-task semantics, parent ownership of planning and integration, final verification, scope boundaries, and direct execution for light or tightly coupled work; it does not mandate routine nested delegation by `gb-task-runner`.
- [ ] #10 Tests cover effective-source display, set and unset behavior, config preservation, generated markdown invariants, and any approved Forbin instruction behavior; normal verification includes focused Vitest coverage, `pnpm check`, `pnpm typecheck`, `pnpm test`, and `pnpm build` when emitted CLI or package behavior changes.
- [ ] #11 Final validation records resolved models for representative built-in and Ghostbox agents with `opencode debug agent <name>`, notes that OpenCode must restart after config-time changes, and includes a one-line documentation-drift assessment.
- [ ] #12 Final validation records resolved models for representative built-in and Ghostbox agents from both Ghostbox and non-Ghostbox directories, notes that OpenCode must restart after config-time changes, and includes a one-line documentation-drift assessment.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Verify current OpenCode merge behavior in Ghostbox and non-Ghostbox directories, including the observed creation of incomplete global custom agents, then map gaps in the existing repo-only `gb model` implementation.
2. Present the storage decision for owner approval: repository-local Ghostbox model policy only, or a conditional Ghostbox user profile that is invisible when Ghostbox is absent. Do not introduce a new profile location or plugin behavior before approval.
3. Extend model rows and persistence so CLI/TUI output reports effective values and sources and can remove repository model and reasoning overrides safely.
4. Remove hardcoded provider models and `reasoningEffort` from Ghostbox template sources, regenerate managed artifacts, place approved Ghostbox assignments in the chosen conditional or repository scope, and update structural tests.
5. Prepare two additional review artifacts in the normal task discussion rather than unmanaged files: the proposed native/global plus Ghostbox config diff, and the exact Forbin instruction diff with scenario analysis. Pause for explicit user approval before applying either reviewed change.
6. Apply only the approved mapping, storage mechanism, cleanup, and Forbin wording; preserve unresolved assignments as inherited or unchanged.
7. Run focused and full verification from Ghostbox and non-Ghostbox directories, inspect resolved agents, update Backlog notes and acceptance criteria, and report documentation drift. The implementing Forbin agent must validate or revise this advisory plan against current code before edits.
<!-- SECTION:PLAN:END -->
