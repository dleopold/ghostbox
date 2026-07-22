---
id: TASK-63.4
title: >-
  Implement same-scope stale resource recovery and enforce explicit current
  approval for safety-sensitive workarounds and interaction boundaries.
status: In Progress
assignee: []
created_date: '2026-07-22 19:34'
updated_date: '2026-07-22 21:11'
labels: []
dependencies:
  - TASK-62
  - TASK-63.3
parent_task_id: TASK-63
ordinal: 64000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Split metadata:
- Root task: TASK-63
- Immediate parent task: TASK-63
- Split depth: 1
- Manifest child ID: stale-recovery-approvals

Outcome:
Implement same-scope stale resource recovery and enforce explicit current approval for safety-sensitive workarounds and interaction boundaries.

Mapped parent criteria:
- 6
- 7

Scope exclusions:
- Do not recover unrelated resources or infer approval from persisted defaults or prior runs.

Verification expectations:
- Run focused stale-recovery, concurrent-scope preservation, and approval-boundary tests.

Inherited prerequisite:
- TASK-62

Serial sibling dependency:
- TASK-63.3
<!-- SECTION:DESCRIPTION:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Require run-scoped operation dispatch to receive and fail closed on an explicit-current approval bound to the reservation task/run, named interaction boundary, and any named workaround. 2. Retain stale scope marker token and device/inode state across caller inspection, revalidate it, atomically rename it to a token-bound releasing path, then allow cleanup only of that isolated identity. 3. Add regressions proving no adapter dispatch for missing/persisted/prior-run/out-of-boundary/unapproved-workaround approvals and that a replacement during inspection survives. 4. Run focused tests, typecheck, check, and tracked/untracked whitespace validation; finalize only with objective evidence for mapped parent criteria #6 and #7.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented an exact-identity stale run-scope recovery contract that validates the private ownership marker, preserves uncertain/active scopes and siblings, and verifies removal only of the recovered scope. Added task/run-bound explicit-current approval evaluation for interaction boundaries and named safety-sensitive workarounds; no persisted-default or prior-run fallback exists. Test disposition: update focused preflight and operation suites because they directly defend mapped parent criteria #6 and #7. Focused evidence: pnpm vitest run test/agent-browser-preflight.test.ts test/agent-browser-operation.test.ts (54/54).

Validation passed after formatting: pnpm vitest run test/agent-browser-preflight.test.ts test/agent-browser-operation.test.ts (54/54); pnpm typecheck; pnpm check; git diff --check; and no-index whitespace validation for the untracked operation source/test. No build was run because this focused library/test slice does not change the CLI entrypoint, build config, or emitted package shape. Direct UI check was not requested by the queue-selection request or TASK-63.4, so no configuration discovery or browser tooling ran. Controller owns auto review; no reviewer was invoked.

Reviewer repair: runScopedAgentBrowserOperation now fail-closes before adapter dispatch unless an explicit-current-user approval is bound to reservation identity.taskId and identity.run, names the interaction boundary, and names any requested workaround. Focused regression proves one adapter receives no calls for absent, persisted-default, prior-run, out-of-boundary, or unapproved-workaround inputs. Stale recovery now retains marker token plus dev/inode state, revalidates after caller inspection, atomically renames only the exact scope to .<run>.<token>.releasing, revalidates it there, and invokes cleanup only against that isolated identity; a replacement-during-inspection regression proves the replacement survives and cleanup is not called. Validation passed: pnpm vitest run test/agent-browser-preflight.test.ts test/agent-browser-operation.test.ts (56/56); pnpm typecheck; pnpm check; git diff --check; git diff --no-index --check /dev/null src/commands/agent-browser-operation.ts; git diff --no-index --check /dev/null test/agent-browser-operation.test.ts. Direct UI check was not requested by the assignment; no browser tooling/configuration discovery ran. Test disposition: update focused preflight/operation coverage because it directly defends mapped parent criteria #6 and #7. No durable documentation change required; consider /map-repo after the TASK-63 milestone if lifecycle documentation is curated.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Repaired both reviewer safety gaps. Scoped browser adapter dispatch now requires explicit-current approval bound to reservation task/run and approved boundary/workaround; absent, persisted/default, prior-run, out-of-boundary, and unapproved-workaround requests never invoke the adapter. Stale recovery now retains marker token and inode identity across inspection, revalidates, atomically isolates to a token-bound releasing path, and cleans only that path; replacement during inspection survives. Verified: focused 56/56 tests, pnpm typecheck, pnpm check, and tracked/untracked whitespace checks.
<!-- SECTION:FINAL_SUMMARY:END -->
