---
id: TASK-104
title: Harden charter-loop runtime seams found in post-implementation review
status: To Do
assignee: []
created_date: '2026-08-15 15:09'
labels: []
dependencies: []
priority: high
ordinal: 162000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Address the architectural brittleness findings from the 2026-08-15 post-implementation review of the charter-loop chain (TASK-97..TASK-102, branch workflow/charter-loop). The state-machine core was found correct; the risk cluster is concentrated in the park seam and the OpenCode plugin runtime. Already fixed during the review pass (not in scope here): README accepted-status drift, atomic writeLoopState (temp file + rename), this repo's .gb/loop/ gitignore rule, and reclamation of the stale empty .gb/forbin/ directory.

Findings to address:

1. Park is terminal with no exit. There is no unpark/resume verb; currentIndex() in src/commands/loop.ts matches only status "active", so every transition fails on a parked loop. The only recovery is "gb loop init --force", which discards all counters, checkpoints, and reconciliation history including for done tasks. The gb-loop skill even says to report "what decision is needed to unpark it", but no unpark exists. Since ask-gates, needs-split, unsafe, and budget exhaustion all route to park, one spurious event costs the whole charter's recorded state.

2. Idle-injection is unbounded. Budgets bound checkpoints, not injections: if a session repeatedly goes idle without recording any state transition (model confusion, failing tools, denied commands), the plugin re-injects the identical continuation on every session.idle forever, consuming no budget. Nothing counts injections.

3. Ask-gate observer can be tripped by checkpoint-note content. The wrapped-form denies in LOOP_CLI_BASH_PERMISSIONS (src/features/permissions.ts) glob against raw command text. The checkpoint-note contract encourages embedding verification evidence, so a note or park --reason containing &&, ;, |, or backticks may match a deny pattern, fire the ask gate, and (per finding 1) terminally park the loop. The same pattern family exists in the backlog rules as prior art, but there an ask is an interactive prompt; in loop mode it is loop death. Needs verification against OpenCode's actual bash-permission matching semantics.

4. Plugin events are directory-scoped, not session-scoped. With an active state.json, any OpenCode session in the repo is affected: any idle session gets the continuation injected (a session opened to investigate a crash is hijacked into the loop), a permission ask in an unrelated session parks the loop, and two concurrent sessions can both drive the loop with unserialized read-modify-write on state.json.

5. Plugin failures are silent. The plugin's gb() helper returns empty output on any non-zero exit, so a corrupt or invalid ledger makes "gb loop continuation" fail invisibly and the loop dies indistinguishably from clean completion.

6. Resume-window sharpness. A kill after the final budgeted --review passes but before --finalize resumes to a budget-exhaustion park directive even though finalize is legal, because state records no review verdict; with --max-review-cycles 1 this turns a specific kill window on a completed task into a park. Related minor: latestCheckpointNote skips note-less checkpoints, so a resume can quote a stale note when a checkpoint was recorded without --note.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 A parked loop has a sanctioned recovery path that preserves recorded history (an unpark/resume transition or equivalent), documented in the gb-loop skill; init --force is no longer the only recovery
- [ ] #2 Repeated session.idle injections without an intervening state transition deterministically stop via a bounded, state-owned mechanism
- [ ] #3 The ask-gate note-content hazard is verified against OpenCode permission matching and neutralized (pattern anchoring, note-content rules in the skill, or both), with the chosen resolution recorded
- [ ] #4 Cross-session interference (foreign-session idle injection, foreign-session ask parks, concurrent writers) is mitigated or explicitly accepted with rationale in the decision or task notes
- [ ] #5 A gb loop CLI failure during continuation is surfaced distinguishably from clean completion instead of being swallowed to empty output
- [ ] #6 The finalized-review kill-window behavior and the stale-note-on-noteless-checkpoint behavior are either fixed or explicitly documented in the gb-loop skill
<!-- AC:END -->
