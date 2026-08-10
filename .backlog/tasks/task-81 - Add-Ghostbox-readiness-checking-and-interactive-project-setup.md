---
id: TASK-81
title: Add Ghostbox readiness checking and interactive project setup
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-25 14:50'
updated_date: '2026-08-10 01:16'
labels: []
dependencies:
  - TASK-80
ordinal: 95000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Give globally installed primary Ghostbox agents a sharp, read-only repository readiness probe and provide an approval-gated /gb-setup workflow for project enrollment. The diagnostic command owns state detection, /gb-setup owns interaction, and the existing gb init command remains the sole setup mutator. The new workflow must remain distinct from OpenCode /init, retired /init-gb or gb-init artifacts, and the documentation-only /map-repo workflow. Existing unrelated worktree changes must be preserved.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 gb start is strictly read-only and reports global profile compatibility, Git-root state, repository enrollment, and actionable Backlog or CodeGraph readiness without changing files, configuration, indexes, or Backlog state
- [x] #2 Default gb start output is one concise line when ready and no more than three short lines when action is required, reporting only facts that affect the next action
- [x] #3 gb start --json exposes a stable structured result for automation, while --verbose provides bounded diagnostics without turning the default output into an instruction dump
- [x] #4 Optional unavailable features are omitted from normal output unless they violate an initialized repository expectation
- [x] #5 Only global primary Ghostbox agents run the readiness check automatically; subagents, commands, and skills do not redundantly run it unless their explicit workflow requires fresh state
- [x] #6 /gb-setup reuses gb start state, presents the proposed repository setup and target selection, and obtains explicit user approval before invoking gb init
- [x] #7 /gb-setup suggests /map-repo after successful setup but never invokes it automatically
- [x] #8 gb init remains the underlying mutating CLI, and no redundant gb setup CLI alias is introduced
- [x] #9 The new /gb-setup meaning is environment setup and cannot be confused with or silently revive retired /init-gb, gb-init, or documentation-mapping semantics
- [x] #10 Missing or incompatible gb, Backlog, CodeGraph, global profile, non-Git-root, partial initialization, and stale-version states produce concise actionable results and safe exit behavior
- [x] #11 Automated tests cover ready, uninitialized, partial, unavailable, stale, malformed, and repeated setup states plus output budgets and approval boundaries
- [x] #12 README, generated global artifacts, and durable workflow context document gb start, /gb-setup, and the separation from /map-repo
- [x] #13 Finalization includes a one-line documentation-drift note and recommends milestone-level /map-repo when appropriate
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Implement a version-1, strictly read-only readiness model and gb start command. Derive repository enrollment from existing project state rather than adding a new marker: Backlog plus the managed-equivalent Context7 repository entry are the normal ready baseline; neither is uninitialized; only one is partial. Treat CodeGraph as optional unless an index exists, and classify the global profile by current manifest schema, expected artifact inventory, and managed hashes. Provide bounded default, --verbose, and --json renderers with exit 0 only for ready and exit 1 for actionable or malformed states. Add focused tests proving no filesystem/config/index/Backlog mutation and covering ready, uninitialized, partial, unavailable, stale, malformed, output budgets, and repeated probes. Coverage disposition: add, because this introduces a public command and stable automation contract. 2. Add a globally managed /gb-setup command template that consumes gb start --json, handles missing/incompatible gb safely, proposes explicit gb init target selection, requires current user approval before the one mutating invocation, suggests but never invokes /map-repo, and stays distinct from retired /init-gb, gb-init, OpenCode /init, and mapping semantics. Add startup guidance only to the three mode: primary templates (Tela, icculus, forbin), update global-profile inventory/migration expectations, and test approval, repetition, and generated-artifact boundaries. Coverage disposition: update and add, because generated ownership and interaction safety need regression defense. 3. Synchronize README and source/generated documentation, verify all acceptance criteria with focused suites plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check, then classify and hand off exact durable doc drift to Scribe before finalization. Documentation source/generated sync remains implementation-owned; durable Backlog docs remain Scribe-owned.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preparation preflight: dependency TASK-80 is Done and the worktree is clean. TASK-81 is classified needs-split before implementation. Current code has no gb start command, no canonical repository-enrollment marker, private-only global-profile manifest validation, and no /gb-setup global artifact. Scope spans a stable read-only CLI/JSON/exit contract, Git/profile/Backlog/CodeGraph state detection, three primary-agent templates, an approval-gated global command artifact, global-profile ownership migration, broad regression coverage, README, and durable docs. Material ambiguities requiring bounded resolution include stale-version meaning, enrollment/partial-state semantics, initialized optional-feature expectations, exit codes, and how a running gb command should represent missing/stale gb. Proposed decomposition pending owner approval: (1) readiness core and gb start with focused tests; (2) global /gb-setup plus primary-agent integration and approval/generated-artifact tests; (3) README/durable documentation and integrated reconciliation. No implementation files changed and no tests were run.

