---
id: TASK-96
title: Broaden non-mutating Git permissions for managed agents
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-14 05:04'
updated_date: '2026-08-14 15:10'
labels:
  - permissions
  - git
  - agents
dependencies:
  - TASK-95
references:
  - src/features/permissions.ts
  - src/features/forbin.ts
  - test/init.test.ts
  - TASK-58
  - 'https://opencode.ai/docs/permissions/'
modified_files:
  - src/features/permissions.ts
  - src/features/forbin.ts
  - test/init.test.ts
priority: high
type: enhancement
ordinal: 154000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Reduce unnecessary OpenCode approval prompts by expanding the shared Git inspection permission policy used by managed agents. Most clearly non-mutating Git queries should run without approval, while ambiguous, state-changing, destructive, or privilege-sensitive operations remain approval-gated or denied. This immediate usability work does not replace the longer-term structured read-only tooling investigation in TASK-58.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Managed agents can run a documented broad set of non-mutating Git inspections covering repository state, diffs, history, objects, refs, branches, tags, stash and worktree inspection, submodule status, remote metadata, and configuration reads without approval prompts.
- [x] #2 Common read-only forms currently missing from the policy, including revision listing and comparison, commit or tag verification, and remote-ref inspection, are explicitly categorized and covered by focused tests.
- [x] #3 Permission patterns do not accidentally authorize branch or tag mutation, configuration writes, fetch or pull, checkout or switch, restore, reset, clean, stash mutation, worktree mutation, remote mutation, or history-rewriting commands.
- [x] #4 Commit and push mutations remain limited to their dedicated approved workflows; unusual or ambiguous Git commands continue to request permission rather than being silently broadened.
- [x] #5 Tests cover representative allowed and approval-gated command forms across every managed permission profile that consumes the shared safe Git policy, including last-match precedence.
- [x] #6 pnpm check, pnpm typecheck, and the relevant focused test suite pass.
- [x] #7 The final summary includes a one-line documentation-drift assessment and follows Backlog finalization expectations.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Replace broad Git prefix allows with categorized exact and space-delimited read forms, adding rev-list, range-diff, verify-commit, verify-tag, and ls-remote while restricting mixed read/write families to fixed inspection modes. 2. Add profile-ordered last-match guards for redirects, execution-capable read options, same-family branch/tag/config mutation attempts, wrappers, commit amend, and push scope; retain default-deny behavior for read-only/planning roles, normal commit authority for gb-committer, and exact configured-upstream push authority for gb-commit-pusher. 3. Add parser-faithful table tests for representative read categories, mutation/ambiguity fallbacks, and precedence across Forbin, task runner, builder, tester, Tela, Scribe, Icculus, four read-only workers, committer, and commit-pusher. 4. Run focused init tests, check, typecheck, full tests, build, and diff validation; obtain permission-safety review, reconcile findings, classify documentation drift, and finalize all criteria.

5. With explicit owner approval, preserve runtime-faithful wildcard tests by adding terminal exact denies for bare argument-required Backlog writer commands; this bounded prerequisite prevents interactive task/doc/decision mutation without changing argument-bearing authorized writes.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented the bounded permission expansion. SAFE_GIT_BASH_PERMISSIONS now documents categorized direct inspection forms with exact and argument-bearing rules, including rev-list, range-diff, verify-commit, verify-tag, and ls-remote; mixed branch/tag/ref/config/stash/worktree/remote families expose fixed read modes only. Added last-match ask/deny guards for direct Git redirects, execution-capable inspection options, appended mutation modes, wrappers, commit amend, and non-default push forms. Commit-only keeps terminal push denial; commit-push automatically allows only exact configured-upstream git push. Added a behavior-resolving 13-profile matrix covering all consumers, representative categories, mutation fallbacks, ambiguity, and dedicated commit/push precedence. Coverage disposition: update/add. Focused init verification passes 216/216.

Verification complete: focused init 216/216, focused global-profile 33/33, pnpm check, pnpm typecheck, NODE_OPTIONS=--no-deprecation pnpm test at 886 passed with one scale-only skip, pnpm build, and git diff --check all pass. The cumulative worktree intentionally retains TASK-95 changes in src/features/forbin.ts, test/init.test.ts, and test/global-profile.test.ts; TASK-96 adds src/features/permissions.ts plus bounded extensions to the shared Forbin/test files without overwriting the completed dependency baseline.

Review returned three must-fix findings. Exact OpenCode 1.18.18 source refutes the compound-command claim: shell.ts parses every command node and submits each source string separately, so a safe inspection plus reset/push cannot pass unless both resources pass. The amend abbreviation finding is valid and is remediated with a terminal git commit *--am* ask rule plus --am/--ame/--amen/--amend tests. The wildcard-model finding is valid; mirroring OpenCode dot-all and optional trailing-space-star semantics exposed a pre-existing unrelated Backlog writer issue: argument-bearing allow rules also match bare interactive backlog task create, contradicting existing tests and task-write safety guidance. Resolving that requires a bounded non-Git permission change or leaving the shared resolver knowingly inaccurate, so owner scope direction is required before continuing.

Owner approved the bounded runtime-semantics prerequisite. Added terminal exact denies for every bare argument-required Backlog writer command while preserving authorized argument-bearing writes. Updated the permission resolver to mirror OpenCode 1.18.18 optional trailing-space-star and dot-all matching; added explicit parsed-resource compound assertions based on shell.ts command-node collection. Remediated amend abbreviations with git commit *--am* ask and four abbreviation regressions. Post-remediation verification passes: init 216/216, global-profile 33/33, check, typecheck, full suite 886 passed with one scale-only skip, build, and diff-check.

Fresh independent review now passes with no remaining findings. The retained wrapper finding was cleared by placing conservative lexical Git asks before direct safe allows, covering whole-token/path quotes, empty-quote concatenation, common escapes, assignments, env/command/exec/time wrappers, and preserving git grep git plus git log --grep git as allowed reads. Four intended Forbin validator/evaluator helpers conservatively overlapped by the lexical guard are explicitly re-allowed after execution permissions. Final current-generation verification passes: init 216/216, global-profile 33/33, check, typecheck, full suite 886 passed with one scale-only skip, build, and diff-check. Documentation classification: source-generated-sync only; no durable Backlog doc, decision, or AGENTS.md guidance is stale, so no Scribe handoff is required.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Broadened managed-agent Git inspection permissions with categorized exact and argument-bearing read forms for repository state, diffs, history/revisions, objects, refs/signatures, branches/tags, stash/worktrees/submodules, remote metadata, and configuration. Added rev-list, range-diff, verify-commit, verify-tag, and ls-remote; constrained mixed read/write families; ask/deny-gated redirects, executable options and abbreviations, mutations, history rewrites, wrapped/quoted/escaped Git, commit amend, and non-default push forms; and preserved exact direct safe reads plus dedicated commit/push boundaries. With owner approval, added exact denies for bare argument-required Backlog writes exposed by the runtime-faithful OpenCode 1.18.18 matcher. Verified across all 13 consuming profiles with init 216/216, global-profile 33/33, check, typecheck, full suite 886 passed with one scale-only skip, build, diff-check, and a final independent review pass. Documentation drift: source-managed permission templates and tests are synchronized, with no durable Backlog document, decision, AGENTS.md, or repository-local generated-artifact drift.
<!-- SECTION:FINAL_SUMMARY:END -->
