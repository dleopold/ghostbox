---
id: TASK-109
title: Add checklist-driven Harpua and retire the charter runtime
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-16 03:13'
updated_date: '2026-08-16 05:35'
labels:
  - workflow
  - agents
  - loop
  - global-profile
dependencies:
  - TASK-108
references:
  - TASK-95
  - TASK-99
  - TASK-100
  - src/features/forbin.ts
  - src/commands/loop.ts
  - src/commands/loop-continuation.ts
  - src/features/loop-plugin.ts
  - src/commands/global-profile.ts
  - src/features/model-policy.ts
  - test/init.test.ts
  - test/global-profile.test.ts
documentation:
  - doc-3
  - doc-4
modified_files:
  - AGENTS.md
  - README.md
  - scripts/install-local-dev.sh
  - src/commands/global-profile.ts
  - src/commands/loop-continuation.ts
  - src/commands/loop.ts
  - src/features/forbin.ts
  - src/features/icculus.ts
  - src/features/loop-plugin.ts
  - src/features/model-policy.ts
  - src/features/permissions.ts
  - src/features/setup.ts
  - src/program.ts
  - test/global-profile.test.ts
  - test/init.test.ts
  - test/local-install.test.ts
  - test/loop-cli.test.ts
  - test/loop-continuation.test.ts
  - test/loop.test.ts
priority: high
type: feature
ordinal: 167000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implement the authority model accepted by TASK-108. Add Harpua as the managed primary autonomous workflow orchestrator, route explicit multi-task or loop-style requests to Harpua, and use OpenCode's built-in checklist for its live ordered work. Harpua delegates substantive edits to focused workers, verifies their results, records durable progress in Backlog, and uses Git as implementation truth. Remove Forbin's loop exception and conservatively retire the custom gb loop ledger runtime, continuation plugin, loop skill, permissions, budgets, and generated guidance without deleting user state or unmanaged files.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A managed primary Harpua agent is installed through the global profile with an explicit model policy, bounded execution permissions, and access to gb-builder, gb-tester, gb-reviewer, gb-committer, read-only specialists, and Scribe only where their existing contracts permit.
- [x] #2 Explicit multi-task or loop-style user requests route to Harpua and seed an OpenCode checklist whose ordered task IDs exactly match the user-approved scope; Harpua never adds tasks or goals.
- [x] #3 Forbin returns to an unambiguous interactive one-task contract and has no charter-loop skill, transition permission, continuation responsibility, or autonomous multi-task exception.
- [x] #4 Harpua delegates every substantive implementation and remediation slice to gb-builder or gb-tester with owned and forbidden areas plus a structured result contract, then verifies actual changed paths and reruns named checks.
- [x] #5 Every task receives mandatory independent gb-reviewer review before finalization and an implementation commit through gb-committer; Harpua never pushes and distinguishes Backlog automatic commits from implementation commits.
- [x] #6 Harpua maintains exactly one in-progress checklist item, updates it as live working state, and treats Backlog and Git as authoritative whenever they disagree with checklist content.
- [x] #7 The gb loop state CLI, .gb/loop runtime contract, continuation and compaction plugin behavior, loop skill, loop-specific permissions, custom budgets, park/resume protocol, and stale generated guidance are removed from the supported workflow.
- [x] #8 Retirement removes only hash-verified managed global artifacts and exact managed repository guidance; unmanaged files, foreign-managed artifacts, repository overrides, and existing .gb/loop state are preserved and reported rather than deleted or migrated automatically.
- [x] #9 An existing active charter blocks automatic cutover and produces a clear choice to finish under the old promoted runtime, abandon it explicitly, or reconstruct it through the new Harpua workflow.
- [x] #10 Global-profile install, remove, compatibility, hash, collision, model listing, and restart behavior reflect Harpua and the retired loop artifacts without weakening managed-file safety.
- [x] #11 README, /gb-setup, AGENTS guidance, durable workflow documentation, command help, and focused structural tests consistently describe checklist-driven Harpua, interactive Forbin, Backlog checkpoints, and Git authority.
- [x] #12 Focused tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass; independent review verifies permission and retirement boundaries, and finalization records one documentation-drift line.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Executable Implementation Plan

Classification: ready. TASK-108 and decision-3 fix the authority model; this task performs one bounded profile and runtime cutover. TASK-112 still owns richer checkpoint/continue mechanics and TASK-110 owns end-to-end proof.

1. Add a managed primary Harpua template and lightweight /harpua command, an exact model-policy row, and bounded permissions. Encode exact ordered checklist scope, one live in-progress item, mandatory builder/tester delegation, independent review, no-push committer routing, Backlog/Git authority, and worker/result contracts.
2. Restore Forbin to interactive single-task execution and route every explicit multi-task or loop-style request to Harpua. Remove loop skill and loop-only permissions from generated guidance.
3. Remove gb loop CLI wiring, ledger and continuation source, plugin template, loop skill, custom budgets/park/resume protocol, and obsolete runtime tests. Retire only manifest-recorded hash-verified managed plugin/skill artifacts. Preserve existing .gb/loop state and unmanaged files.
4. Gate global-profile cutover when the current repository has a non-complete or unreadable legacy charter. Report finish, explicit abandon, or owner-approved Harpua reconstruction choices; explicit cutover preserves the state file. Do not add the old loop gitignore rule to new repositories and do not remove an existing rule or state.
5. Update profile/model/readiness inventories, /gb-setup, README, AGENTS guidance, command help, and focused structural and safety tests. After verified implementation, hand exact durable workflow/glossary drift to Scribe.
6. Run focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check. Obtain mandatory independent blocker-focused review, remediate verified findings, record criterion evidence, and finalize.

