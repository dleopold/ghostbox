---
id: TASK-95
title: Restore delegated commit command execution
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-14 05:04'
updated_date: '2026-08-14 05:27'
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
- [ ] #1 /commit invokes the hidden gb-committer role as an OpenCode child subtask and returns its result to the primary session.
- [ ] #2 /commit-push invokes the hidden gb-commit-pusher role as an OpenCode child subtask and returns its result to the primary session.
- [ ] #3 Both workflows remain self-contained and do not initiate an additional continuation or implementation turn after reporting their result.
- [ ] #4 Managed global-profile command and agent artifacts install with the corrected dispatch configuration without weakening existing managed-file migration safety.
- [ ] #5 Focused init tests assert delegated dispatch for both commands and pass with pnpm vitest run test/init.test.ts.
- [ ] #6 The final summary includes a one-line documentation-drift assessment and follows Backlog finalization expectations.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Change the managed /commit and /commit-push command frontmatter to explicit child-subtask dispatch and align Forbin/commit-agent wording with result return plus stop-after-report behavior. 2. Update focused template regressions and add installed global-profile command/agent assertions while retaining existing hash, collision, and managed-file safety behavior. 3. Run init and global-profile suites, check, typecheck, full tests, build, and diff validation. 4. Obtain the required workflow-template safety review, reconcile any must-fix findings, classify documentation drift, and finalize every acceptance criterion with evidence.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented delegated command dispatch in src/features/forbin.ts: /commit and /commit-push now declare subtask: true, retain hidden commit-only agents, return reports to the primary session, and explicitly stop without continuation or resumed implementation. Updated test/init.test.ts and test/global-profile.test.ts to cover command frontmatter, self-contained behavior, and installed command/agent artifacts. Coverage disposition: update/add. Focused verification passed: init 215/215 and global-profile 33/33.
<!-- SECTION:NOTES:END -->
