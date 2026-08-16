---
id: TASK-111
title: Default fresh Ghostbox Backlog initialization to automatic commits
status: Done
assignee:
  - forbin
created_date: '2026-08-16 03:14'
updated_date: '2026-08-16 15:52'
labels:
  - backlog
  - init
  - workflow
dependencies: []
references:
  - src/features/backlog.ts
  - src/commands/init.ts
  - src/program.ts
  - src/features/setup.ts
  - test/init.test.ts
modified_files:
  - AGENTS.md
  - README.md
  - src/features/backlog.ts
  - src/features/setup.ts
  - src/program.ts
  - test/global-profile.test.ts
  - test/init.test.ts
priority: medium
type: enhancement
ordinal: 169000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Make automatic Backlog.md commits the Ghostbox default for newly initialized repositories while preserving existing repository configuration unless the current user explicitly requests a change. Replace the current opt-in CLI semantics with a clear opt-out for fresh initialization, keep initialization idempotent, and synchronize setup guidance, help text, tests, README, and exact AGENTS guidance.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A fresh gb init backlog configures Backlog autoCommit to true by default after successful Backlog initialization.
- [x] #2 An existing .backlog repository keeps its current autoCommit value during ordinary repeated initialization.
- [x] #3 A documented explicit opt-out lets the user initialize a fresh repository with automatic commits disabled without using force or editing Backlog files directly.
- [x] #4 The retired --backlog-auto-commit opt-in is either migrated compatibly or rejected with a clear replacement message; CLI behavior and help do not leave two conflicting controls.
- [x] #5 Backlog config writes continue through the Backlog CLI and never edit .backlog/config.yml directly.
- [x] #6 Focused tests cover fresh default-on initialization, fresh explicit opt-out, existing true preservation, existing false preservation, repeated initialization, command failure, and argument/help parsing.
- [x] #7 README, /gb-setup guidance, project AGENTS guidance, and Commander help consistently describe automatic commits as the fresh-project default and existing-setting preservation as the migration rule.
- [x] #8 pnpm check, pnpm typecheck, focused init tests, pnpm test, pnpm build, and git diff --check pass; finalization records one documentation-drift line.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Classification: ready.

Implementation plan:
1. Replace the visible opt-in with --no-backlog-auto-commit. Keep the retired positive spelling as a hidden compatibility alias so existing automation remains accepted without presenting conflicting help.
2. Detect whether .backlog existed before initialization. For fresh repositories only, configure autoCommit explicitly through backlog config set using true by default or false after the opt-out; never rewrite an existing repository setting.
3. Update focused tests for fresh default-on, fresh opt-out, existing-setting preservation, repeated init, config-command failure, argument parsing, help, and setup-template guidance. Test disposition: update the existing init and global-profile suites rather than add a new file.
4. Synchronize README, setup-template text, and exact project AGENTS guidance.
5. Run the required focused and full checks, inspect the diff, assess durable documentation drift, then finalize from objective evidence.

Verified assumptions and deviations from the Draft Plan:
- Current Backlog CLI supports config set autoCommit with a boolean value and owns all configuration writes.
- Commander negated options default the shared boolean attribute to true; a hidden positive option can preserve the retired spelling while only the opt-out appears in help.
- Existing repositories can be distinguished before backlog init and will receive no autoCommit config write.
- Deviation: configure false explicitly for a fresh opt-out rather than relying on the Backlog CLI default, so the requested disabled state is objective and version-independent.

Rejected complexity:
- No tri-state or existing-repository setting mutation is needed because ordinary and flagged reinitialization must preserve existing configuration.
- No direct config.yml editing or new configuration abstraction is warranted.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Activation evidence: gb start --agent passed silently; TASK-111 is ready and bounded. The Draft Plan matches the current init flow, Commander wiring, setup template, and tests. Backlog CLI help confirms config set owns configuration writes; init help does not expose an autoCommit initializer. Context7 documentation lookup was unavailable due service quota, so Commander 12.1.0 behavior was verified from the installed package source and typings. Initial git status was clean.

Implementation completed within the planned scope. Fresh Backlog initialization now configures autoCommit explicitly through the Backlog CLI: true by default and false for --no-backlog-auto-commit. Existing .backlog repositories receive no autoCommit configuration write. The retired positive spelling is accepted as a hidden compatibility alias, while generated help exposes only the opt-out.

Criterion evidence:
- Focused tests assert fresh default true, fresh opt-out false, existing true and false file preservation, repeated initialization with one configuration write, configuration-command failure propagation, option parsing, hidden alias compatibility, Commander help, and /gb-setup guidance.
- README and project AGENTS guidance now state the fresh default, opt-out, and existing-setting preservation rule. Source help output from pnpm dev init --help showed only --no-backlog-auto-commit with the preservation text.
- Production configuration remains a backlog config set invocation; no production code reads or edits config.yml.

Verification passed: focused Vitest selection (15 passed), pnpm check, pnpm typecheck, pnpm test (366 passed), pnpm build, and git diff --check. The initial full test run exposed one stale force-test call-count assertion; it was updated for the intentional fresh-project configuration command, and the full suite then passed.

Documentation drift: README, /gb-setup, and exact project AGENTS guidance were synchronized; durable Backlog docs contain only generic workflow-record semantics and require no update or decision record.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Fresh Backlog projects now enable automatic Backlog commits by default through backlog config set autoCommit true, while --no-backlog-auto-commit explicitly configures false. Existing .backlog repositories preserve either current value without a configuration write, including repeated initialization. The retired positive option remains a hidden compatibility alias, and visible Commander help presents only the opt-out. README, /gb-setup, and project AGENTS guidance are synchronized. Evidence: focused tests passed 15 assertions, the full suite passed 366 tests, pnpm check and pnpm typecheck passed, pnpm build succeeded, source CLI help showed the intended option, and git diff --check passed. Documentation drift: user and generated guidance were updated; no durable Backlog document or decision drift remains.
<!-- SECTION:FINAL_SUMMARY:END -->
