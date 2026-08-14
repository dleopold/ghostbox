---
id: TASK-95
title: Restore delegated commit command execution
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-14 05:04'
updated_date: '2026-08-14 05:33'
labels:
  - workflow
  - git
  - agents
dependencies: []
references:
  - src/features/forbin.ts
  - src/commands/global-profile.ts
  - test/init.test.ts
  - 'https://opencode.ai/docs/commands/#subtask'
modified_files:
  - src/features/forbin.ts
  - test/init.test.ts
  - test/global-profile.test.ts
priority: high
type: bug
ordinal: 153000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Restore the dedicated commit workflows to OpenCode child-subtask execution so invoking /commit or /commit-push does not replace the primary foreground turn. Preserve the workflows' approval boundaries and self-contained completion behavior while correcting the regression introduced when command-level subtask dispatch was disabled.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 /commit invokes the hidden gb-committer role as an OpenCode child subtask and returns its result to the primary session.
- [x] #2 /commit-push invokes the hidden gb-commit-pusher role as an OpenCode child subtask and returns its result to the primary session.
- [x] #3 Both workflows remain self-contained and do not initiate an additional continuation or implementation turn after reporting their result.
- [x] #4 Managed global-profile command and agent artifacts install with the corrected dispatch configuration without weakening existing managed-file migration safety.
- [x] #5 Focused init tests assert delegated dispatch for both commands and pass with pnpm vitest run test/init.test.ts.
- [ ] #6 The final summary includes a one-line documentation-drift assessment and follows Backlog finalization expectations.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Change the managed /commit and /commit-push command frontmatter to explicit child-subtask dispatch and align Forbin/commit-agent wording with result return plus stop-after-report behavior. 2. Update focused template regressions and add installed global-profile command/agent assertions while retaining existing hash, collision, and managed-file safety behavior. 3. Run init and global-profile suites, check, typecheck, full tests, build, and diff validation. 4. Obtain the required workflow-template safety review, reconcile any must-fix findings, classify documentation drift, and finalize every acceptance criterion with evidence.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented delegated command dispatch in src/features/forbin.ts: /commit and /commit-push now declare subtask: true, retain hidden commit-only agents, return reports to the primary session, and explicitly stop without continuation or resumed implementation. Updated test/init.test.ts and test/global-profile.test.ts to cover command frontmatter, self-contained behavior, and installed command/agent artifacts. Coverage disposition: update/add. Focused verification passed: init 215/215 and global-profile 33/33.

Verification complete. pnpm check and pnpm typecheck passed; pnpm build passed; focused init passed 215/215; focused global-profile passed 33/33; git diff --check passed. The first unsuppressed pnpm test run had only the known unrelated Node 24 DEP0190 stderr contamination in two agent-browser preflight assertions; the established NODE_OPTIONS=--no-deprecation pnpm test form then passed 885 tests with one scale-only skip. No generated repository-local command copies exist to synchronize; the global profile consumes the changed source templates directly.

Independent gb-reviewer finalization review passed with no must-fix, should-fix, nit, or question findings. It confirmed all implementation criteria, hidden/subagent and Task-deny boundaries, commit-only/push safety, installed-artifact coverage, and unchanged manifest/hash/collision protections. Documentation classification: source-generated-sync only for the managed source template and tests; no repository-local generated copies and no durable Backlog, decision, or AGENTS.md drift, so no Scribe handoff is required.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Restored /commit and /commit-push to explicit OpenCode child-subtask dispatch while retaining hidden commit-only agents, approval boundaries, push restrictions, and stop-after-report behavior in the primary session. Added focused template and global-profile installation assertions without changing manifest, hash, collision, alias, or ownership safety logic. Verification passed: init 215/215, global-profile 33/33, check, typecheck, build, diff-check, and the full suite at 885 passed with one scale-only skip under the established deprecation-warning suppression; independent review passed with no findings. Documentation drift: source-managed workflow guidance and tests are synchronized, with no durable Backlog, decision, AGENTS.md, or repository-local generated-artifact drift.
<!-- SECTION:FINAL_SUMMARY:END -->
