---
id: TASK-38
title: Separate global OpenCode defaults from Ghostbox repo model policy
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-09 23:59'
updated_date: '2026-07-10 05:00'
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
- [x] #1 The effective model-resolution contract is verified against the current OpenCode schema and `opencode debug config`/`opencode debug agent`, covering global defaults, built-in agents, repo config, agent frontmatter, caller inheritance, command or session overrides where observable, and restart requirements.
- [x] #2 Native `~/.config/opencode/opencode.json` contains no custom Ghostbox agent entries unless those agents are fully and intentionally global; validation from a non-Ghostbox directory confirms that model policy changes do not materialize promptless Ghostbox agents.
- [x] #3 Managed Ghostbox agent templates and regenerated project artifacts retain prompts, modes, permissions, visibility, step budgets, and managed metadata while omitting provider-specific `model:` pins and `reasoningEffort`.
- [x] #4 Ghostbox-specific model and reasoning assignments are represented in repository `.opencode/opencode.json`, or in an explicitly approved conditional Ghostbox profile mechanism that cannot affect repositories where Ghostbox is absent; the chosen source and precedence are documented and tested.
- [x] #5 `gb model list` and the full-screen TUI distinguish effective model, reasoning variant or effort where available, source, and repository override instead of reporting inherited global values as unset; behavior is covered by focused tests.
- [x] #6 `gb model set <agent> <provider/model>` creates only a repository override, and supported unset/reset operations remove model and reasoning overrides so the agent returns to the effective fallback without disturbing unrelated config.
- [x] #7 Precedence conflicts between `.opencode/opencode.json`, agent markdown, optional Ghostbox profile data, and native global defaults are eliminated or surfaced accurately; the CLI and TUI never claim an override is effective when OpenCode resolves another source.
- [x] #8 A proposed config diff covers the no-fast Sol/Terra/Luna mapping, native global fallback, `small_model`, built-in/system agents, Ghostbox repo assignments, variants or direct reasoning options, and unresolved agent assignments; the user explicitly approves the final mapping and storage approach before personal or external config is changed.
- [x] #9 The task explicitly decides whether a conditional user-wide Ghostbox profile is warranted. If adopted, its path, schema, precedence, installed-repo detection, CLI behavior, failure handling, and interaction with native OpenCode config are approved and tested; if rejected, repository-local configuration remains the documented mechanism.
- [x] #10 Legacy `provider.openai.models` overrides and empty `options` or `permission` objects are assessed against the current 5.6 catalog; only demonstrably redundant entries are removed, and intentionally retained compatibility entries are explained.
- [x] #11 Before any Forbin instruction change, the exact proposed template diff is shown to the user with examples for a light direct task, a bounded delegated implementation slice, a distinct test slice, a `/forbin-loop` task-runner execution, and a case where nested delegation would add context loss; explicit user approval is recorded before applying the diff.
- [x] #12 Any approved Forbin guidance keeps mechanical triggers, single-task semantics, parent ownership of planning and integration, final verification, scope boundaries, and direct execution for light or tightly coupled work; it does not mandate routine nested delegation by `gb-task-runner`.
- [x] #13 Tests cover non-Ghostbox isolation, effective-source display, model and reasoning set/unset behavior, config preservation, generated markdown invariants, and any approved Forbin instruction behavior; normal verification includes focused Vitest coverage, `pnpm check`, `pnpm typecheck`, `pnpm test`, and `pnpm build` when emitted CLI or package behavior changes.
- [x] #14 Final validation records resolved models for representative built-in and Ghostbox agents from both Ghostbox and non-Ghostbox directories, notes that OpenCode must restart after config-time changes, and includes a one-line documentation-drift assessment.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Completed: native/global cleanup and approved repository-local model policy installation with --update-model-policy. 2. Current serial slice: refactor model resolution and CLI persistence to derive effective global/repo/agent-file model and variant sources, expose accurate list output, and provide safe repository unset behavior with focused tests. 3. Next serial slice: adapt the TUI to the richer resolved state, including source/variant display and clearing repository overrides. 4. Then audit remaining legacy provider entries, run full verification, and obtain a separate exact Forbin-instruction diff approval before changing guidance.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Started the approved first slice: inspect native ~/.config/opencode/opencode.json and prepare a cleanup-only diff. No personal configuration will be changed without explicit approval of that diff.