Test disposition: update profile/init/model/program coverage, add active-charter cutover safety cases, and remove tests dedicated only to the retired ledger/continuation/CLI runtime.

Rejected complexity: no ledger port, two-way checklist synchronization, automatic state translation, replacement state machine, direct Harpua implementation default, or deletion/migration of legacy state.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Activation checkpoint

STATE: TASK-109 is In Progress and classified ready. Its dependency TASK-108 is Done and decision-3 is accepted. The worktree was clean at activation.
EVIDENCE: Current source confirms Forbin still carries the charter exception and loop permissions; the global profile still ships skills/gb-loop/SKILL.md and plugin/gb-loop.ts; program.ts still exposes gb loop; model policy has no Harpua row. Global-profile upgrades already remove only unchanged manifest-recorded paths listed as retired.
SURPRISES OR DEAD ENDS: The Draft Plan survives. The safest cutover seam is global-profile installation in the current repository: block non-complete or unreadable legacy state before profile mutation and require explicit abandon or reconstruction acknowledgement, while completion means retaining the old promoted runtime until the charter ends. Existing state and its ignore rule remain untouched. A lightweight /harpua command gives explicit routing without inventing a replacement runtime.
REVIEW: Independent review is mandatory after implementation and full verification.
NEXT: Implement the managed Harpua/profile/runtime cutover, then update tests and user-facing guidance.

Implementation checkpoint

STATE: Managed Harpua, /harpua routing, the exact model row, one-task Forbin, profile retirement gating, and the source/test removal of the custom loop runtime are implemented. Focused structural and migration coverage is updated; obsolete loop-only tests are removed.
EVIDENCE: The actual diff deletes src/commands/loop.ts, src/commands/loop-continuation.ts, src/features/loop-plugin.ts, and the three dedicated loop test files. Harpua/profile/Forbin changes are bounded to the named source and focused suites. Primary reruns passed the 211 focused global-profile/init tests, pnpm check, pnpm typecheck, pnpm build, and git diff --check.
SURPRISES OR DEAD ENDS: The first worker pass preserved retired CLI and skill bodies in comments; inspection rejected that approach and the worker physically removed them. A later primary inspection narrowed active-state gating from every historically retired artifact to only old manifests owning the loop plugin or skill, strengthened all-done recognition, removed stale permission comments, and corrected formatting.
REVIEW: Worker claims were verified against actual changed paths and named checks. Independent final review remains pending after README, AGENTS, and durable docs are aligned.
NEXT: Update README and exact repository guidance, then hand verified durable workflow/glossary drift to Scribe before full verification and review.

Review checkpoint

STATE: Full focused and suite verification passed except an initial pnpm check formatting failure, which was corrected and rerun successfully. The mandatory independent reviewer returned changes-requested with five verified safety/contract findings.
EVIDENCE: Reviewer identified: incomplete v1 schema validation can misclassify malformed all-done state; preserved unrecorded retired loop artifacts are not reported; Harpua lacks terminal direct git commit/push denies and gb-committer still claims only explicit command invocation; paired local promotion cannot forward abandon/reconstruct acknowledgement; documented pnpm dev separator syntax caused source profile install/remove instead of help. The accidental profile removal was immediately remediated by reinstalling the stable promoted profile; gb start --agent is silent-on-ready again and repository state was unaffected.
SURPRISES OR DEAD ENDS: Minimal completed-state recognition was rejected as insufficiently fail-closed. The documented pnpm separator form is unsafe for this package script and must be corrected despite predating TASK-109 because it directly affected cutover help verification.
REVIEW: Verdict changes-requested. All five findings are accepted as blockers for criteria 5, 8, 9, 10, 11, and 12.
NEXT: Implement exact legacy-v1 completion validation, residue reporting, Harpua git/committer boundaries, paired promotion acknowledgement forwarding, safe source-command documentation, and focused regression tests; then rerun all checks and obtain fresh review.

Remediation checkpoint

