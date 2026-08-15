---
id: TASK-103
title: Resolve conflict between upstream Backlog instructions and Ghostbox amendments
status: Done
assignee:
  - '@claude'
created_date: '2026-08-14 20:08'
updated_date: '2026-08-15 16:16'
labels: []
dependencies: []
priority: medium
ordinal: 161000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
The upstream 'backlog instructions task-creation' guide forbids implementation plans at creation, while Ghostbox convention (AGENTS.md amendment, icculus/forbin templates) now directs advisory Draft Plans for tasks shaped by substantial research. Agents currently fetch the upstream guides verbatim, so they receive contradictory instructions. Review how agents fetch Backlog instructions and pick a mechanism that removes the contradiction: for example, narrow which upstream guides agents are told to fetch, interpose a Ghostbox-owned guide that wraps or supersedes the conflicting sections, or use upstream configuration if Backlog.md supports customizing instruction output. Small, bounded scope.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Conflicting statements between upstream guides and Ghostbox amendments are inventoried
- [x] #2 One resolution mechanism is chosen and recorded with rationale
- [x] #3 Agent guidance templates and AGENTS.md are updated so agents no longer receive contradictory task-creation instructions
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Draft Plan (advisory — findings from the 2026-08-15 instruction-context review, mechanism revised after owner discussion; verify against current code at activation).

