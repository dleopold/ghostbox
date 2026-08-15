---
id: TASK-103
title: Resolve conflict between upstream Backlog instructions and Ghostbox amendments
status: To Do
assignee: []
created_date: '2026-08-14 20:08'
updated_date: '2026-08-15 15:44'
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
- [ ] #1 Conflicting statements between upstream guides and Ghostbox amendments are inventoried
- [ ] #2 One resolution mechanism is chosen and recorded with rationale
- [ ] #3 Agent guidance templates and AGENTS.md are updated so agents no longer receive contradictory task-creation instructions
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Draft Plan (advisory — findings from the 2026-08-15 instruction-context review; verify against current code at activation).

Findings — contradiction inventory (AC#1 groundwork):
1. Direct conflict, plans at creation: upstream task-creation Step 4 says "do not add an implementation plan or speculative code approach during task creation" (sole exception: already-started work created in an active status), while the Ghostbox amendment directs an advisory Draft Plan at creation for research-shaped tasks.
2. Direct conflict, backtick quoting: upstream task-creation "Shell Quoting for Literal Backticks" instructs single-quoted arguments carrying literal backticks; Ghostbox permission hygiene forbids literal backticks in any backlog command (the wrapped-command deny treats them as substitution) and requires ANSI-C \x60 encoding. An agent following the upstream advice hits a permission ask.
3. Tension: task-execution Planning step 4 says "Do not rely on an implementation approach proposed when the task was created"; the amendment says verify Draft Plan assumptions at activation and promote what survives. Reconcilable in spirit (verify is not rely) but contradictory as literal instruction.
4. Mild conflict: the overview ("Create a task when the work requires planning...") nudges every reader toward task creation; Ghostbox convention reserves creation for icculus and needs-split asks, and normal build workflows create no tasks by default.
5. Charter-loop tension: task-execution Scope Changes ("stop and ask the user") and Subtasks ("ask before moving to the next") assume an interactive user; inside a charter the gb-loop skill park/advance rules govern. Covered by the skill, but no precedence statement exists.

Findings — mechanism constraints and seams:
- Verified: Backlog.md offers no instruction customization. backlog instructions --help exposes only fixed built-in guides and backlog config list has no related key, so the "upstream configuration" option in the description is unavailable.
- The amendment text is already single-sourced in src/features/backlog-guidance.ts and rendered into both forbin and icculus bodies via backlogContextGuidance(); AGENTS.md carries a third, independently worded copy. The upstream guides are fetched at runtime (forbin: overview + task-execution each interaction, finalization at the end; icculus: overview at start, task-creation before creating).

Approach (AC#2 recommendation: option a):
a. Precedence statement, minimal: extend the shared amendment in backlog-guidance.ts with one sentence stating that Ghostbox amendments supersede conflicting upstream guide statements, naming both known conflicts (Draft Plans at creation; backtick quoting/\x60 hygiene). Upstream guides stay fetched for procedure; the contradiction stops being an instruction conflict because precedence is explicit.
b. Ruled out — narrow fetching: guides are all-or-nothing (no section granularity), so avoiding the conflicting sections means dropping task-creation entirely and maintaining a Ghostbox summary that drifts from upstream procedure.
c. Ruled out — interposed Ghostbox-owned wrapper doc: adds a runtime fetch and duplicates upstream content that drifts; heaviest option for the same effect as (a).
d. Ruled out — patching upstream guide text: guides ship inside the backlog binary.

Steps:
1. Extend the amendment constant in src/features/backlog-guidance.ts with the precedence sentence covering conflicts 1 and 2; consider one clause acknowledging conflict 3 (activation verification is the required form of not relying on creation-time plans).
2. Regenerate affected templates (forbin, icculus render the shared block). Align the AGENTS.md amendment line with the precedence framing — exact stale-line edit only, or reduce it to a pointer at the shared template wording if the executor confirms AGENTS.md length matters (see context-review report).
3. Decide whether conflict 5 needs a line in the gb-loop skill ("inside a charter, skill park/advance rules supersede the upstream ask-the-user steps") or is already unambiguous; record the decision either way.
4. Update template-content assertions (test/init.test.ts, test/global-profile.test.ts reference amendment wording).
5. Record the chosen mechanism and rationale in task notes (AC#2), citing the verified absence of upstream customization.
6. Verify pnpm typecheck, check, test, build; promote with pnpm local:install and restart OpenCode.
<!-- SECTION:PLAN:END -->
