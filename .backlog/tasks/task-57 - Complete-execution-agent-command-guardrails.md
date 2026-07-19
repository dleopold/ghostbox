---
id: TASK-57
title: Complete execution-agent command guardrails
status: In Progress
assignee: []
created_date: '2026-07-19 15:49'
updated_date: '2026-07-19 23:48'
labels:
  - permissions
  - agents
  - execution
  - safety
dependencies:
  - TASK-54
references:
  - src/features/permissions.ts
  - src/features/forbin.ts
  - src/features/frontend.ts
  - src/features/scribe.ts
  - 'https://opencode.ai/docs/permissions/'
priority: medium
type: enhancement
ordinal: 46000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Close known alternate invocation gaps in the allow-by-default execution Bash profile so remote package runners, inline evaluators, and equivalent executable forms receive the intended approval prompt. This is guardrail-completeness work for implementation-capable agents, not a claim that their shell is a security sandbox or read-only boundary.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Known remote or package-runner aliases, including pnpm dlx, npm exec, yarn dlx, bunx, and materially equivalent supported forms, receive an explicit approval action consistent with npx rather than falling through to unconditional allow.
- [x] #2 Inline evaluator aliases and long forms, including node --eval and --print forms corresponding to node -e and -p, receive an explicit approval action; the supported runtime inventory is reviewed for equivalent common bypasses.
- [x] #3 Rule patterns account for no-argument, separated-argument, and equals-sign forms where the underlying command supports them, using OpenCode last-match-wins ordering correctly.
- [x] #4 Normal repository-declared package scripts and build, test, lint, and typecheck workflows remain usable without converting the execution profile into a default-deny shell policy.
- [x] #5 Generated implementation-capable agent profiles receive the updated guardrails consistently, while read-only and planning roles continue using their stricter role-specific profiles from TASK-54.
- [x] #6 Guidance and tests describe ask rules as interactive approval guardrails and acknowledge that OpenCode auto mode may approve them; no containment or sandbox guarantee is claimed.
- [x] #7 Focused tests cover each newly guarded command family, representative variants, rule ordering, generated role coverage, and preservation of documented normal verification commands.
- [x] #8 Verification includes focused permission/template tests plus pnpm check, pnpm typecheck, pnpm test, and pnpm build because generated agent surfaces change.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 The final summary includes a one-line documentation-drift assessment and recommends /map-repo after the milestone if durable workflow context may be stale.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Review Node CLI evaluator/print option forms and the current parser-faithful permission matcher, preserving TASK-54 read-only profiles and existing TASK-57 scope. 2. Add ordered ask rules for bundled and options-first Node evaluator/print forms, extend parser-faithful regressions plus normal-script coverage, and regenerate all six execution agents. 3. Run focused permission/template tests and pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check; finalize with objective evidence and documentation-drift note.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added explicit ask guardrails for pnpm dlx, npm exec/npm x, yarn dlx, bunx/bun x, and Node -e/-p/--eval/--print forms. Test disposition: update existing parser-faithful template coverage because it verifies no-argument, separated, and equals variants; last-match ordering; all execution-profile templates; retained default-allow scripts; and unchanged TASK-54 read-only/planning profiles. Regenerated managed frontend, Forbin, and Scribe artifacts. Validation passed: focused init templates 167/167; pnpm check; pnpm typecheck; pnpm test 200/200; pnpm build; git diff --check.

Remediated Node evaluator matching: ordered ask rules now cover direct bundled node -pe and -e/--eval, -p/--print, and -pe evaluator forms after pre-evaluator Node options. Parser-faithful coverage verifies common --input-type, --no-warnings, and --enable-source-maps options-first variants plus allowed normal Node/package scripts; regenerated forbin, gb-builder, gb-task-runner, gb-tester, Tela, and Scribe artifacts.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Added explicit interactive ask guardrails for package runners (pnpm dlx, npm exec/npm x, yarn dlx, bunx/bun x) and Node evaluator/print forms, then propagated them with non-containment/auto-mode guidance to every execution-profile template and regenerated managed agents. Parser-faithful tests cover no-argument, separated, equals-sign variants, ordering, role coverage, preserved pnpm scripts, and TASK-54 profile separation. Verified focused init templates (167/167), pnpm check, pnpm typecheck, pnpm test (200/200), pnpm build, and git diff --check. Documentation drift: execution-permission guidance changed; recommend /map-repo after the milestone if durable workflow context may be stale.
<!-- SECTION:FINAL_SUMMARY:END -->
