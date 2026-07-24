---
id: TASK-73
title: Harden model discovery and resize the model TUI
status: Done
assignee:
  - '@forbin'
created_date: '2026-07-24 23:13'
updated_date: '2026-07-24 23:52'
labels: []
dependencies: []
references:
  - 'https://opencode.ai/docs/cli/#models'
type: bug
ordinal: 87000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Make the interactive gb model table reliable when OpenCode model metadata is transient, incomplete, or partially malformed, and keep its layout synchronized with terminal width changes without losing user state.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 When initial verbose model metadata is transiently unavailable or incomplete and a subsequent bounded discovery succeeds, the current TUI session uses the recovered model and variant metadata without requiring the user to quit and reopen it.
- [x] #2 Valid metadata remains usable when another model entry is malformed or lacks variant metadata; affected models are identified as unverified rather than causing the whole catalog to report metadata unavailable or unsupported.
- [x] #3 If metadata remains unavailable, locally configured models remain selectable and the TUI clearly distinguishes unavailable or unverified compatibility from a confirmed unsupported variant.
- [x] #4 Resizing the terminal between wide and compact widths re-renders the active table or picker using the current terminal width.
- [x] #5 Terminal resizing preserves unsaved drafts, selected row or option, active picker, and entered filters or custom input.
- [x] #6 Terminal input and resize listeners, raw mode, and alternate-screen state are cleaned up on save, cancellation, and error so repeated TUI invocations do not accumulate handlers or duplicate renders.
- [x] #7 Automated regression tests cover transient discovery recovery, partial metadata, persistent failure fallback, wide-to-compact and compact-to-wide rendering, state preservation, and listener cleanup.
- [x] #8 pnpm check, pnpm typecheck, and pnpm test pass.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 Final summary includes a one-line documentation-drift assessment and follows Backlog finalization expectations.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Make OpenCode discovery retry verbose metadata a small bounded number of times, retain valid per-model entries from partially malformed output, and represent missing entries as unverified rather than unsupported. 2. Update TUI state selection and compatibility rendering so locally configured and unknown-metadata models remain selectable with conservative labels; merge recovered discovery data without discarding drafts. 3. Add a resize-aware, injectable terminal lifecycle that renders using current columns and always removes input/resize listeners, restores raw mode, pauses stdin, and exits the alternate screen. 4. Add focused discovery, state/render, resize, and lifecycle cleanup regression tests, then run focused and full repository verification.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implementation slice complete. Updated coverage choice: update, because discovery recovery, per-model compatibility state, terminal rendering, and resource cleanup are externally visible. Added bounded verbose-discovery retry with tolerant per-model parsing; unverified models remain selectable. Added resize-aware terminal session lifecycle with deterministic listener/raw-mode/alternate-screen cleanup. Focused model TUI tests: 28 passed.

Verification: focused model TUI tests passed (30); pnpm check and pnpm typecheck passed; git diff --check passed. Full pnpm test passed once before final test-only additions, but two final runs each timed out in unchanged unrelated agent-browser SIGTERM cleanup test; the same test passed isolated. Oracle confirms a load-sensitive race unrelated to TASK-73 and recommends no retry or repair here. TASK-73 remains blocked because AC #8 requires the full suite to pass; assign that signal-test hardening separately, then rerun the full suite.

Post-finalization remediation: hardened the unrelated SIGTERM cleanup test by registering its child exit promise before sending signals, eliminating the load-sensitive missed-event race. Focused signal test passed; final verification passed with pnpm check, pnpm typecheck, pnpm test (395/395), and git diff --check.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented bounded recovery for transient OpenCode metadata, tolerant partial per-model metadata, conservative selectable unverified models, and resize-aware TUI lifecycle cleanup. Regression coverage verifies discovery recovery, partial/persistent fallback, wide/compact rendering, state preservation, and cleanup. A separate load-sensitive SIGTERM test race was repaired by registering child exit observation before signalling. Verified with focused model tests (30), the focused signal test, pnpm check, pnpm typecheck, pnpm test (395/395), and git diff --check. Documentation drift: none; source and test changes only.
<!-- SECTION:FINAL_SUMMARY:END -->
