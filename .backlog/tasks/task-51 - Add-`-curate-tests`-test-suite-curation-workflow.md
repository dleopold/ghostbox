---
id: TASK-51
title: Add `/curate-tests` test-suite curation workflow
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-19 03:38'
updated_date: '2026-07-19 04:03'
labels:
  - workflow
  - testing
  - opencode
dependencies: []
references:
  - src/features/forbin.ts
  - test/init.test.ts
  - README.md
documentation:
  - doc-3
priority: high
type: feature
ordinal: 40000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Provide an explicitly invoked Ghostbox slash command that uses the existing `gb-tester` agent to review and improve a repository test suite. The workflow should distinguish narrow Forbin-delegated testing from whole-suite curation, prioritize distinct regression defense over coverage volume, and require user approval before destructive or mutating changes.

Default scope includes tests and directly necessary test fixtures. Production code, dependencies, test-framework migrations, CI or coverage configuration, and broad snapshot regeneration remain out of scope unless separately approved. The workflow must not create Backlog tasks, commit, or push implicitly.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 `gb init forbin` installs a managed `/curate-tests` command targeting the existing `gb-tester` agent in a user-visible command session, without adding a new agent or init target.
- [x] #2 `gb-tester` retains its existing tactical Forbin-delegated mode and supports a separate curation mode entered only through the explicit slash command.
- [x] #3 Before proposing changes, curation mode discovers repository-declared test commands and scope, records a trustworthy baseline, inventories relevant coverage, and classifies findings as retain, repair, consolidate, remove, add, or uncertain.
- [x] #4 The workflow presents an exact proposed change batch and makes no test or fixture edits until the user explicitly approves that batch; uncertain findings are never included through blanket approval.
- [x] #5 A test is removed or consolidated only when evidence identifies its defended behavior and shows equal or stronger remaining regression protection; age, similarity, line coverage, slowness, snapshot use, or flakiness alone are insufficient deletion reasons.
- [x] #6 New tests target observable contracts and plausible regressions, avoid duplicate or implementation-detail coverage, and do not attempt to fill every uncovered line.
- [x] #7 Approved repairs are applied in bounded batches limited to assigned tests and directly necessary fixtures; requirements for production, dependency, test-runner, CI, coverage, or broad snapshot changes stop for separate approval.
- [x] #8 Focused verification runs after each changed batch, the original baseline suite runs at completion when feasible, and failures or an untrustworthy baseline stop destructive work rather than being normalized.
- [x] #9 The final report summarizes dispositions, files and test-count changes, verification results, unresolved gaps, pre-existing failures, and remaining risks, and does not commit or push.
- [x] #10 Template and installer tests cover command targeting, both `gb-tester` modes, approval and deletion safeguards, managed-file safety, and idempotent installation; user-facing command documentation is updated.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Extend the Forbin installer with a managed user-visible curate-tests command targeting the existing gb-tester agent, without adding an agent or init target. 2. Preserve tactical delegated testing and add an explicit command-only curation mode covering baseline discovery, inventory dispositions, exact-batch approval, bounded edits, deletion safeguards, verification, stop conditions, and final reporting. 3. Regenerate managed artifacts and integrate README/user-facing guidance. 4. Add and update installer/template tests for targeting, both modes, approval/deletion safeguards, managed-file safety, and idempotence. 5. Run focused tests and full check, typecheck, test, build, and diff hygiene. Test disposition: add and update because the new explicit mode and install surface are new contracts.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Parallel wave and fan-in complete: forbin now installs managed /curate-tests targeting existing gb-tester with subtask false for visible approval. Tactical tester behavior remains intact; explicit curation adds repository-declared baseline discovery, regression-defense inventory, retain/repair/consolidate/remove/add/uncertain dispositions, exact-batch approval and reapproval, evidence-based deletion safeguards, bounded tests/fixtures, separate-approval stops, focused/completion verification, and full reporting without implicit tasks or git publication. Regenerated artifacts and updated README/doc-1/doc-3/doc-4. Test disposition: add/update install, managed safety, target visibility, mode separation, approval, deletion, scope, verification, and idempotence assertions; focused Forbin/Scribe tests passed 55.

Final validation: focused init/template workflow tests passed 68; full pnpm test passed 163; pnpm check, pnpm typecheck, pnpm build, and git diff --check passed. Tests objectively cover managed installation and parity, unmanaged preservation, visible gb-tester targeting, tactical/curation separation, required dispositions, exact approval, deletion evidence, scope stops, verification/reporting, prompt budget, and idempotence. Direct UI decision: not-warranted; this is a test-workflow command with no browser behavior. Documentation drift: none identified after updating README, AGENTS, doc-1, doc-3, and doc-4.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added managed user-visible /curate-tests targeting the existing gb-tester while preserving tactical delegated mode. Explicit curation now requires a trustworthy baseline, distinct regression-defense inventory, six curation dispositions, exact-batch approval, strong removal/consolidation evidence, bounded test/fixture edits, separate approval for broader scope, focused/completion verification, and complete risk reporting without implicit tasks or git publication. Regenerated artifacts and aligned README and durable docs. Verified with 68 focused tests, 163 full tests, check, typecheck, build, and diff hygiene. Documentation drift: none identified.
<!-- SECTION:FINAL_SUMMARY:END -->
