---
id: TASK-63.4
title: >-
  Implement same-scope stale resource recovery and enforce explicit current
  approval for safety-sensitive workarounds and interaction boundaries.
status: In Progress
assignee: []
created_date: '2026-07-22 19:34'
updated_date: '2026-07-22 21:16'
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
1. Add a per-run atomic mutation gate that reservation and stale recovery both acquire before any scope creation, validation, or isolation. 2. Keep recovery's exact marker/inode checks and isolate only while that gate is held; a competing same-scope reservation fails closed rather than replacing the candidate. 3. Add a deterministic boundary regression that attempts same-scope replacement immediately before isolation, then run focused tests and repository checks.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented an exact-identity stale run-scope recovery contract that validates the private ownership marker, preserves uncertain/active scopes and siblings, and verifies removal only of the recovered scope. Added task/run-bound explicit-current approval evaluation for interaction boundaries and named safety-sensitive workarounds; no persisted-default or prior-run fallback exists. Test disposition: update focused preflight and operation suites because they directly defend mapped parent criteria #6 and #7. Focused evidence: pnpm vitest run test/agent-browser-preflight.test.ts test/agent-browser-operation.test.ts (54/54).

Validation passed after formatting: pnpm vitest run test/agent-browser-preflight.test.ts test/agent-browser-operation.test.ts (54/54); pnpm typecheck; pnpm check; git diff --check; and no-index whitespace validation for the untracked operation source/test. No build was run because this focused library/test slice does not change the CLI entrypoint, build config, or emitted package shape. Direct UI check was not requested by the queue-selection request or TASK-63.4, so no configuration discovery or browser tooling ran. Controller owns auto review; no reviewer was invoked.

Reviewer repair: runScopedAgentBrowserOperation now fail-closes before adapter dispatch unless an explicit-current-user approval is bound to reservation identity.taskId and identity.run, names the interaction boundary, and names any requested workaround. Focused regression proves one adapter receives no calls for absent, persisted-default, prior-run, out-of-boundary, or unapproved-workaround inputs. Stale recovery now retains marker token plus dev/inode state, revalidates after caller inspection, atomically renames only the exact scope to .<run>.<token>.releasing, revalidates it there, and invokes cleanup only against that isolated identity; a replacement-during-inspection regression proves the replacement survives and cleanup is not called. Validation passed: pnpm vitest run test/agent-browser-preflight.test.ts test/agent-browser-operation.test.ts (56/56); pnpm typecheck; pnpm check; git diff --check; git diff --no-index --check /dev/null src/commands/agent-browser-operation.ts; git diff --no-index --check /dev/null test/agent-browser-operation.test.ts. Direct UI check was not requested by the assignment; no browser tooling/configuration discovery ran. Test disposition: update focused preflight/operation coverage because it directly defends mapped parent criteria #6 and #7. No durable documentation change required; consider /map-repo after the TASK-63 milestone if lifecycle documentation is curated.

Reviewer race repair: reservation and stale recovery now acquire the same private per-run mutation gate with atomic mkdir. Recovery holds it from candidate read through exact marker/inode revalidation, token-bound rename, and cleanup; a competing same-scope reservation at the rename boundary receives run-scope.collision and cannot install a replacement for recovery to displace. The gate is never recovered globally: an existing/leftover gate is left unchanged and fails closed. Test disposition: update focused preflight coverage because it directly defends mapped parent criterion #6; approval coverage is retained and passed unchanged for mapped criterion #7. Validation: pnpm vitest run test/agent-browser-preflight.test.ts test/agent-browser-operation.test.ts (57/57); pnpm typecheck; pnpm check; git diff --check; git diff --no-index --check /dev/null src/commands/agent-browser-operation.ts; git diff --no-index --check /dev/null test/agent-browser-operation.test.ts. Direct UI check not requested by the assignment; no browser tooling/configuration discovery ran. No durable documentation change is required; consider /map-repo after the TASK-63 milestone if lifecycle documentation is curated.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Repaired both reviewer safety gaps. Scoped browser adapter dispatch now requires explicit-current approval bound to reservation task/run and approved boundary/workaround; absent, persisted/default, prior-run, out-of-boundary, and unapproved-workaround requests never invoke the adapter. Stale recovery now retains marker token and inode identity across inspection, revalidates, atomically isolates to a token-bound releasing path, and cleans only that path; replacement during inspection survives. Verified: focused 56/56 tests, pnpm typecheck, pnpm check, and tracked/untracked whitespace checks.
<!-- SECTION:FINAL_SUMMARY:END -->
