---
id: TASK-53
title: Harden managed-template ownership detection
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-19 15:48'
updated_date: '2026-07-19 16:03'
labels:
  - safety
  - init
  - managed-files
dependencies: []
references:
  - src/lib/managed-template.ts
  - test/init.test.ts
  - doc-3
priority: high
type: bug
ordinal: 42000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Prevent Ghostbox from treating unmanaged user files as owned because a managed marker-like value appears under the wrong YAML key, inside malformed frontmatter, or in ordinary file content. Ownership detection must remain backward-compatible with legitimate Ghostbox frontmatter and accepted legacy markers while preserving the conservative refuse-to-overwrite and refuse-to-remove behavior.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 An existing file is considered Ghostbox-owned only when its owner matches an exact accepted legacy marker location or a direct managed child of the top-level ghostbox frontmatter mapping.
- [x] #2 A managed value nested under another top-level key, a mismatched owner, malformed or embedded frontmatter delimiters, and marker text inside prose, quoted strings, or code examples do not establish ownership.
- [x] #3 Legitimate current frontmatter-managed files and accepted legacy managed files can still be refreshed and retired through the existing managed-template APIs.
- [x] #4 Unmanaged and ambiguously owned files are left unchanged by both write and removal paths and produce or preserve the existing conservative refusal behavior.
- [x] #5 Focused regression tests cover valid ownership, each false-positive class, malformed boundaries, mismatched owners, and both write and removal behavior.
- [x] #6 Verification includes the focused managed-template tests plus pnpm check, pnpm typecheck, and pnpm test.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 The final summary includes a one-line documentation-drift assessment and recommends /map-repo after the milestone if durable workflow context may be stale.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Remediate review findings by requiring exactly one matching direct ghostbox.managed child, tracking matching fenced-code delimiters, and normalizing CRLF line parsing. 2. Add focused write/removal API regressions for duplicate direct keys, mixed fence delimiters, and CRLF legacy/frontmatter ownership. 3. Run focused managed-template tests, pnpm check, pnpm typecheck, and pnpm test; finalize against each acceptance criterion.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented bounded frontmatter parsing and exact legacy marker-line recognition. Test coverage: add — new write/removal regressions defend the managed-file overwrite/removal safety contract. Validation passed: focused managed-template tests (4/4), pnpm check, pnpm typecheck, and pnpm test (166/166).

Review remediation complete: ownership now requires exactly one direct matching ghostbox.managed child; legacy fence parsing retains the active delimiter and validates closures; CRLF lines are normalized for legacy and frontmatter detection. Test coverage: add — API-level write/removal regressions cover duplicate direct keys, both mixed fence delimiters, and CRLF valid ownership. Validation passed: focused managed-template tests (2/2), pnpm check, pnpm typecheck, and pnpm test (166/166).
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Remediated all review findings: ambiguous duplicate direct managed keys are refused, mixed fence delimiters cannot end code examples, and CRLF legacy/frontmatter markers remain supported. API-level write/removal regressions and pnpm check, pnpm typecheck, and pnpm test (166/166) pass. Documentation drift: none identified; recommend /map-repo after the milestone if durable workflow context may be stale.
<!-- SECTION:FINAL_SUMMARY:END -->
