---
id: TASK-57
title: Complete execution-agent command guardrails
status: Done
assignee:
  - '@forbin'
created_date: '2026-07-19 15:49'
updated_date: '2026-07-20 00:06'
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
1. Replace --input-type wildcards with exact Node >=20 baseline commonjs/module equals and separated evaluator prefixes, retaining last-match ask ordering. 2. Update parser-faithful positive coverage and prefixed stdin/script-entrypoint -e/-p/--eval/--print allow regressions, then regenerate the six execution agents. 3. Run focused template tests and required full validation; record objective evidence and finalize with the documentation-drift note.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Added explicit ask guardrails for pnpm dlx, npm exec/npm x, yarn dlx, bunx/bun x, and Node -e/-p/--eval/--print forms. Test disposition: update existing parser-faithful template coverage because it verifies no-argument, separated, and equals variants; last-match ordering; all execution-profile templates; retained default-allow scripts; and unchanged TASK-54 read-only/planning profiles. Regenerated managed frontend, Forbin, and Scribe artifacts. Validation passed: focused init templates 167/167; pnpm check; pnpm typecheck; pnpm test 200/200; pnpm build; git diff --check.

Remediated Node evaluator matching: ordered ask rules now cover direct bundled node -pe and -e/--eval, -p/--print, and -pe evaluator forms after pre-evaluator Node options. Parser-faithful coverage verifies common --input-type, --no-warnings, and --enable-source-maps options-first variants plus allowed normal Node/package scripts; regenerated forbin, gb-builder, gb-task-runner, gb-tester, Tela, and Scribe artifacts.

Remediated options-first Node matching: replaced unrestricted node * evaluator patterns with ordered --input-type (equals and separated), --no-warnings, and --enable-source-maps pre-evaluator rules; removed invalid short -e=/-p= forms. Parser-faithful regressions cover direct/bundled and valid long-equals evaluator forms, all explicit prefixes, and post-entrypoint -e/-p/--eval/--print arguments remaining allow. Regenerated forbin, gb-builder, gb-task-runner, gb-tester, Tela, and Scribe. Validation passed: focused init templates 167/167; pnpm check; pnpm typecheck; pnpm test 200/200; pnpm build; git diff --check.

Final remediation: replaced all --input-type wildcard prefixes with literal commonjs/module values in equals and separated forms; added positive matrix coverage plus prefixed stdin/script-entrypoint -e/-p/--eval/--print allow regressions; regenerated forbin, gb-builder, gb-task-runner, gb-tester, Tela, and Scribe. Validation passed: focused permission/template test 1/1 (167 tests discovered); pnpm check; pnpm typecheck; pnpm test 200/200; pnpm build; git diff --check.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Eliminated TASK-57 input-type wildcard overmatch by enumerating the Node >=20 contract values commonjs and module in exact equals and separated evaluator ask rules. Parser-faithful tests now prove all supported pre-evaluator forms ask while prefixed stdin/script-entrypoint -e/-p/--eval/--print arguments allow; regenerated six execution agents. Verified focused template test 1/1, pnpm check, pnpm typecheck, pnpm test 200/200, pnpm build, and git diff --check. Documentation drift: permission workflow guidance changed; recommend /map-repo after the milestone if durable context may be stale.
<!-- SECTION:FINAL_SUMMARY:END -->
