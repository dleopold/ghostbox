---
id: TASK-104
title: Harden charter-loop runtime seams found in post-implementation review
status: In Progress
assignee:
  - '@claude'
created_date: '2026-08-15 15:09'
updated_date: '2026-08-15 17:05'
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
- [x] #1 A parked loop has a sanctioned recovery path that preserves recorded history (an unpark/resume transition or equivalent), documented in the gb-loop skill; init --force is no longer the only recovery
- [x] #2 Repeated session.idle injections without an intervening state transition deterministically stop via a bounded, state-owned mechanism
- [x] #3 The ask-gate note-content hazard is verified against OpenCode permission matching and neutralized (pattern anchoring, note-content rules in the skill, or both), with the chosen resolution recorded
- [x] #4 Cross-session interference (foreign-session idle injection, foreign-session ask parks, concurrent writers) is mitigated or explicitly accepted with rationale in the decision or task notes
- [x] #5 A gb loop CLI failure during continuation is surfaced distinguishably from clean completion instead of being swallowed to empty output
- [x] #6 The finalized-review kill-window behavior and the stale-note-on-noteless-checkpoint behavior are either fixed or explicitly documented in the gb-loop skill
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Draft Plan (advisory — written from the 2026-08-15 post-implementation review findings; verify against current code at activation).

Suggested sequencing: verification spike first (steps 1-2), then one schema change batching all new state fields (step 3), then CLI, plugin, permissions, skill, tests.