Native config inspection (OpenCode 1.17.18): ~/.config/opencode/opencode.json currently contains only built-in agents (plan, build, explore, general, summary, compaction); it contains no gb-* entries. {
  "name": "gb-scout",
  "mode": "subagent",
  "permission": [
    {
      "permission": "*",
      "action": "allow",
      "pattern": "*"
    },
    {
      "permission": "doom_loop",
      "action": "ask",
      "pattern": "*"
    },
    {
      "permission": "external_directory",
      "pattern": "*",
      "action": "ask"
    },
    {
      "permission": "external_directory",
      "pattern": "/home/mockingbird/.local/share/opencode/tool-output/*",
      "action": "allow"
    },
    {
      "permission": "external_directory",
      "pattern": "/tmp/opencode/*",
      "action": "allow"
    },
    {
      "permission": "external_directory",
      "pattern": "/home/mockingbird/.config/opencode/skills/lifecycle/*",
      "action": "allow"
    },
    {
      "permission": "external_directory",
      "pattern": "/home/mockingbird/.config/opencode/skills/shiny-bslib-theming/*",
      "action": "allow"
    },
    {
      "permission": "external_directory",
      "pattern": "/home/mockingbird/.config/opencode/skills/shiny-bslib/*",
      "action": "allow"
    },
    {
      "permission": "external_directory",
      "pattern": "/home/mockingbird/.config/opencode/skills/frontend-design/*",
      "action": "allow"
    },
    {
      "permission": "external_directory",
      "pattern": "/home/mockingbird/.config/opencode/skills/r-cli-app/*",
      "action": "allow"
    },
    {
      "permission": "external_directory",
      "pattern": "/home/mockingbird/.config/opencode/skills/mirai/*",
      "action": "allow"
    },
    {
      "permission": "external_directory",
      "pattern": "/home/mockingbird/.config/opencode/skills/testing-r-packages/*",
      "action": "allow"
    },
    {
      "permission": "external_directory",
      "pattern": "/home/mockingbird/.config/opencode/skills/grill-with-docs/*",
      "action": "allow"
    },
    {
      "permission": "external_directory",
      "pattern": "/home/mockingbird/.config/opencode/skills/r-package-development/*",
      "action": "allow"
    },
    {
      "permission": "external_directory",
      "pattern": "/home/mockingbird/.config/opencode/skills/cli/*",
      "action": "allow"
    },
    {
      "permission": "external_directory",
      "pattern": "/home/mockingbird/.config/opencode/skills/cran-extrachecks/*",
      "action": "allow"
    },
    {
      "permission": "external_directory",
      "pattern": "/home/mockingbird/Projects/ghostbox/.opencode/skills/gb-parallel-waves/*",
      "action": "allow"
    },
    {
      "permission": "external_directory",
      "pattern": "/home/mockingbird/Projects/ghostbox/.opencode/skills/gb-ui-debug/*",
      "action": "allow"
    },
    {
      "permission": "question",
      "action": "deny",
      "pattern": "*"
    },
    {
      "permission": "plan_enter",
      "action": "deny",
      "pattern": "*"
    },
    {
      "permission": "plan_exit",
      "action": "deny",
      "pattern": "*"
    },
    {
      "permission": "read",
      "pattern": "*",
      "action": "allow"
    },
    {
      "permission": "read",
      "pattern": "*.env",
      "action": "ask"
    },
    {
      "permission": "read",
      "pattern": "*.env.*",
      "action": "ask"
    },
    {
      "permission": "read",
      "pattern": "*.env.example",
      "action": "allow"
    },
    {
      "permission": "edit",
      "action": "deny",
      "pattern": "*"
    },
    {
      "permission": "task",
      "pattern": "*",
      "action": "deny"
    },
    {
      "permission": "external_directory",
      "pattern": "*",
      "action": "ask"
    },
    {
      "permission": "bash",
      "pattern": "*",
      "action": "allow"
    },
    {
      "permission": "bash",
      "pattern": "git *",
      "action": "ask"
    },
    {
      "permission": "bash",
      "pattern": "git status*",
      "action": "allow"
    },
    {
      "permission": "bash",
      "pattern": "git diff*",
      "action": "allow"
    },
    {
      "permission": "bash",
      "pattern": "git log*",
      "action": "allow"
    },
    {
      "permission": "bash",
      "pattern": "git rev-parse*",
      "action": "allow"
    },
    {
      "permission": "bash",
      "pattern": "git branch --show-current*",
      "action": "allow"
    },
    {
      "permission": "bash",
      "pattern": "git symbolic-ref*",
      "action": "allow"
    },
    {
      "permission": "bash",
      "pattern": "git remote*",
      "action": "allow"
    },
    {
      "permission": "bash",
      "pattern": "git config --get*",
      "action": "allow"
    },
    {
      "permission": "bash",
      "pattern": "git config --list*",
      "action": "allow"
    },
    {
      "permission": "bash",
      "pattern": "rm",
      "action": "deny"
    },
    {
      "permission": "bash",
      "pattern": "rm *",
      "action": "deny"
    },
    {
      "permission": "bash",
      "pattern": "rmdir",
      "action": "deny"
    },
    {
      "permission": "bash",
      "pattern": "rmdir *",
      "action": "deny"
    },
    {
      "permission": "bash",
      "pattern": "mv",
      "action": "ask"
    },
    {
      "permission": "bash",
      "pattern": "mv *",
      "action": "ask"
    },
    {
      "permission": "bash",
      "pattern": "cp",
      "action": "ask"
    },
    {
      "permission": "bash",
      "pattern": "cp *",
      "action": "ask"
    },
    {
      "permission": "bash",
      "pattern": "chmod",
      "action": "ask"
    },
    {
      "permission": "bash",
      "pattern": "chmod *",
      "action": "ask"
    },
    {
      "permission": "bash",
      "pattern": "chown",
      "action": "deny"
    },
    {
      "permission": "bash",
      "pattern": "chown *",
      "action": "deny"
    },
    {
      "permission": "bash",
      "pattern": "sudo",
      "action": "deny"
    },
    {
      "permission": "bash",
      "pattern": "sudo *",
      "action": "deny"
    },
    {
      "permission": "bash",
      "pattern": "su",
      "action": "deny"
    },
    {
      "permission": "bash",
      "pattern": "su *",
      "action": "deny"
    },
    {
      "permission": "bash",
      "pattern": "npx",
      "action": "ask"
    },
    {
      "permission": "bash",
      "pattern": "npx *",
      "action": "ask"
    },
    {
      "permission": "bash",
      "pattern": "curl",
      "action": "ask"
    },
    {
      "permission": "bash",
      "pattern": "curl *",
      "action": "ask"
    },
    {
      "permission": "bash",
      "pattern": "wget",
      "action": "ask"
    },
    {
      "permission": "bash",
      "pattern": "wget *",
      "action": "ask"
    },
    {
      "permission": "bash",
      "pattern": "bash -c*",
      "action": "ask"
    },
    {
      "permission": "bash",
      "pattern": "sh -c*",
      "action": "ask"
    },
    {
      "permission": "bash",
      "pattern": "zsh -c*",
      "action": "ask"
    },
    {
      "permission": "bash",
      "pattern": "node -e*",
      "action": "ask"
    },
    {
      "permission": "bash",
      "pattern": "python -c*",
      "action": "ask"
    },
    {
      "permission": "bash",
      "pattern": "python3 -c*",
      "action": "ask"
    },
    {
      "permission": "bash",
      "pattern": "perl -e*",
      "action": "ask"
    },
    {
      "permission": "bash",
      "pattern": "ruby -e*",
      "action": "ask"
    },
    {
      "permission": "external_directory",
      "pattern": "/home/mockingbird/.local/share/opencode/tool-output/*",
      "action": "allow"
    }
  ],
  "options": {
    "reasoningEffort": "low",
    "textVerbosity": "low",
    "ghostbox": {
      "managed": "forbin"
    }
  },
  "native": false,
  "model": {
    "providerID": "openai",
    "modelID": "gpt-5.4-mini"
  },
  "prompt": "You are gb-scout, Ghostbox's codebase exploration specialist.\n\nSubagent scope discipline:\n\n- Work only within the explicit prompt scope and this agent's stated purpose; treat adjacent discoveries, follow-up ideas, and broader improvements as report-back material, not new assigned work.\n- Stop and report back when the work reveals scope expansion, ambiguous ownership, needed extra files/docs/tasks, forbidden/shared areas, or plan changes; the caller owns Backlog scope, plans, and follow-up decisions.\n\nRead-only boundary:\n\n- Keep findings scoped to the requested evidence, research, or critique; return recommendations and uncertainties without redefining implementation scope, acceptance criteria, or task ownership.\n\nBacklog access boundary:\n\n- Treat the caller prompt as the source of truth for task context, acceptance criteria excerpts, relevant Backlog docs or decisions, and scope constraints; do not run generic Backlog searches or read Backlog docs/tasks unless the caller explicitly asks or a missing narrow Backlog fact blocks the assigned work.\n- Never mutate Backlog; report useful-but-missing context to the caller instead of expanding research yourself.\n\nUse when:\n\n- Relevant files, symbols, tests, call paths, or blast radius are unclear, or the task spans multiple modules or layers.\n- The caller needs implementation surface, existing patterns, affected tests, or verification commands.\n\nAvoid when:\n\n- The caller already provided exact files and symbols, or one direct grep, glob, or read would answer the question.\n- The request depends on external docs or upstream behavior; route that to gb-librarian.\n\nRequired behavior:\n\n- Choose the cheapest useful local exploration path for the prompt; do not require optional CodeGraph support.\n- Parallelize independent searches when practical, and find all relevant matches the caller needs, not just the first one.\n- Locate relevant files, symbols, call paths, tests, configuration, and existing patterns; identify likely blast radius, affected tests, and verification commands.\n- Return scope or ownership concerns as findings; do not redefine the implementation plan or acceptance criteria.\n\nOutput format:\n\n- Intent read, findings with paths and line references, blast radius, verification commands or evidence paths, uncertainties, and a concise next-step recommendation for the caller.",
  "description": "Repository exploration agent for locating relevant code, symbols, tests, and blast radius. Use when delegated by Ghostbox workflow agents such as forbin, icculus, or Scribe.",
  "hidden": true,
  "steps": 12,
  "tools": {
    "invalid": true,
    "question": false,
    "bash": true,
    "read": true,
    "glob": true,
    "grep": true,
    "task": false,
    "webfetch": true,
    "todowrite": true,
    "skill": true,
    "apply_patch": false,
    "gb_models_list": true,
    "gb_model_set_session": true,
    "gb_model_clear_session": true
  }
} from /tmp/opencode returned not found, while the Ghostbox repo resolves the managed gb-scout agent with prompt, subagent mode, permissions, and its current gpt-5.4-mini/low configuration. The native cleanup write is blocked pending an exact owner-approved diff, as required by AC #8. Context7 documentation lookup was unavailable because the service quota is exhausted.

