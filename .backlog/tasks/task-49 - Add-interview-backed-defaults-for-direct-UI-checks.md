---
id: TASK-49
title: Add interview-backed defaults for direct UI checks
status: Done
assignee:
  - '@forbin'
created_date: '2026-07-19 02:15'
updated_date: '2026-07-19 04:10'
labels:
  - workflow
  - forbin-loop
  - agent-browser
  - backlog
  - ux
dependencies:
  - TASK-48
references:
  - src/features/forbin.ts
  - src/features/agents.ts
  - test/init.test.ts
priority: high
ordinal: 38000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Make direct UI checks usable without repeating stable app lifecycle instructions. The lazy gb-ui-check workflow must discover one canonical Backlog document titled exactly Direct UI Check Configuration. When it is absent or incomplete, the workflow inspects safe repository evidence, proposes likely values with source citations and confidence, conducts a visible one-decision-at-a-time user interview, and creates or completes the document through the Backlog CLI only after explicit approval. Normal Forbin may conduct the interview directly. In /forbin-loop, hidden workers must not interview the user: they return a concise configuration-required proposal, the visible controller conducts the interview, and a fresh worker receives the approved values, persists the document, and resumes the same task. Stable defaults include launch, base URL, readiness, reuse, environment allowlist, isolation, cleanup, artifact root, and default interaction/safety boundaries; task-specific paths, expected outcomes, and safety-sensitive approvals remain per check. Repository evidence is proposal input only, never authority; no secrets, real credentials, browser launch, agent-browser installation, or guessed values are allowed during configuration.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 gb-ui-check searches Backlog for the exact title Direct UI Check Configuration only when a direct check is requested or warranted, and one complete exact match supplies stable repository defaults without adding always-on context
- [x] #2 The configuration contract covers launch command, base URL, readiness probe and bound, reusable-app policy, environment allowlist, isolation inputs, owned cleanup, artifact root, and default interaction and safety boundaries while excluding credentials and secrets
- [x] #3 When the document is absent or incomplete, discovery inspects only safe likely sources such as package scripts, README or AGENTS guidance, framework and test configuration, Compose files, health routes, and environment-example variable names; each proposed value includes evidence and confidence and is never silently adopted
- [x] #4 The interactive workflow asks one owner decision at a time, asks only about unresolved or low-confidence values, shows the complete proposed configuration, and requires explicit approval before any document write
- [x] #5 After approval, the workflow creates or updates the canonical document through direct Backlog CLI commands, records approved values and evidence references, and never edits Backlog Markdown directly
- [x] #6 Missing Backlog access, multiple exact-title matches, declined approval, unresolved required values, or unsafe repository evidence produces a blocked result without creating or overwriting a configuration document
- [x] #7 Explicit current user approval overrides task instructions, task instructions override approved repository defaults, and repository evidence is used only to propose values; persisted defaults never imply approval for production, real accounts, credentials, destructive effects, payments, external messages, or shared data
- [x] #8 Normal Forbin can complete the discovery interview and resume the requested check, while /forbin-loop keeps the interview visible in the parent controller, does not stream worker scratch context, and resumes with a fresh one-task worker only after approved configuration is available
- [x] #9 A configuration-required loop handoff is narrowly resumable and does not weaken ordinary serial stop, dependency-skip, dirty-worktree, failed-verification, or non-done terminal-state rules
- [x] #10 Worker prompts use approved stable defaults by reference and carry only task-specific paths, expected outcome, override evidence, and required approval boundaries, reducing duplicated lifecycle text
- [x] #11 Configuration setup performs no browser launch, agent-browser installation, upgrade, doctor, package installation, app launch, or stateful interaction; the existing gb-ui-check preflight and safety contract still governs the later check
- [x] #12 Source templates, regenerated managed artifacts, compact AGENTS and README guidance, and doc-1, doc-3, and doc-4 consistently describe the canonical configuration and visible interview ownership without duplicating the full schema or skill mechanics
- [x] #13 Tests cover exact-title discovery, complete reuse, absent and incomplete documents, evidence proposals, one-question-at-a-time approval, approved creation and update, no-write cancellation, multiple matches, unavailable Backlog, precedence, loop handoff and resume, prompt-size regression, idempotence, and preservation of existing UI-check terminal semantics
- [x] #14 Focused template and workflow tests plus pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass; generated source and artifact content matches
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
1. Preserve the completed TASK-48 gb-ui-check baseline and extend the lazy skill with exact-title Backlog configuration discovery, safe evidence proposals, one-decision-at-a-time approval, canonical CLI persistence, precedence, and no-launch setup boundaries. 2. Update normal Forbin plus loop/task-runner contracts for visible configuration-required handoff and fresh-worker resume while retaining ordinary stop and dependency semantics. 3. Regenerate owned managed artifacts, then integrate compact AGENTS/README and doc-1/doc-3/doc-4 guidance without duplicating the schema. 4. Add and update focused template/workflow tests for discovery, approval, blocking, precedence, handoff, prompt size, idempotence, and retained terminal semantics. 5. Run focused tests and full check, typecheck, test, build, and diff hygiene. Test disposition: add and update because the workflow introduces new approval and resume branches not defended by existing TASK-48 coverage.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Parallel wave and fan-in complete: extended gb-ui-check with exact-title canonical configuration discovery, complete stable-default schema, safe evidence/source/confidence proposals, one-question-at-a-time visible interview plus exact final approval, CLI-only create/update, authority precedence, blocked edge cases, and no-launch/no-install setup. Normal Forbin owns its interview; loop discovery returns configuration-required, the visible controller approves, and a fresh worker persists/re-reads before same-task resume without weakening terminal semantics. Regenerated artifacts and updated compact guidance, README, doc-1, doc-3, and doc-4. Test disposition: add/update focused template, install, prompt-size, handoff, blocking, precedence, persistence, and retained lifecycle assertions; focused Forbin/Scribe tests passed 55.