Owner approved retaining TASK-81 as one task with sequential internal slices. After bounded research, the task is reclassified ready under that execution shape; no subtasks will be created. The executable contract avoids introducing a new repository marker and uses existing observable enrollment state, preserving gb init as the sole setup mutator.

Slice 1 implemented: added a version-1 read-only readiness result and gb start command with default, --json, --verbose, and explicit --config-dir output; factored a non-mutating global-profile compatibility inspector that distinguishes ready, missing, stale, changed, malformed, and unsafe state; derived repository readiness from Backlog plus the managed-equivalent Context7 entry; and made CodeGraph actionable only when an existing index creates an expectation. Default output is one ready line or at most three action lines. Coverage choice: add. Added test/start.test.ts with ready, uninitialized, partial, unavailable, stale, changed, malformed, repeated/no-write, output-budget, verbose, and CLI-option coverage. Verification passed: pnpm vitest run test/start.test.ts (6/6) and pnpm typecheck; pnpm check initially reported formatting-only differences in the new test, which were corrected before continuing.

Slice 2 implemented: added the globally managed /gb-setup command template under Forbin ownership, registered it in the global-profile manifest inventory, and specified exact read-only gb start --json reuse, unsupported/missing gb stops, explicit target proposal, current-user approval of the exact gb init command, one mutating invocation through gb init only, repeated readiness probing, optional /map-repo suggestion, and no automatic mapping/retry. Added one automatic readiness probe to only the primary Tela, icculus, and Forbin templates; Icculus received exact read-only gb start permission, while Scribe and worker templates remain probe-free. Coverage choice: update and add. Updated global-profile lifecycle assertions to 27 artifacts and added generated-template tests for primary-only probing, setup/repeated-state behavior, approval ordering, retired-name separation, sole-mutator wording, and no automatic /map-repo. First focused run exposed the new command template's ownership marker mismatch and a one-line Forbin body budget overrun; both were corrected by using Forbin ownership metadata and folding startup guidance into the existing first workflow bullet. Verification then passed: focused start/init/global-profile tests 243/243, pnpm check, and pnpm typecheck.

Slice 3 synchronized README and durable workflow context. README now documents gb start modes/read-only and exit contracts, repository readiness semantics, primary-only automatic probing, /gb-setup approval and target-selection boundaries, sole gb init mutation, retired-name separation, and optional non-invoked /map-repo. Documentation impact was classified durable-doc-drift plus managed-agents-drift for exact outputs doc-1, doc-3, doc-4, and AGENTS.md; one fresh bounded Scribe handoff updated only those outputs, and each was re-read successfully. Integrated verification: focused start/init/global-profile tests 243/243; pnpm check; pnpm typecheck; pnpm build; git diff --check; full test suite 821/821 with NODE_OPTIONS=--no-deprecation. A plain pnpm test run had only two pre-existing agent-browser CLI stderr assertions fail because Node emitted DEP0190 warnings from existing shell:true command detection; the established no-deprecation full-suite invocation passed all tests. Built CLI smoke evidence from node dist/main.js start --json produced one parseable v1 action-required result with safe exit 1 for the actual missing global profile and correctly reported this repository's Git, Backlog, Context7, and CodeGraph facts. Coverage disposition for final reconciliation: retain—the added and updated suites directly defend the new contracts.

Final acceptance audit strengthened existing tests without changing implementation or durable facts: the six-test start suite now also proves non-Git-root plus missing-profile action-required behavior within the three-line budget, and setup template assertions explicitly cover missing gb and unsupported result versions. Focused start/init/global-profile verification remains 243/243; pnpm check, pnpm typecheck, and git diff --check pass. This post-handoff generation is classified source-generated-sync/no new durable drift: the previously updated doc-1/doc-3/doc-4/AGENTS.md facts and recorded counts remain exact, so no second Scribe handoff is warranted.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented the version-1 strictly read-only gb start readiness command, including concise/default, JSON, verbose, safe exit, Git/profile/enrollment/Backlog/CodeGraph diagnostics, and no-write regression coverage. Added the globally managed approval-gated /gb-setup workflow, kept gb init as the sole setup mutator, limited automatic probing to primary Tela/icculus/Forbin, and preserved separation from /init, retired /init-gb/gb-init, and /map-repo. Synchronized README, generated artifacts, AGENTS.md, doc-1, doc-3, and doc-4. Verified focused start/init/global-profile tests 243/243, full suite 821/821 with NODE_OPTIONS=--no-deprecation, pnpm check, pnpm typecheck, pnpm build, git diff --check, and a built-CLI JSON smoke result. Documentation drift: none remains after bounded durable synchronization; milestone-level /map-repo is recommended now that TASK-81 is complete. Remaining risk: plain pnpm test can expose existing Node DEP0190 stderr warnings in two unrelated agent-browser subprocess assertions, while the established no-deprecation full-suite run passes.
<!-- SECTION:FINAL_SUMMARY:END -->