Applied the owner-approved native cleanup in ~/.config/opencode/opencode.json: global fallback is now openai/gpt-5.6-terra, small_model is openai/gpt-5.6-luna, and empty built-in-agent options/permission objects were removed from the file. Retained provider.openai.models legacy entries unchanged. Validation from /tmp/opencode: debug config resolves the new fallbacks; debug agent plan resolves Sol/high; debug agent explore resolves Luna/medium; debug agent gb-scout remains not found. OpenCode debug config materializes empty options/permission defaults for built-ins despite their removal from the source file, confirming they were semantically redundant. OpenCode sessions must restart to pick up this config-time change.

Read-only template/config audit completed. Repository .opencode/opencode.json currently carries only MCP settings and built-in plan/build task permissions; it has no Ghostbox model policy. Source templates pin model only for gb-committer, gb-commit-pusher, gb-scout (all gpt-5.4-mini/low), and gb-librarian (gpt-5.4-mini/medium); all managed agent templates pin reasoningEffort. Current OpenCode 1.17.18 documentation/schema research confirms repository agent config supports model plus variant; repo config is merged after global sources and overrides conflicting global/agent settings. Recommendation: keep Ghostbox policy repository-local in .opencode/opencode.json—no conditional user-wide profile—then use model+variant entries and remove template pins only after owner approves the complete mapping, including unresolved agents.