1. Verification spike — OpenCode permission matching (AC#3):
- Empirically test whether bash permission patterns glob raw command text or parse argv: in a scratch repo under forbin's rules, run gb loop checkpoint --note strings containing &&, ;, |, and backticks and observe whether the wrapped-form denies fire an ask. Record the observed semantics in task notes before designing the fix.
- If raw-text matching is confirmed, preferred fix: add --note-file <path> (and --reason-file) to checkpoint/park so note text leaves the command line entirely; the agent writes the note via its file-write tool, keeping bash text metachar-free. The wrapped-form denies stay intact (they exist to stop chained-command smuggling). Skill switches the note contract to note-file. Keep --note for human/interactive use.
- Scope any change to LOOP_CLI_BASH_PERMISSIONS; the backlog rules share the pattern family but an interactive ask there is acceptable, so leave them alone.

2. Verification spike — plugin surface (AC#4, AC#5):
- Confirm against the installed OpenCode version: which properties permission events carry (sessionID?), and whether a non-injection notification channel exists (e.g. client.tui toast) for error surfacing. Findings drive steps 6-7.

3. State schema evolution (one change, src/commands/loop.ts):
- Add optional fields in a single pass so the version story is decided once: injectionsSinceTransition (non-negative int, default 0), and if step 8 chooses the fix path, a review-outcome marker on review checkpoints. Decide whether these stay within version 1 as optional-with-default (state is disposable; mid-charter tolerance matters little) or bump to version 2 with no v1 migration. Validator covers the new fields either way.

4. Resume verb (AC#1):
- resumeLoop(state, note?) transition: parked -> active for the single current task, preserving phase, counters, checkpoints, and reconciliation record. The validator already treats parked as the current task (phase allowed, ordering invariant), so flipping status is validator-compatible. Illegal when no task is parked. Consider appending the resume note to the task note rather than overwriting the park reason.
- Wire gb loop resume [--note] in src/program.ts; resets injectionsSinceTransition like every transition.
- Containment decision (deliberate): do NOT add resume to LOOP_CLI_BASH_PERMISSIONS. Resume is user-only, run in a terminal; if forbin could run it, the loop could unpark itself and the ask-gate stop signal loses meaning. Document this in the skill (park report tells the user the exact resume command to run).

5. Injection bounding (AC#2):
- Every gb loop continuation that returns a continue/report prompt increments injectionsSinceTransition; every state transition (checkpoint, reconcile, advance, park, resume) resets it to 0. At a small cap (e.g. 3), continuation stops returning the continue prompt and instead parks (or returns a deterministic final notice and parks) so an idle-spin session cannot re-inject forever. Note the deviation: continuation becomes a mutating command; it is the single seam the plugin calls, and the counter is bookkeeping, not a task transition — record this rationale against the one-mutation-per-command note.

6. Plugin error surfacing (AC#5, src/features/loop-plugin.ts):
- gb() currently maps any non-zero exit to empty output. Change: for the continuation call, a non-zero exit injects a fixed code-generated failure notice (command, exit code, stderr) telling the user the loop is halted and to inspect .gb/loop/state.json. This is code-built text, not prose interpretation. It must be bounded: reuse the injection cap (or a did-report-error latch) so a failing CLI does not cause an error-injection spin. Update the template assertions in test/loop-continuation.test.ts.

7. Cross-session scoping (AC#4):
- Options, decided after step 2 findings: (a) bind the loop to a session — plugin passes --session <id> to continuation; first injection binds it in state; idle events from other sessions are ignored; park signals honored from any session (conservative); explicit user resume clears the binding so crash-restart can rebind. (b) Explicitly accept single-driver usage: document in skill + README that one OpenCode session per repo drives a charter, note the atomic-write guarantee, and record acceptance rationale in task notes. Concurrent read-modify-write beyond atomic rename (lockfile) is likely over-engineering for single-user use — if accepted, say so explicitly.

8. Kill-window and stale note (AC#6):
- Kill window: either record pass/fail on review checkpoints so deriveLoopDirective can distinguish a passed final review (permitting a finalize directive at exhausted budget) from an exhausted-with-findings state, or document in the skill that a kill between the final passed review and finalize resumes to a park and the user finalizes manually after resume. Fix preferred if step 3 already touches the checkpoint record; documentation acceptable.
- Stale note: make the iteration/review checkpoint forms require a note (CLI-enforced, matching the skill contract), and/or change latestCheckpointNote to return null when the newest checkpoint lacks a note instead of skipping backwards. Finalize stays note-optional.

9. Skill and docs (src/features/forbin.ts gbLoopSkillTemplate, README, AGENTS.md):
- Park rules section gains the resume procedure (user-only command, what the park report must state); checkpoint contract switches to note-file if step 1 lands it; add the single-driver assumption if 7(b) is chosen. Keep AGENTS.md deltas to exact stale lines only.

10. Tests and eval:
- Unit: resume legal/illegal paths, injection counter reset-and-cap, note-file reading, review-outcome gating if built, plugin template assertions.
- Extend the TASK-102 scratchpad harness (setup-fixture.sh / eval.sh pattern) with: spurious-park-then-resume (counters preserved), injection-cap park on a no-transition idle spin, and a metachar-laden note surviving the permission rules. Record evidence in task notes.
- Finish with pnpm typecheck, check, test, build; promotion via pnpm local:install + OpenCode restart.

Ruled out:
- Auto-approving, filtering, or classifying permission asks in the plugin — the ask gate is the stop signal (decision-2); any softening destroys containment.
- Model-side spin detection or any plugin parsing of agent text — decision-2 guardrail: code validates what agents did, never interprets what they said.
- A resume that resets counters or budgets — would turn park into a budget-laundering loophole; resume must preserve history exactly.
- Granting forbin the resume verb — see step 4 containment decision.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
## Verification spikes (done first, before design)

**AC#3 — OpenCode permission matching (verified against the installed OpenCode 1.18.16 binary, not inferred).** The shell tool parses the command with tree-sitter-bash and, for every `command` node in the parse tree, adds the node's *raw text* to the permission pattern set (`ShellTool.collect` -> `patterns.add(Pi(node))`, where `Pi` returns `node.text` trimmed). `Permission.ask` then evaluates each collected text against the configured ruleset with `findLast(rule => match(permission, rule.permission) && match(text, rule.pattern))`, defaulting to `ask`; last matching rule wins, which is what the config docs embedded in the binary also state. So matching is a glob over raw command text **including quoted arguments** — a `&&`, `;`, `|`, or backtick inside a quoted `--note` is matched against the wrapped-form denies exactly as if it were an operator. Two corrections to the finding as written: (a) the wrapped forms resolve to `deny`, not `ask` — a deny short-circuits before the `Asked` event is published, so it blocks the checkpoint rather than parking the loop; either way the transition is lost; (b) the graver problem is upstream of permissions — backticks and `$(…)` inside a double-quoted argument are command substitution, so the shell would execute them before gb ever ran.

**Chosen resolution:** move note text off the command line entirely. `gb loop checkpoint --note-file <path>` and `gb loop park --reason-file <path>` read the text from a file the agent writes with its file-write tool; the skill's note contract now mandates `.gb/loop/note.md`. `--note`/`--reason` remain for human and interactive use. `LOOP_CLI_BASH_PERMISSIONS` keeps its wrapped-form denies intact — they exist to stop chained-command smuggling and are not weakened. The rationale is recorded in the permissions comment so the next reader does not "simplify" the denies away.

**AC#4/AC#5 — plugin surface (verified against the installed SDK type definitions).** `session.idle` carries `properties.sessionID`; `permission.updated` carries a full `Permission` object which includes `sessionID`. Session scoping is therefore implementable. `tui/show-toast` exists as a route, so a non-injection channel is available, but injection was sufficient for the failure notice and keeps the plugin's single output mechanism.

## What changed

1. **Resume verb (AC#1).** `resumeLoop` (`src/commands/loop.ts`) flips the parked task back to active, preserving phase, counters, checkpoints, and the reconciliation record; the park reason is kept and the resume decision appended (`<reason> | resumed: <note>`). Wired as `gb loop resume [--note|--note-file]`. Deliberately **not** added to `LOOP_CLI_BASH_PERMISSIONS`: it falls through to the `"gb loop *": deny` family, so forbin cannot unpark itself and the ask gate keeps its meaning (asserted in `test/init.test.ts`). `gb loop status` now prints the exact resume command and the preserved counters for a parked task, so the park report can quote it.

2. **Injection bounding (AC#2).** New optional state field `injectionsSinceTransition` (absent = 0). `gb loop continuation` increments it on every prompt it returns; every transition (checkpoint, reconcile, advance, park, resume) resets it to 0. At `LOOP_MAX_IDLE_INJECTIONS` (3) `deriveLoopDirective` returns `stop: injection-cap`, and the continuation command parks the loop and returns a one-time notice instead of the prompt; subsequent calls return empty. Deviation noted deliberately: `continuation` is now a mutating command. It is the single seam the plugin calls and the counter is bookkeeping, not a task transition, so the one-mutation-per-command rule is unaffected.

3. **Ask-gate note hazard (AC#3).** `--note-file`/`--reason-file` as above, plus a CLI-enforced note requirement on iteration and review checkpoints (finalize stays note-optional).

4. **Cross-session interference (AC#4).** Mitigated, not accepted. New optional state field `driverSessionID`: the first continuation binds the loop to its session; idle events from any other session in the repository return empty and consume no injection. Ask-gate parks are also session-scoped (`gb loop park --session`) — a gate in an unrelated session is not this loop's stop signal, and the driver's own gates still park it. A caller with no `--session` (a user at a terminal) is never blocked. `gb loop resume` clears the binding so a restarted or replaced session can rebind. **Explicitly accepted, with rationale:** concurrent read-modify-write beyond the atomic temp-file+rename is not serialized with a lockfile. Binding removes the accidental multi-driver path; two sessions deliberately driving one charter is out of scope for single-user local use, and a lockfile would add a failure mode (stale locks) worse than the risk it removes. Stated in the skill's new "Session scope" section and in the README.

5. **Plugin failure surfacing (AC#5).** `gb()` now returns `{ok, stdout, stderr, code}` instead of collapsing failure to empty output. A non-zero exit from the continuation call injects a code-built halt notice naming the command, exit code, and stderr, telling the user to inspect `.gb/loop/state.json` — and it is latched (`reportedFailure`) so a persistently failing CLI reports once rather than becoming its own injection spin. The latch clears on the next successful call.

6. **Kill window and stale note (AC#6).** Both fixed rather than documented. A review checkpoint can record `reviewPassed: true` (`gb loop checkpoint --review --passed`); when the newest checkpoint is a passed review, `deriveLoopDirective` returns a new `finalize` directive and the continuation asks for the finalize/reconcile/advance sequence instead of a budget-exhaustion park. The check is on the *newest* checkpoint, so any work recorded after the verdict makes the pass stale and the budget report returns. `latestCheckpointNote` no longer searches backwards: it returns the newest checkpoint's note or null, so a resume can never quote a stale "NEXT" from an older slice.

Schema decision: both new fields stay within version 1 as optional-with-default rather than bumping to version 2. The ledger is disposable and never migrates, but a mid-charter gb upgrade should not invalidate an in-flight loop; the validator covers both fields when present. Covered by a test that drives a hand-written pre-hardening ledger.

## Evidence

`pnpm typecheck`, `pnpm check`, `pnpm build`: clean. `pnpm test`: 400 passed, 1 failed — `test/agent-browser-application.test.ts > rejects bounded shutdown while an owned process-group descendant survives`, a pre-existing 500 ms readiness-timeout flake confirmed failing on a stashed clean tree before any of these changes.

New/updated coverage: `test/loop.test.ts` (resume legal/illegal/preservation/not-a-budget-reset, injection count and reset, session binding, review-pass recording and tamper rejection), `test/loop-continuation.test.ts` (injection-cap directive, finalize directive, stale-pass fallback, newest-note-only, cap notice, plugin template assertions for session scoping and failure surfacing), `test/init.test.ts` (skill contract, resume absent from the loop permissions), and a new `test/loop-cli.test.ts` driving the real command wiring in throwaway repos (note-file input, note requirement, both-sources and unreadable/empty-file errors, resume, driver binding, foreign-session park, injection cap, kill window, legacy ledger).

End-to-end harness against the **built** CLI, one fresh process per call (which is exactly what the plugin does on `session.idle`): `scratchpad/loop-hardening-eval.sh`, transcript in `scratchpad/eval-evidence.txt` — 25/25 PASS across six scenarios: metachar note via `--note-file` round-tripping verbatim into the ledger; spurious park -> resume with counters and the note intact; foreign-session continuation and park both ignored; injection-cap park with counters preserved and injection fully stopped; kill-window resume asking for a finalize rather than a budget park at an exhausted review budget; and a corrupt ledger exiting non-zero with a named error on stderr.

Not done here: promotion. `pnpm local:install` + an OpenCode restart is required before the new skill, plugin, and CLI take effect in running sessions.
<!-- SECTION:NOTES:END -->
