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
