---
id: TASK-54
title: Enforce role-specific Bash permission boundaries
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-19 15:49'
updated_date: '2026-07-19 16:14'
labels:
  - security
  - permissions
  - agents
  - backlog
dependencies: []
references:
  - src/features/permissions.ts
  - src/features/icculus.ts
  - src/features/forbin.ts
  - 'https://opencode.ai/docs/permissions/'
  - TASK-52
priority: high
type: enhancement
ordinal: 43000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Replace the shared allow-by-default read-only Bash denylist with capability profiles that mechanically preserve the intended boundaries of hidden research, review, advisory, and loop-controller roles while retaining the explicitly approved Backlog task-planning capabilities Icculus needs. OpenCode v1.1.1 uses last-match-wins wildcard rules and auto mode approves ask but not deny, so genuinely read-only roles require a deny-by-default boundary rather than prompt-only safety.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 The loop controller, reviewer, scout, librarian, and oracle use a default-deny Bash profile with only the repository, Git, CodeGraph, and Backlog read commands required by their contracts explicitly allowed.
- [x] #2 Unlisted mutation mechanisms and Backlog writes are denied for hidden read-only roles, including alternate executable names and composition paths that are not explicitly proven safe.
- [x] #3 Allowed read-command patterns are validated against OpenCode command matching, ordering, chaining, pipeline, and redirection semantics so an allowed prefix cannot silently restore file or Backlog mutation.
- [x] #4 Icculus uses a separate planning profile: required Backlog read forms are allowed, only task-planning mutation families needed for approved task creation and maintenance are ask-gated, and unrelated Backlog document, decision, milestone, implementation, and Git publication writes are not implicitly enabled.
- [x] #5 The generated agent frontmatter and installed managed artifacts reflect the role-specific profiles without weakening edit, task-delegation, external-directory, or managed-file boundaries.
- [x] #6 Focused tests assert catch-all ordering, representative allowed reads, denied hidden-role writes, Icculus task-write prompts, and generated permissions for every affected role.
- [x] #7 User-facing guidance accurately distinguishes hard denies from ask-gated owner approval and notes that OpenCode auto mode does not turn ask rules into a read-only guarantee.
- [x] #8 Verification includes focused permission/template tests plus pnpm check, pnpm typecheck, pnpm test, and pnpm build because generated agent surfaces change.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 The final summary includes a one-line documentation-drift assessment and recommends /map-repo after the milestone if durable workflow context may be stale.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Replace the shared read-only Bash profile with default-deny role profiles that explicitly permit only safe local, Git, CodeGraph, and Backlog read forms. 2. Add Icculus's separate planning profile with Backlog task writes ask-gated and other mutations denied. 3. Update role guidance and focused template/permission tests for ordering, matching, writes, and generated artifacts. 4. Run focused tests plus check, typecheck, test, and build.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented default-deny hidden-role Bash profiles and a separate Icculus planning profile. Added focused permission/template assertions for profile ordering, allowed reads, denied writes, composition denial, and Icculus ask-gated task writes; focused tests pass.

Validation passed: pnpm vitest run test/init.test.ts (165 tests); pnpm check; pnpm typecheck; pnpm test (167 tests); pnpm build. OpenCode v1.1.1 permissions docs and upstream shell tests confirmed last-match-wins and parsed chained/piped commands with redirections retained in command patterns.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Replaced shared read-only Bash rules with default-deny hidden-role and Icculus planning profiles; added profile/frontmatter tests. Verified with focused init tests (165), pnpm check, pnpm typecheck, pnpm test (167), and pnpm build. Documentation drift: workflow/permission guidance changed; run /map-repo after the milestone if durable context needs refresh.
<!-- SECTION:FINAL_SUMMARY:END -->
