---
id: TASK-112
title: Add Backlog-checkpointed Harpua continuation
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-16 03:18'
updated_date: '2026-08-16 05:38'
labels:
  - workflow
  - loop
  - opencode
  - recovery
dependencies:
  - TASK-109
references:
  - TASK-104
  - src/features/forbin.ts
  - src/features/backlog-guidance.ts
  - src/commands/global-profile.ts
  - test/init.test.ts
  - test/global-profile.test.ts
priority: high
type: feature
ordinal: 170000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Implement simple user-resumable Harpua execution without a custom resume command or state machine. Harpua uses the current OpenCode checklist while its session exists and writes concise structured progress to the active Backlog task at meaningful boundaries. When the user says continue, Harpua reconciles checklist, Backlog, and Git; in a replacement session it reconstructs the checklist from durable task checkpoints and a lightweight ordered workflow receipt when present. Ambiguous or conflicting evidence stops for one owner decision.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 When Harpua activates a task, it assigns and marks it In Progress when needed, verifies or updates the executable Implementation Plan, and records its place in the approved ordered workflow.
- [ ] #2 At every meaningful worker-slice, review, remediation, or deliberate-stop boundary, Harpua records one concise Backlog checkpoint with STATE, EVIDENCE, SURPRISES or DEAD ENDS, REVIEW, and NEXT.
- [ ] #3 Checkpoint cadence excludes per-tool and speculative updates; every recorded claim is cross-checked against worker provenance, command exit status, and the current Git diff before the Backlog write.
- [ ] #4 Backlog writes use only approved direct CLI forms, preserve existing notes and task semantics, contain no secrets or oversized logs, and remain compatible with Backlog automatic commits.
- [ ] #5 For multi-task work, a lightweight workflow receipt records the exact ordered task IDs, workflow branch, no-push rule, mandatory review, and committer routing in durable Backlog context without creating a new runtime file or task.
- [ ] #6 A current-user continue instruction in the same OpenCode session resumes from the checklist after reconciling it with the active Backlog task and Git; no extra slash command, terminal command, or approval question is required.
- [ ] #7 In a replacement session, continue finds the relevant Harpua-assigned In Progress task, reads its plan and latest checkpoint plus any workflow receipt, inspects branch and Git state, and rebuilds the checklist before dispatching new work.
- [ ] #8 If multiple candidate tasks, missing workflow order, ownership conflicts, unexpected dirty paths, stale review evidence, or inconsistent Backlog and Git state make reconstruction ambiguous, Harpua asks one precise owner question and performs no mutation first.
- [ ] #9 Continuation never resets history, invents completed work, repeats recorded dead ends without new evidence, expands scope, or treats a checklist entry as proof of implementation or review.
- [ ] #10 No /loop-resume command, hidden resumer agent, driver handoff transition, budget-extension mechanism, .gb/loop write, or custom continuation plugin is introduced.
- [ ] #11 Focused generated-template and workflow tests cover checkpoint format and cadence, same-session continue, replacement-session reconstruction, ambiguity stops, workflow receipt preservation, Backlog auto-commit compatibility, and absence of retired resume machinery.
- [ ] #12 pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass; finalization includes independent review and one documentation-drift line.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Draft Plan (advisory — verify TASK-108/TASK-109 output and Backlog CLI mechanics at activation).

Verified findings:
- Backlog task fields already provide durable status, assignee, executable plan, implementation notes or comments, acceptance evidence, and final summary.
- OpenCode todos persist with one session and are appropriate for live working order, but replacement sessions need reconstruction from repository-owned facts.
- Git status, diff, branch, and commits can objectively confirm or reject checkpoint claims.
- The former terminal-only resume problem disappears when continuation is a normal Harpua user turn rather than a loop state transition.

Implementation seams:
- Add a concise checkpoint contract to the Harpua source template and shared Backlog execution guidance. Prefer one replaceable latest checkpoint or a bounded append form that preserves pre-existing notes; verify the installed Backlog CLI before choosing exact flags.
- Define meaningful boundaries mechanically: worker result verified, review verdict verified, remediation verified, commit/finalization boundary, or deliberate stop.
- Define same-session continue as checklist reconciliation, not blind continuation.
- Define replacement-session reconstruction order: Backlog task and receipt, Git branch/status/diff/commits, then rebuilt checklist.
- Keep the workflow receipt minimal and durable; do not parse it into a new state machine or synchronize it continuously with the checklist.
- Add tests to the generated Harpua/global-profile templates and exact stale guidance.

Ruled out:
- A dedicated resume agent or CLI transition, because the user instruction itself starts a normal Harpua turn.
- Per-slice ledger files or custom counters.
- Treating Backlog prose as machine-enforced lifecycle state; Harpua verifies it against Git and asks on ambiguity.
- Writing every checklist update to Backlog, because that recreates synchronization complexity and noisy commits.
<!-- SECTION:PLAN:END -->
