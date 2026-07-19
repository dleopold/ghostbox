---
id: TASK-54
title: Enforce role-specific Bash permission boundaries
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-19 15:49'
updated_date: '2026-07-19 17:18'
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
Implement Option 3 curated default-deny Bash permission guardrails for hidden read-only roles. These rules are best-effort guardrails, not enforceable read-only containment: OpenCode parses last-match-wins wildcard rules, and trusted allowed commands plus redirects remain outside a sandbox boundary. Keep Icculus task planning separately ask-gated; synchronize generated artifacts, tests, and guidance.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Hidden roles default-deny Bash and explicitly allow only their trusted required repository, Git, CodeGraph, and Backlog read command families.
- [x] #2 Known direct writes, Backlog writes, and unsafe Git options are denied without claiming exhaustive containment.
- [x] #3 Permission source and guidance document actual OpenCode last-match-wins parsed matching semantics and state that redirects are omitted/uncontrollable by these guardrails.
- [x] #4 Icculus has a separate task-planning profile: required read forms are allowed, only task-planning writes are ask-gated, and other Backlog, implementation, and Git publication writes remain unallowed.
- [x] #5 Generated managed artifacts remain synchronized without weakening edit, task-delegation, external-directory, or managed-file boundaries.
- [x] #6 Parser-faithful tests cover rule ordering, representative reads and writes, unsafe Git options, and every affected hidden role plus Icculus.
- [x] #7 User-facing guidance accurately distinguishes deny, ask, allow, and auto behavior and does not call Option 3 sandboxed or read-only containment.
- [x] #8 Focused permission/template tests and pnpm check, pnpm typecheck, pnpm test, and pnpm build pass; final summary includes the existing documentation-drift assessment.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 The final summary includes a one-line documentation-drift assessment and recommends /map-repo after the milestone if durable workflow context may be stale.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Inspect the current TASK-54 permission profiles, generated artifacts, and parser-faithful coverage for allowed Git command families. 2. Add ordered Git option-deny rules to every allowed family that supports output-capable or external-tool options, synchronize managed artifacts, and extend focused regression assertions. 3. Run focused and required full validation, then finalize only with objective acceptance evidence.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
TASK-54 was reopened because its prior completion claimed stronger redirect containment than the approved Option 3 contract supports. Revised scope treats curated default-deny Bash rules as best-effort guardrails, documents OpenCode last-match-wins matching, and explicitly leaves redirect containment uncontrolled. TASK-53 changes and the existing cumulative dirty worktree are preserved. UI check is not warranted for this CLI/template permission work.

Synchronized managed Icculus and hidden read-only role artifacts from the accepted source templates, removing redirect denies and adding the explicit last-match-wins/non-sandboxed wording. Updated the stale Icculus auto-mode assertion; focused permission/template tests pass.

Validation passed: focused permission/template tests (3/3), pnpm check, pnpm typecheck, pnpm test (168/168), and pnpm build. Full generated-template installation tests verify managed artifact synchronization; parser-faithful assertions cover default deny, ordered matching, trusted reads, denied writes/unsafe Git options, redirect non-containment, and the Icculus ask-only planning profile.

Remediated the review finding: terminal last-match-wins denies now cover --output, --ext-diff, and --textconv for allowed git diff, log, show, stash, and reflog-show command families. Regenerated Icculus and hidden read-only artifacts; parser-faithful tests cover denied unsafe forms and allowed baseline reads. Validation passed: focused 3/3, pnpm check, pnpm typecheck, pnpm test (168/168), pnpm build.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Remediated TASK-54’s Git option safety gap by adding ordered terminal denies for --output, --ext-diff, and --textconv across allowed diff-capable Git families (diff, log, show, stash, reflog show), synchronizing generated Icculus/hidden-role artifacts, and extending parser-faithful regression coverage. Verified focused permission/template tests (3/3), pnpm check, pnpm typecheck, pnpm test (168/168), and pnpm build. Test disposition: update existing parser-faithful coverage. Documentation drift: permission/workflow guidance changed; recommend /map-repo after the milestone if durable context may be stale.
<!-- SECTION:FINAL_SUMMARY:END -->