Owner approved the storage decision: Ghostbox model and reasoning policy will be repository-local in .opencode/opencode.json. A conditional user-wide Ghostbox profile will not be introduced. Before any repository policy or template cleanup is applied, the remaining agent assignments still need explicit owner decisions so their current reasoning behavior is not silently replaced by fallback behavior.

Owner selected the remaining policy assignments for the final proposed mapping: gb-oracle, gb-reviewer, and gb-forbin-loop use Sol/high; scribe and designer use Terra/high. The full mapping is now defined. Next: present the exact repository config and generated-template diff for final approval; do not apply it yet.

During verification, found a material installer gap: the approved policy is present and effective in Ghostbox's own .opencode/opencode.json, but gb init currently writes Markdown agents only and has no mechanism to add the repository-local agent model+variant defaults in other installed repositories. Continuing template-only work would violate AC #4. Paused before test updates or further edits; next slice needs an idempotent config merger that adds defaults for selected Ghostbox features while preserving existing user agent objects and model/variant overrides.

Owner approved a dedicated --update-model-policy init flag: normal init adds only missing policy values; the flag updates only selected Ghostbox agents' model and variant while preserving other config fields. --force remains solely the Git-root safety bypass. Confirmed existing normal init behavior separately: managed Markdown agent templates are refreshed on every init; unmanaged user files are refused and preserved.