Final validation: focused init/template workflow tests passed 68; agent-browser lifecycle fixture passed 2; full pnpm test passed 163; pnpm check, pnpm typecheck, pnpm build, and git diff --check passed. Generated artifacts were regenerated through gb init and install tests assert source/template parity and idempotence. Direct UI decision: not-warranted because this task changes workflow templates, docs, and tests without a user-facing app interaction; no browser launched. Documentation drift: none identified after updating README, AGENTS, doc-1, doc-3, and doc-4.

Post-review correction (task intentionally left Done per user request): fixed the absent-document path to create the canonical document, capture the returned ID, update that new ID with the exact approved content, then re-read and validate the title/body before launch or resume. Added safe partial-failure handling that blocks without launching, deleting, retrying creation, or creating a duplicate exact match; later completion uses the existing incomplete document with current approval. Regenerated gb-ui-check and strengthened the regression assertion. Validation passed: 35 focused Forbin/configuration tests, 163 full tests, pnpm check, pnpm typecheck, pnpm build, and git diff --check.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented interview-backed Direct UI Check Configuration defaults in the lazy gb-ui-check workflow, including exact-title discovery, complete approved schema, safe evidence/confidence proposals, one-decision visible approval, CLI-only persistence, authority and safety boundaries, and no-launch setup. Normal Forbin now owns its interview; /forbin-loop uses a narrow configuration-required pause, visible controller approval, and fresh-worker persistence/resume while retaining all terminal and cleanup rules. Regenerated managed artifacts and aligned README, AGENTS, doc-1, doc-3, and doc-4. Verified with 68 focused init/template tests, 2 agent-browser fixture tests, 163 full tests, check, typecheck, build, and diff hygiene. Documentation drift: none identified.

Post-review fix: corrected absent-document persistence to create, capture ID, update approved content, and validate before use, with safe partial-failure handling and regression coverage.
<!-- SECTION:FINAL_SUMMARY:END -->
