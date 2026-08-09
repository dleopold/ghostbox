---
id: TASK-79.3
title: non-ghostbox-isolation
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 01:50'
updated_date: '2026-08-09 18:58'
labels: []
dependencies:
  - TASK-78
  - TASK-79.1
parent_task_id: TASK-79
ordinal: 106000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Forbin split child ID: non-ghostbox-isolation
Root task ID: TASK-79
Immediate parent task ID: TASK-79
Deterministic provenance: forbin-split:v1:0f7ab49d9fb342ed0b1168cd00d7040610cafbe3f0de6e5ffd43a0152591e97f

Outcome: Validate and implement dormant global workflow behavior so ordinary repositories and non-Ghostbox project behavior remain unaffected unless a Ghostbox workflow is invoked.

Delegated parent criteria: #7.

Scope exclusions:
- Do not broaden the supported global-profile command or repository initialization targets.
- Do not add browser or UI-check execution.

Verification expectations:
- Run focused non-Ghostbox isolation tests.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Parent criterion #7 under the owner-approved bounded interpretation: the built-in Plan and Build agents cannot automatically invoke Ghostbox subagents through Task; the profile does not set a Ghostbox default agent or startup action; explicit Ghostbox agent, command, direct subagent invocation, and explicit repository overrides remain available, while custom primary agents are outside the isolation guarantee.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Reuse the established standard-agent Task policy to add ordered Ghostbox deny rules for built-in Build and Plan in the effective global OpenCode configuration, without setting default_agent. 2. Extend global-profile ownership metadata and conservative install/remove handling so only Ghostbox-added policy fields are owned, conflicting user policy is refused, and unrelated global configuration is preserved. 3. Add focused non-Ghostbox isolation regressions covering clean and existing configuration, Build/Plan denial, explicit Ghostbox availability, conflicts, idempotence, removal, and repository override diagnostics. 4. Run the focused global-profile suite, check, typecheck, build when required, and diff validation; then finalize against the clarified criterion.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classification: blocked before implementation. Current OpenCode documentation states globally discovered subagents may be invoked automatically by primary agents based on descriptions; hidden agents remain Task-eligible, while hard task permissions are caller-side. Therefore static assertions that the profile creates no default_agent/config and commands require slash invocation cannot prove the literal criterion that Ghostbox workflows remain inactive unless explicitly invoked. Resolving this requires an owner choice between a strict opt-in isolation contract (with parent/scope revision for an enforceable activation gate) and a weaker no-default/no-startup/no-auto-command contract that acknowledges globally discoverable subagents may still be selected. No implementation files were changed for TASK-79.3.

Implemented the owner-approved bounded isolation policy in src/commands/global-profile.ts and test/global-profile.test.ts. Global install now appends a managed gb-* Task deny for built-in Build and Plan in the effective global JSON/JSONC source, preserves unrelated configuration/comments, refuses conflicting rules before artifact writes, records field-level ownership, and removes only rules/containers it added. Ghostbox remains unset as default and explicit commands/agents/subagents remain installed. Coverage classification: update. Focused verification passed: global-profile tests 20/20, pnpm check, and pnpm typecheck.

Final implementation verification passed: global-profile tests 21/21, pnpm check, pnpm typecheck, pnpm build, and git diff --check. Unsuppressed pnpm test reached 789/791 with only the two previously established unrelated Node v24 DEP0190 stderr failures in agent-browser-preflight; NODE_OPTIONS=--no-deprecation pnpm test passed 792/792. The final rule-ordering regression also confirms installation refuses an existing gb-* deny when a later Task rule could reactivate a Ghostbox worker.

Independent review requested changes on five bounded findings: Task-eligible scribe was not denied; effective multi-source rule ordering was not validated; reinstall could recreate formerly user-owned policy without updating ownership; created-file removal could discard later user comments; and manifest validation accepted impossible config.json ownership. Task remains In Progress for bounded remediation and fresh re-review.

Remediation pass 1 addressed all five reviewer keys in the owned source/test files. Plan/Build now deny both gb-* and Task-eligible scribe; install validates the final managed-rule suffix after effective config.json→opencode.json→opencode.jsonc merging; reinstall unions newly created fields into ownership; removal preserves user comments in a profile-created config; and manifests reject config.json as impossible managed ownership. Added focused regressions for each case. Focused global-profile tests pass 25/25 with check and typecheck.

Remediation pass 2 narrowed and resolved TASK79.3-CREATED-CONFIG-COMMENT-LOSS conservatively: before any artifact/configuration write, removal now refuses when user JSONC comments coexist with Ghostbox-owned policy fields because jsonc-parser cannot guarantee comment-safe nested deletion. Three regressions cover comments before a managed rule, between managed rules, and inside a managed-created container, each proving configuration, artifacts, and manifest remain unchanged. Focused tests pass 27/27 with check, typecheck, and diff-check.

Final validation after remediation passed: focused global-profile tests 27/27, pnpm check, pnpm typecheck, NODE_OPTIONS=--no-deprecation pnpm test 798/798, pnpm build, and git diff --check. Fresh independent re-review passed with all five prior finding keys resolved and no new findings. Documentation drift: no additional durable handoff in this child; README and durable global-profile ownership/isolation documentation remain explicitly assigned to TASK-79.5.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented bounded non-Ghostbox isolation for the managed global profile. Built-in Plan and Build now receive final effective Task denies for gb-* workers and Task-eligible Scribe without setting a Ghostbox default or startup action; explicit Ghostbox invocation and repository overrides remain available. Added conservative multi-source ordering, conflict, ownership, upgrade/removal, manifest, and JSONC comment-safety handling with 27 focused regressions. Independent review passed. Verified with check, typecheck, full tests 798/798 under the established Node deprecation suppression, build, and diff validation. Documentation drift remains assigned to TASK-79.5.
<!-- SECTION:FINAL_SUMMARY:END -->
