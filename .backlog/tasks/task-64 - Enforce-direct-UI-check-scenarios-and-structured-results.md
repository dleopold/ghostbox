---
id: TASK-64
title: Enforce direct UI-check scenarios and structured results
status: In Progress
assignee:
  - '@gb-task-runner'
created_date: '2026-07-22 16:08'
updated_date: '2026-07-22 21:30'
labels:
  - agent-browser
  - ui-check
  - forbin
  - workflow
  - validation
dependencies:
  - TASK-63
references:
  - src/features/forbin.ts
  - src/features/forbin-policy.ts
  - src/features/agents.ts
  - test/init.test.ts
  - test/agent-browser-workflow.test.ts
priority: high
type: feature
ordinal: 53000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Make direct agent-browser checks follow explicit scenario outcomes and produce validated, outcome-linked result envelopes instead of relying on free-form agent summaries. Integrate those validated results with normal Forbin and forbin-loop finalization while distinguishing machine assertions from agent observations and preserving existing safety and serial queue semantics.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Each run records the task-specific paths, expected outcomes, permitted interactions, and required approvals before browser interaction begins
- [ ] #2 The managed workflow requires a fresh snapshot before reference-based interaction, refreshes references after material page changes, evaluates explicit outcomes, and collects bounded diagnostics for failures or uncertainty
- [ ] #3 The result schema distinguishes machine-evaluated assertions from agent observations and represents passed, partial, failed, blocked, unsafe, and application-safety-stop outcomes without collapsing them into a generic browser failure
- [ ] #4 Every claimed outcome links to the relevant path, assertion or observation, browser evidence, diagnostic evidence, approval record, and cleanup result
- [ ] #5 A validator rejects missing required fields, invalid evidence paths, mismatched task or run identities, contradictory statuses, unsupported approvals, passed outcomes without sufficient evidence, and successful finalization without verified owned-resource cleanup
- [ ] #6 Normal Forbin and gb-task-runner consume validated results, and forbin-loop preserves its existing stop, resume, and dependency-skip behavior for every non-done terminal state
- [ ] #7 Agent scratch output and raw browser transcripts remain bounded and are not substituted for the structured final result or streamed through loop handoffs
- [ ] #8 Automated coverage includes successful machine assertions, observation-only partial results, assertion failure, browser diagnostics, application safety stops, malformed envelopes, identity mismatch, missing cleanup evidence, and loop propagation
- [ ] #9 Managed templates, generated artifacts, focused tests, pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check remain synchronized and pass
<!-- AC:END -->
