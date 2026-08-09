---
id: TASK-79.4
title: global-profile-regressions
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-26 01:50'
updated_date: '2026-08-09 20:33'
labels: []
dependencies:
  - TASK-78
  - TASK-79.2
  - TASK-79.3
parent_task_id: TASK-79
ordinal: 107000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Forbin split child ID: global-profile-regressions
Root task ID: TASK-79
Immediate parent task ID: TASK-79
Deterministic provenance: forbin-split:v1:60a3f931e41c7f78fbf1f29be97566a13f2beff51c7957690d581e575b9b07c6

Outcome: Add automated coverage for clean installation, user configuration preservation, unmanaged collisions, idempotence, upgrade, removal, precedence, and non-Ghostbox isolation.

Delegated parent criteria: #9.

Scope exclusions:
- Do not change product behavior except directly necessary test fixtures.
- Do not replace focused child verification with unrelated suite changes.

Verification expectations:
- Run the global-profile focused suite and relevant normal checks.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Parent criterion #9: automated coverage for installation, preservation, conflicts, idempotence, upgrade/removal, precedence, and isolation.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Map each delegated regression category to existing focused tests and identify assertions that only claim rather than prove the contract. 2. Strengthen the focused global-profile suite without changing product behavior, prioritizing byte-stable idempotence and complete preservation/removal evidence. 3. Run the focused suite, check, typecheck, full tests under the established Node deprecation suppression, build, and diff validation. 4. Reconcile criterion #1 against objective evidence and finalize the child task.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Regression audit confirmed all delegated categories are represented in test/global-profile.test.ts. Coverage classification: update. Strengthened clean-install metadata assertions, byte-stable reinstall proof across configuration, manifest, and all 26 artifacts, collision preservation of the unmanaged file, and complete clean removal of every recorded artifact plus owned configuration. No product behavior changed. Focused global-profile tests pass 27/27.

Final implementation verification: focused global-profile tests 27/27, pnpm check, pnpm typecheck, NODE_OPTIONS=--no-deprecation pnpm test 798/798, pnpm build, and git diff --check all pass. Diff is confined to test/global-profile.test.ts; worktree contains no unrelated changes. Coverage now objectively demonstrates clean installation metadata, user preservation, unmanaged collision refusal without overwrite, byte-stable idempotence, conservative upgrade behavior, complete owned removal, precedence, and bounded non-Ghostbox isolation.

Documentation drift: no durable drift; this child changes focused regression coverage only. Recommend milestone-level /map-repo after the TASK-79 global-profile sequence completes.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Completed the global-profile regression matrix without product changes. Strengthened clean-install ownership metadata, byte-stable idempotence across configuration/manifest/all 26 artifacts, unmanaged collision preservation, and complete clean removal while retaining existing preservation, upgrade, precedence, and bounded isolation coverage. Verified focused tests 27/27, check, typecheck, full tests 798/798 with the established Node deprecation suppression, build, and diff validation. Documentation drift: none; recommend milestone-level /map-repo after TASK-79 completes.
<!-- SECTION:FINAL_SUMMARY:END -->
