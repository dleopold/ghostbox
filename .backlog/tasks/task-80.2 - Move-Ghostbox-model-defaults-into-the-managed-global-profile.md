---
id: TASK-80.2
title: Move Ghostbox model defaults into the managed global profile
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-09 21:50'
updated_date: '2026-08-09 23:45'
labels: []
dependencies:
  - TASK-80.1
parent_task_id: TASK-80
ordinal: 144000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Make the managed global Ghostbox profile the inherited baseline for model and variant policy while retaining repository-visible overrides in .opencode/opencode.json. Extend global-profile ownership and diagnostics conservatively so install, upgrade, and removal preserve unmanaged user configuration and complete globally installed agents receive the intended defaults.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Global-profile installation supplies the approved Ghostbox model and variant defaults for every complete globally installed agent without creating promptless or model-only agents
- [x] #2 Global-profile ownership records and lifecycle operations add, upgrade, diagnose, and remove only Ghostbox-owned model fields while preserving unrelated global configuration and failing safely on conflicts
- [x] #3 Repository .opencode/opencode.json values override inherited global model policy according to the supported OpenCode merge contract
- [x] #4 gb model set and variant-setting commands create or update only repository-visible overrides and preserve unrelated project and agent configuration
- [x] #5 gb model unset and corresponding clearing operations remove only the repository override so the inherited global Ghostbox default becomes effective
- [x] #6 Model resolution uses supported global and project configuration locations, distinguishes configured source from proven runtime state, and consistently communicates restart requirements
- [x] #7 Automated tests cover clean and existing global profiles, policy ownership conflicts, repository precedence, set and unset behavior, config preservation, idempotence, upgrade, and removal
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Preflight: ready. The work spans global-profile configuration ownership and model-resolution surfaces but is bounded to one focused task; no task split is needed. 1. Export the approved complete-agent model policy and extend global-profile install/upgrade/remove ownership to add only missing Ghostbox model/variant fields, validate recorded values, preserve unmanaged fields and JSONC, and avoid model-only agents. 2. Align model listing with OpenCode's supported global and repository config source order while keeping all writes repository-visible in .opencode/opencode.json; revise user-facing labels/messages to describe configured policy rather than proven runtime state and consistently require restart after changes. 3. Add/update regression coverage for clean/existing profiles, ownership conflicts, idempotence, upgrade/removal, repository precedence, set/unset preservation, and configured-source reporting. Coverage choice: update existing model/global-profile suites and add focused lifecycle/preference cases because this changes persisted configuration contracts. 4. Update README and exact durable guidance established by verified behavior, then run focused tests, check, typecheck, full tests, build, and diff checks.

5. Remediate required review findings before finalization: retain source-level repository provenance and reject any model mutation shadowed by later .opencode/opencode.jsonc or same-name project agent-file model/variant declarations; correct configured provenance to follow supported agent-file ordering; decouple manifest ownership validation from current defaults and migrate only verified previously owned values to current policy while preserving changed/unmanaged values. Add focused regressions for every conflict and prior-policy lifecycle, rerun all verification, then request re-review.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Implemented the first two bounded slices. The managed global profile now has an exact one-to-one policy for all 14 complete managed agents, records only model/variant fields it adds, preserves pre-existing user model choices as unmanaged overrides, upgrades legacy manifests, removes owned fields conservatively, and refuses changed owned policy before writes. Model listing now merges supported global and repository JSON/JSONC sources while writes remain scoped to .opencode/opencode.json; unset/clear paths expose inherited configured values, top-level TUI clears now remove repository defaults, and CLI/TUI output explicitly distinguishes configured provenance from runtime/session attestation with restart guidance. Coverage: updated global-profile and model/TUI suites; focused verification passed (global-profile 30/30, model/TUI 46/46) and typecheck passed. Initial check found only import ordering, which was corrected.

Completed regression and documentation slice. README and compact AGENTS guidance now describe inherited global defaults, repository-only overrides, configured provenance, and restart requirements. Fresh Scribe handoff updated and re-read doc-3 and doc-4 only. Verification passed: pnpm check; pnpm typecheck; test/init.test.ts 199/199; test/global-profile.test.ts 30/30; full suite 796/796 with NODE_OPTIONS=--no-deprecation; pnpm build; git diff --check. Documentation impact: source-generated-sync for README/AGENTS/tests plus verified durable-doc-drift synchronized in doc-3/doc-4; no decision drift found.

Required gb-reviewer outcome: changes-requested with three must-fix findings—writes can be shadowed by later repository JSONC, same-name project agent-file precedence is reported incorrectly, and manifest validation ties old ownership values to current policy so future policy upgrades/removal can strand valid profiles. Finalization is blocked pending bounded remediation and passing re-review.

Remediated all three required review findings. Mutations now fail before writes when later repository JSONC or same-name direct/nested agent frontmatter would shadow targeted fields; configured listing follows agent-frontmatter precedence. Manifest ownership values are validated as historical evidence independent of current defaults, verified before mutation, safely migrated to current approved values, and removable without an upgrade. Added regressions for JSONC and nested agent-file conflicts plus prior-policy upgrade/removal. Verification passed: check, typecheck, init 202/202, global-profile 31/31, focused model/TUI 49/49, full suite 800/800, build, and diff-check.

Re-review resolved historical manifest lifecycle but narrowed two precedence findings to one residual defect: nested agent files must use OpenCode relative-path identities (for example team/gb-scout), not basenames. Current test encoded the wrong identity. This is the second failed review boundary for the remediation slice, so implementation is paused for gb-oracle critique before the next fix.

After gb-oracle critique, nested agent identities now derive from each agent root's relative path with slash normalization; direct and nested identities remain distinct, targeted duplicate singular/plural definitions fail closed, and unrelated mutations remain available. Added regressions for nested/direct identity, Windows separator normalization, duplicate ambiguity, and false-positive avoidance. Final gb-reviewer verdict: pass with no findings. Final verification: pnpm check, pnpm typecheck, focused model/TUI 51/51, init 204/204, global-profile 31/31, full suite 802/802 with NODE_OPTIONS=--no-deprecation, pnpm build, and git diff --check. Latest Scribe generation refreshed and primary reread doc-3/doc-4 with final reviewed facts and counts.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Moved the approved model/variant baseline into ownership-safe global-profile configuration for all complete managed agents while preserving unmanaged values and supporting verified historical-policy upgrades/removal. Repository model commands continue writing only .opencode/opencode.json, resolve supported global/project/agent sources with correct provenance, reject shadowed or ambiguous writes before mutation, reveal inherited policy on clear, and distinguish configured policy from runtime state. Updated tests, README, AGENTS, doc-3, and doc-4; final gb-reviewer passed with no findings. Verified with pnpm check, pnpm typecheck, focused model/TUI 51/51, init 204/204, global-profile 31/31, full suite 802/802, pnpm build, and git diff --check.
<!-- SECTION:FINAL_SUMMARY:END -->
