---
id: TASK-45
title: Implement agent-browser app lifecycle and isolation
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-18 20:56'
updated_date: '2026-07-18 21:18'
labels:
  - workflow
  - testing
  - frontend
  - agent-browser
  - safety
dependencies:
  - TASK-42
references:
  - src/features/forbin.ts
  - test/init.test.ts
  - 'https://github.com/vercel-labs/agent-browser'
priority: high
ordinal: 34500
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Build the task-scoped runtime mechanics behind the managed agent-browser workflow established by TASK-42. The workflow must safely start or reuse an explicitly identified local application, determine readiness within a bound, isolate browser and artifact state per task or worktree, collect outcome-focused evidence, and clean up every app process and browser session it owns. Repository-declared launch information is preferred; explicit task or user inputs are the fallback. This task owns runtime resource behavior, not Forbin loop trigger policy or final repository documentation.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 App startup prefers repository-declared command, URL, readiness, environment, and cleanup information, while supporting an explicit task- or user-provided command and URL as fallback without guessing missing state
- [x] #2 Every app process started by the workflow has tracked ownership, bounded readiness waiting, captured startup and readiness diagnostics, and cleanup on success, failure, timeout, or interruption where the host permits cleanup
- [x] #3 Every direct check uses an isolated task- or worktree-scoped agent-browser session and artifact location, with deterministic collision handling for concurrent worktrees, ports, profiles, and test data
- [x] #4 The workflow verifies explicit expected outcomes and captures the minimum relevant page, console, network, screenshot, HAR, or trace evidence supported by the contract without treating screenshots alone as proof
- [x] #5 Browser sessions and optional captures are closed or stopped in ownership-safe cleanup paths without using global cleanup that could affect unrelated work
- [x] #6 Lifecycle-focused automated coverage exercises configured and explicit startup paths, readiness failure, session and artifact isolation, evidence reporting, browser cleanup, and app-process cleanup
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Reconcile the managed gb-ui-debug lifecycle contract after review: explicitly transition completed browser work into ownership-scoped app cleanup and never alter an unowned reused app. 2. Replace caller-controlled browser identity with canonical task/worktree/run-derived namespace, session, profile, and artifact identities, atomically reserving that scope and rejecting mismatches/shared state. 3. Add direct focused assertions for owned-session closure, owned capture stop, owned-app cleanup transition, and deterministic identity isolation; run focused Vitest plus normal diagnostics, record evidence, and re-finalize.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Created as the second executable TASK-42 split slice. Depends on the managed CLI contract and owns resource lifecycle, isolation, and evidence production.

Implemented the task-scoped lifecycle contract in the managed gb-ui-debug template. Test disposition: update — expanded the existing focused template contract coverage because lifecycle behavior is delivered as generated workflow guidance. The contract now requires declared-or-explicit launch inputs, atomically owned deterministic scopes, declared readiness bounds and diagnostics, isolated ports/profiles/test data, outcome-linked evidence, and ownership-safe browser/app cleanup. Validation passed: pnpm test (143/143), pnpm check, pnpm typecheck, and git diff --check. Documentation drift remains deferred to TASK-46; suggest /map-repo after the milestone.

Review repair completed. Test disposition: update — direct template assertions now cover the browser-completion-to-owned-app-cleanup transition, closing only the owned session, stopping only owned HAR/trace captures, ownership-scoped declared cleanup or owned process-group descendant cleanup, and canonical task/worktree/run-derived identity isolation with atomic reservation and shared profile/config rejection. Validation passed: focused gb-ui-debug Vitest (1/1), pnpm test (143/143), pnpm check, pnpm typecheck, and git diff --check. Documentation drift remains deferred to TASK-46; suggest /map-repo after the milestone.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Re-finalized after review: the managed agent-browser contract now transitions browser completion into ownership-scoped app cleanup, never alters unowned apps, derives and atomically reserves all browser/artifact identities from canonical task/worktree/run scope, and directly tests those guarantees. Verified with focused Vitest, pnpm test (143/143), pnpm check, pnpm typecheck, and git diff --check. Documentation drift remains deferred to TASK-46; suggest /map-repo after the milestone.
<!-- SECTION:FINAL_SUMMARY:END -->
