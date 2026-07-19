---
id: TASK-54
title: Enforce role-specific Bash permission boundaries
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-19 15:49'
updated_date: '2026-07-19 16:25'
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
modified_files:
  - src/features/permissions.ts
  - test/init.test.ts
  - .opencode/agent/icculus.md
  - .opencode/agent/gb-forbin-loop.md
  - .opencode/agent/gb-reviewer.md
  - .opencode/agent/gb-scout.md
  - .opencode/agent/gb-librarian.md
  - .opencode/agent/gb-oracle.md
  - .opencode/agent/forbin.md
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
1. Tighten default-deny role profile composition and Git diff matching against reviewed write bypasses. 2. Refresh the six tracked managed agent artifacts through gb init while preserving managed-file ownership. 3. Add narrow parser/template regressions and run the required focused and full validation.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Remediated review findings: terminal deny rules now match redirects independently of whitespace (including append and numbered forms), command substitutions, and git diff output/external-filter options after read allows. Reconfirmed OpenCode v1.1.1 simple wildcard and last-match-wins semantics; this is a command permission boundary, not a sandbox for trusted read commands or repository configuration. Regenerated managed agents via pnpm dev -- init icculus forbin; synchronization tests cover all affected hidden-role templates. Validation passed: pnpm vitest run test/init.test.ts (166 tests), pnpm check, pnpm typecheck, pnpm test (168 tests), pnpm build.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Remediated redirect and git diff write bypasses in default-deny profiles; refreshed managed Icculus and hidden-role agent artifacts through gb init. Focused and full validation pass (166 focused, 168 total tests; check, typecheck, build). Documentation drift: permission/workflow guidance changed; run /map-repo after the milestone if durable context needs refresh.
<!-- SECTION:FINAL_SUMMARY:END -->