STATE: All five accepted review blockers are remediated. Legacy completion now requires the full retired v1 schema and invariants; preserved unrecorded/foreign loop residue is reported; Harpua has terminal direct staging/commit/push denies and gb-committer accepts only explicit /commit or a bounded identified Harpua handoff; paired promotion forwards an allowlisted abandon/reconstruct environment acknowledgement; unsafe pnpm dev separator guidance is removed. Durable docs were reconciled through the existing Scribe handoff.
EVIDENCE: Primary verification passed 232 focused tests, 356 full tests, pnpm typecheck, pnpm build, sh -n scripts/install-local-dev.sh, pnpm check after one formatting correction, and git diff --check. Tests cover valid versus malformed all-done ledgers, residue preservation/reporting, Harpua Git denies and committer contract, both acknowledgement values with and without a config directory, invalid pre-mutation rejection, and safe docs.
SURPRISES OR DEAD ENDS: The first updated active-state fixture was itself structurally invalid; primary inspection corrected it to model valid active, parked, pending, and completed v1 states before relying on the tests. Minimal state recognition remains rejected.
REVIEW: The original changes-requested findings are addressed and objective checks pass. A fresh independent blocker-focused re-review is required before finalization.
NEXT: Obtain fresh review, verify any claims, then record final criterion evidence and finalize.

Second review checkpoint

STATE: The second fresh review returned changes-requested with three blockers and one should-fix; all are remediated. Profile cutover now resolves nested invocation to the Git root, committer and commit-pusher have distinct authorization contracts, doc-3 uses safe pnpm syntax, and Icculus routes one task to Forbin versus exact ordered multi-task work to Harpua.
EVIDENCE: A nested real-Git fixture proves root .gb/loop state blocks before manifest/plugin/skill mutation. Structural tests prove /commit-push cannot accept a Harpua handoff and retains explicit push permission. Icculus and durable doc routing/syntax have focused assertions. Final primary reruns passed 234 focused tests, 358 full tests, pnpm check, pnpm typecheck, pnpm build, sh -n scripts/install-local-dev.sh, and git diff --check.
SURPRISES OR DEAD ENDS: Passing the raw current directory to state detection was insufficient because global-profile install is valid from repository subdirectories. Shared commit authorization prose was rejected because it incorrectly widened Harpua authority to the push agent.
REVIEW: Second verdict changes-requested is fully addressed; a third fresh independent review is required.
NEXT: Obtain final fresh review, verify its claims, then finalize only if no blockers remain.

Validation checkpoint

STATE: TASK-109 implementation is complete and ready for terminal finalization. The final fresh independent review passed with no findings. No implementation commit was created because interactive Forbin requires an explicit user request; this does not affect the implemented Harpua contract, whose generated workflow mandates gb-committer per task.
EVIDENCE: Criteria 1-6 are proven by generated-profile and structural template tests for Harpua artifact/model/permissions, exact ordered checklist, one in-progress item, worker result contract, Backlog/Git authority, fresh review, bounded no-push committer, and distinct pusher authorization. Criterion 7 is proven by deletion of the loop CLI, ledger, continuation, plugin, skill, permissions, and three dedicated suites plus top-level help coverage. Criteria 8-10 are proven by profile tests for hash-owned removal, changed/unmanaged/foreign residue preservation and reporting, valid-v1 versus malformed state gating, nested Git-root detection, state-byte preservation, paired abandon/reconstruct promotion, install-only help, inventory, compatibility, collisions, model policy, and restart messaging. Criterion 11 is proven by README, setup, AGENTS, Icculus, doc-3/doc-4, and focused assertions. Criterion 12 is proven by 234 focused tests, 358 full tests, pnpm check, pnpm typecheck, pnpm build, sh -n scripts/install-local-dev.sh, git diff --check, stable gb start readiness, and final gb-reviewer pass.
SURPRISES OR DEAD ENDS: Minimal legacy-state validation, silent residue preservation, raw-cwd gating, shared commit/push authorization, and pnpm separator syntax were all rejected and replaced with verified fail-closed behavior. No unresolved review finding remains.
REVIEW: Final verdict pass; no must-fix, should-fix, nit, or question findings.
NEXT: Check all acceptance criteria, write terminal status, and stop.

Documentation drift: resolved across README, /gb-setup, repository AGENTS guidance, Icculus routing, and durable doc-3/doc-4; historical task and superseded decision narratives remain intentionally unchanged.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented the decision-3 Harpua cutover. The managed global profile now ships primary Harpua and /harpua with an exact model row, bounded worker/reviewer/committer permissions, exact ordered checklist rules, one live in-progress item, Backlog/Git authority, mandatory independent review, and no-push per-task commits. Forbin is interactive and strictly one-task, while Icculus routes exact ordered multi-task work to Harpua.

Retired the custom gb loop CLI, ledger, continuation module, plugin, skill, permissions, budgets, park/resume protocol, generated guidance, and dedicated runtime tests. Profile upgrades remove only unchanged manifest-recorded retired artifacts, preserve and visibly report unmanaged or foreign residue, validate a completed legacy v1 ledger fail-closed, resolve nested invocations to the Git root, and preserve acknowledged state. Paired promotion supports only explicit abandon or reconstruct acknowledgement and keeps profile/binary promotion atomic.

Verification: 234 focused tests and 358 full tests passed; pnpm check, pnpm typecheck, pnpm build, shell syntax validation, git diff --check, and stable readiness passed. A final fresh independent review passed with no findings. No commit or push was performed.

Documentation drift: resolved in README, /gb-setup, AGENTS guidance, Icculus routing, and durable workflow/glossary docs; historical records remain unchanged.
<!-- SECTION:FINAL_SUMMARY:END -->