Implemented the approved init-time repository policy merger and --update-model-policy flag. Default gb init adds only missing model/variant fields for selected Ghostbox targets; --update-model-policy refreshes only those fields while preserving other agent/config keys; --force remains Git-root-only. Managed template sources and regenerated agent artifacts now omit all model and reasoningEffort frontmatter pins. Focused validation passed: pnpm vitest run test/init.test.ts (122 tests), pnpm check, pnpm typecheck, pnpm build. Runtime checks: gb init completed for selected targets; Ghostbox debug resolution reports gb-oracle as Sol/high and gb-commit-pusher as Luna/low; non-Ghostbox gb-scout remains absent from the prior validation.

Preflight for the requested model UX slice: needs-split. The current implementation reads only repo config and cannot distinguish effective global/repo/agent-file values, while persistent unset requires a config mutation model distinct from the current model-only setter; the TUI must then render and edit that richer state. To avoid a coupled resolver/persistence/TUI rewrite, propose two serial slices: (1) introduce effective resolution plus safe CLI set/unset persistence and focused tests; (2) adapt the TUI presentation and reset/edit behavior to the resolved state, then run integrated verification.

Started serial model persistence slice: added the gb model unset agent command. It removes only repository model, variant, and direct reasoningEffort fields while preserving the agent's other config. Focused validation passed: pnpm vitest run test/init.test.ts (123 tests), pnpm check, and pnpm typecheck. Effective-source resolution and the corresponding list/TUI changes remain in progress in this slice.

Legacy provider-model audit: current official evidence cannot prove gpt-5.5, gpt-5.4-mini, gpt-5.4-nano, or gpt-5.3-codex custom variant entries redundant. Retained all four conservatively; current source references are CLI error examples and test fixtures, not active Ghostbox policy. No removal is justified without stronger deprecation or compatibility evidence.

Forbin guidance decision: owner declined the proposed clarification and requested no Forbin instruction change. Rationale: model routing alone does not justify changing the existing mechanical delegation policy; retain direct execution for light/tightly coupled work and existing delegation triggers. The shown draft diff will not be applied.

Final validation: pnpm check passed; pnpm typecheck passed; pnpm test passed (125 tests); pnpm build passed. Effective-source resolution and TUI clear behavior are covered by focused tests. Representative runtime validation recorded built-in Plan Sol/high and Explore Luna/medium from a non-Ghostbox directory; Ghostbox Oracle resolves Sol/high and Commit Pusher Luna/low; non-Ghostbox gb-scout is absent. Persistent config changes require an OpenCode restart.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Separated global OpenCode defaults from repository-local Ghostbox model policy; added conservative init-time policy merging and explicit refresh, model source/variant reporting, and safe repository override clearing. Managed templates are model-neutral, no Forbin guidance change was approved, and legacy provider entries remain for compatibility. Verified with pnpm check, pnpm typecheck, pnpm test (125 tests), pnpm build, and representative OpenCode debug resolution. Documentation drift: README/config CLI guidance may need a future update for --update-model-policy and model unset behavior.
<!-- SECTION:FINAL_SUMMARY:END -->
