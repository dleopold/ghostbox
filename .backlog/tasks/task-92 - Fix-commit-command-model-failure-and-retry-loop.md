---
id: TASK-92
title: Fix commit command model failure and retry loop
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-09 19:26'
updated_date: '2026-08-09 19:30'
labels: []
dependencies: []
type: bug
ordinal: 142000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Restore reliable /commit and /commit-push execution after the configured DeepSeek model began returning a region-gated 403 with zero tokens/tool calls, and remove the synthetic subtask continuation path that amplified the empty result into repeated dispatches. Preserve hidden commit-only agent permissions and unrelated worktree changes.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The repository model overrides for gb-committer and gb-commit-pusher use an accessible supported model and variant consistent with the source model policy
- [x] #2 /commit and /commit-push execute their selected hidden commit agent directly without creating a command subtask or synthetic parent continuation
- [x] #3 Commit agents remain unavailable to ordinary Task delegation and retain their commit-only and push boundaries
- [x] #4 Generated artifacts, README guidance, and automated tests match the direct terminal command contract
- [x] #5 Focused and full verification pass, and the user is told to restart OpenCode before runtime smoke testing
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Restore gb-committer and gb-commit-pusher repository overrides to the existing source-policy default openai/gpt-5.6-luna low. 2. Keep both agents hidden subagents with Task denied, but set their slash commands to subtask: false so OpenCode executes the named agent directly and returns errors/results in the visible turn. 3. Replace stale synthetic-continuation wording in source and generated guidance, regenerate only the affected checked-in artifacts, and update README/tests. 4. Run focused template/model/global-profile tests, check, typecheck, full tests, build, and diff validation; obtain review if warranted, then finalize with restart and smoke-test guidance.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented the bounded fix. Exported failed child sessions proved gb-committer never received tokens or ran tools because opencode-go/deepseek-v4-flash returned a non-retryable region-gated 403. Restored gb-committer and gb-commit-pusher repository overrides to the source-policy default openai/gpt-5.6-luna low. Changed /commit and /commit-push to subtask: false while keeping both agents hidden subagents with Task denied, and synchronized source/generated guidance, README, and focused assertions. Coverage classification: update. Focused commit/init tests, check, typecheck, and diff-check pass.

Final verification passed: focused commit/init tests 2/2, full init tests 204/204, global-profile tests 27/27, pnpm check, pnpm typecheck, NODE_OPTIONS=--no-deprecation pnpm test 798/798, pnpm build, model list resolution, and git diff --check. Effective model output confirms gb-committer and gb-commit-pusher use openai/gpt-5.6-luna low. Documentation classification: source-generated-sync only; source, generated artifacts, README, and tests are synchronized with no durable Scribe handoff. Runtime smoke remains intentionally deferred until the required OpenCode restart.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Fixed /commit and /commit-push failures by replacing the region-gated DeepSeek repository overrides with the source-policy Luna/low model and routing both named hidden commit agents directly with subtask: false. Preserved Task-deny, commit-only, and push safety boundaries; synchronized source/generated artifacts, README, and tests. Verified focused tests, init 204/204, global-profile 27/27, full suite 798/798, check, typecheck, build, effective model resolution, and diff validation. Restart OpenCode before smoke-testing either command. Documentation drift: none beyond synchronized source/generated guidance.
<!-- SECTION:FINAL_SUMMARY:END -->