Findings — contradiction inventory (AC#1 groundwork):
1. Direct conflict, plans at creation: upstream task-creation Step 4 says "do not add an implementation plan or speculative code approach during task creation" (sole exception: already-started work created in an active status), while the Ghostbox amendment directs an advisory Draft Plan at creation for research-shaped tasks.
2. Direct conflict, backtick quoting: upstream task-creation "Shell Quoting for Literal Backticks" instructs single-quoted arguments carrying literal backticks; Ghostbox permission hygiene forbids literal backticks in any backlog command (the wrapped-command deny treats them as substitution) and requires ANSI-C \x60 encoding. An agent following the upstream advice hits a permission ask.
3. Tension: task-execution Planning step 4 says "Do not rely on an implementation approach proposed when the task was created"; the amendment says verify Draft Plan assumptions at activation and promote what survives.
4. Mild conflict: the overview nudges every reader toward task creation; Ghostbox reserves creation for icculus and needs-split asks.
5. Charter-loop tension: task-execution "stop and ask the user" steps assume an interactive user; inside a charter the gb-loop skill park/advance rules govern.

Findings — mechanism constraints and seams:
- Verified: Backlog.md offers no instruction customization; guides are fixed built-ins shipped with the CLI, all-or-nothing per guide.
- Verified: backlog <command> --help is version-accurate per-command mechanics (input schema, reads/writes, output shape, examples) and is already the templates' rule for unfamiliar operations — it, not the guides, is the right mechanics source.
- The guides' unique doctrine content is small; agent bodies already restate most of it compressed. The single sharpest upstream rule to preserve at full strength: check acceptance criteria only from objective verification evidence, never from code presence, grep output, or implementation intent alone (task-finalization).
- The amendment text is single-sourced in src/features/backlog-guidance.ts and rendered into forbin and icculus via backlogContextGuidance(); AGENTS.md carries a third, independently worded copy.
- Current mandated fetches: forbin overview + task-execution every interaction (~930 words) and task-finalization at task end; icculus overview + task-creation (~1150 words) around creation; scribe overview (~360 words).

Chosen mechanism (AC#2): replace mandated upstream-guide fetches with role-scoped Ghostbox-owned doctrine in the shared guidance module, delegating CLI mechanics to backlog <command> --help. Contradictions are removed structurally because the conflicting text is no longer delivered; upstream guides remain a permitted optional reference with an explicit one-line precedence rule for agents that read them anyway.

Steps:
1. src/features/backlog-guidance.ts: build role-scoped doctrine blocks. Shared: search before creating or planning; CLI-only writes and no direct .backlog edits; use backlog <command> --help before unfamiliar operations and never hardcode flags or status names (discover statuses via --help, matching upstream placeholder discipline); existing permission hygiene and \x60 rule; existing Draft Plan amendment; one line stating upstream backlog instructions guides are optional reference and this guidance supersedes them where they differ.
2. Forbin block (execution + finalization doctrine): mark in progress and record/replace the plan of record at activation; append notes per slice; scope-change stop; finalization sequence — objective verification before checking each acceptance criterion (never from code presence, grep, or intent alone), check-ac/check-dod, final summary naming evidence, terminal status, no archiving; comments vs notes vs final summary in one line.
3. Icculus block (creation doctrine): search first; single-focused-PR scope test; subtasks for one goal in one subsystem vs dependencies for ordered independent work; AC quality bar (dedupe against the existing Task quality bar section rather than adding a second copy).
4. Remove the mandated fetch lines from forbin (start-of-interaction overview + task-execution, follow-task-finalization, and the fetch-matching-topic line in Backlog context lookup), icculus (overview + task-creation), and scribe (overview). Keep the backlog instructions * allow permission unchanged.
5. Resolve finding 5 in the same pass: one line in the gb-loop skill stating that inside a charter the skill park/advance rules replace ask-the-user steps.
6. AGENTS.md: exact stale-line edits only — align the amendment line and any line mandating guide fetches with the new framing.
7. Tests: update template assertions referencing backlog instructions strings and amendment wording (test/init.test.ts, test/global-profile.test.ts).
8. Record the mechanism and rationale in task notes (AC#2): ownership chosen because upstream customization is unsupported, --help supplies version-accurate mechanics, and doctrine is short and role-scoped. Drift mitigations recorded: mechanics-free doctrine, retained --help rule, and skim the upstream guides for new doctrine when bumping the backlog CLI version.
9. Verify pnpm typecheck, check, test, build; promote with pnpm local:install and restart OpenCode.

Sequencing: land this before the instruction-diet task (scribe dedup, guardrail preamble, calibration additions) — both edit the same templates and this one changes the shared guidance module they build on.

Ruled out:
- Precedence-statement-only (previous recommendation): manages the contradiction but keeps delivering the conflicting text and the ~930-1150 words of fetched guide content per session.
- Narrow fetching short of removal: guides have no section granularity.
- Interposed Ghostbox-owned wrapper doc: adds a runtime fetch and duplicates upstream content that drifts.
- Patching upstream guide text: guides ship inside the backlog binary.
- Upstream configuration: verified unsupported.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Mechanism (AC#2): replaced the mandated upstream `backlog instructions` guide fetches with role-scoped Ghostbox doctrine in src/features/backlog-guidance.ts, delegating CLI mechanics to `backlog <command> --help`. Contradictions are removed structurally because the conflicting text is no longer delivered; upstream guides remain a permitted optional reference under an explicit precedence rule.

Rationale: Backlog.md offers no per-guide instruction customization (verified), --help supplies version-accurate mechanics, and the unique doctrine is short and role-scoped.

Changes: shared context block swaps the fetch line for a --help mechanics line plus an upstream-guide precedence line (BACKLOG_HELP_MECHANICS_GUIDANCE, BACKLOG_UPSTREAM_GUIDE_PRECEDENCE_GUIDANCE). forbin drops the overview+task-execution and task-finalization fetches, keeping self-contained finalization doctrine that preserves the sharpest upstream rule (check acceptance criteria only from objective verification evidence, never code presence, grep, or intent). icculus drops the overview+task-creation fetch (creation doctrine already inline). scribe drops the overview fetch (doc/decision command forms and the --help rule already inline). gb-loop skill gains a line that charter park/advance rules replace interactive ask-the-user steps (finding 5). AGENTS.md amendment line reframed to the role-scoped-doctrine framing.

Contradiction inventory (AC#1) is the five-finding list in the Draft Plan above. Drift mitigations: doctrine stays mechanics-free, the --help rule is retained, and skim the upstream guides for new doctrine when bumping the backlog CLI version.

Verified: pnpm typecheck, check, test (368 passed), build all green.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Resolved the upstream/Ghostbox task-creation contradiction by removing mandated upstream `backlog instructions` guide fetches and running agents on role-scoped Ghostbox doctrine, with `backlog <command> --help` for version-accurate mechanics and an explicit precedence rule keeping the upstream guides as optional reference. Edited src/features/backlog-guidance.ts, forbin.ts, icculus.ts, scribe.ts, AGENTS.md, and updated test/init.test.ts. Evidence: pnpm typecheck, check, test (368 passed), and build all pass; the updated expectBacklogContextLookup asserts no `backlog instructions task-` fetch remains in the shared block.
<!-- SECTION:FINAL_SUMMARY:END -->
