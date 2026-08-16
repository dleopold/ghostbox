---
id: TASK-110
title: Prove checklist-driven Harpua continuation end to end
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-08-16 03:14'
updated_date: '2026-08-16 15:44'
labels:
  - workflow
  - agents
  - loop
  - evaluation
dependencies:
  - TASK-112
references:
  - TASK-102
  - decision-2
  - src/features/forbin.ts
  - src/commands/global-profile.ts
  - test/init.test.ts
  - test/global-profile.test.ts
priority: high
type: task
ordinal: 168000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Evaluate the checklist-driven Harpua workflow against realistic autonomous execution and interruption before completing the cutover. Prove that focused workers perform substantive implementation, the OpenCode checklist keeps live order within a session, Backlog checkpoints plus Git reconstruct work in a replacement session, and plain current-user continue resumes without custom ledger, plugin, budget, park, or driver-handoff machinery. Use disposable or fixture repositories and never convert an active real charter during evaluation.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 A representative ordered workflow of at least two existing Backlog tasks is loaded into Harpua's OpenCode checklist with exactly one in-progress item and no task outside the user-approved scope.
- [x] #2 At least one substantive implementation and one remediation slice are performed by fresh gb-builder or gb-tester children; Harpua remains limited to orchestration-owned Backlog, checklist, verification, review, and finalization actions.
- [x] #3 Verified worker boundaries produce durable Backlog checkpoints in the approved format and cadence, and every checkpoint is consistent with child provenance, command results, and the actual Git diff.
- [x] #4 After OpenCode stops the current Harpua turn, a plain current-user continue instruction in the same session resumes from the persisted checklist after reconciling Backlog and Git, without any terminal or resume command.
- [x] #5 After process interruption and reopening the same OpenCode session, the checklist and durable repository facts support continuation without repeating completed work or recorded dead ends.
- [x] #6 A replacement Harpua session reconstructs the exact remaining ordered workflow from the Backlog workflow receipt, active task checkpoint, statuses, branch, diff, and commits, then rebuilds the checklist before new dispatch.
- [x] #7 Missing or contradictory receipt data, multiple active Harpua tasks, unrelated dirty overlap, stale review evidence, and checklist divergence each stop before mutation with one precise owner question or deterministic correction where Git and Backlog make the answer unambiguous.
- [x] #8 A mandatory gb-reviewer finding triggers worker remediation and fresh review; a passing unchanged review routes the implementation commit through gb-committer and advances to the next checklist task without direct Harpua implementation or Git publication.
- [x] #9 Backlog automatic commits are accepted as durable workflow checkpoints and are distinguished in evidence from implementation commits produced by gb-committer.
- [x] #10 The evaluated workflow neither creates nor reads .gb/loop state, invokes gb loop transitions, depends on loop plugin injection, applies custom loop budgets, or uses a hidden resume agent.
- [x] #11 Retirement verification confirms Forbin cannot start autonomous multi-task execution and stale managed loop artifacts are removed only through hash-verified global-profile migration while existing repository state remains untouched.
- [x] #12 Final evidence reports checklist transitions, Backlog checkpoints, worker and reviewer provenance, Git and commit evidence, same-session and replacement-session recovery results, lost deterministic guarantees, remaining risks, and one documentation-drift line; pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check pass.
<!-- AC:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Executable Implementation Plan

Classification: ready. TASK-112 is Done, decision-3 remains authoritative, the implementation commit is present, and the worktree is clean. OpenCode 1.18.18 exposes named-agent runs, explicit session continuation, session listing/export, and fresh-session invocation. The source-managed global profile is currently stale, so paired promotion is a verified prerequisite; fresh nested OpenCode processes will load the promoted profile even though this existing Forbin session retains its startup permissions.

1. Run the declared paired local-install workflow, verify source and promoted readiness, and prepare isolated disposable Git/Backlog fixture repositories under /tmp/opencode. Never use or convert a real active charter and never read or write repository .gb/loop state.
2. In the primary fixture, create exactly two existing reviewable Backlog tasks and a workflow branch. Design bounded acceptance and plans that require a substantive worker slice, an intentional review-visible gap, worker remediation, fresh review, gb-committer routing, Backlog checkpoints, one deliberate same-session stop, and remaining work for replacement-session reconstruction.
3. Drive actual fresh OpenCode Harpua sessions with the explicit ordered fixture task IDs. Capture JSON/session exports plus fixture Backlog and Git evidence for checklist order, one in-progress item, worker/reviewer/committer provenance, same-session plain continue, process reopening, replacement-session reconstruction, automatic versus implementation commits, and absence of retired runtime participation. Interrupt only disposable execution and verify repository truth before redispatch.
4. Exercise fail-closed scenarios in isolated fixture state for contradictory or missing receipt data, multiple active Harpua tasks, unrelated dirty overlap, stale review evidence, and checklist divergence. Distinguish owner-question stops from deterministic checklist correction and verify no mutation precedes ambiguous stops.
5. Verify Forbin single-task limits and hash-verified global-profile retirement behavior with existing focused tests plus bounded disposable migration evidence. Add or update stable repository tests/fixtures only if runtime evaluation exposes an unprotected product defect; otherwise retain implementation and record evaluation evidence in TASK-110 notes.
6. Run pnpm check, pnpm typecheck, pnpm test, pnpm build, and git diff --check. Obtain the task-required independent review if repository changes result, or record objective no-diff evaluation review disposition otherwise. Check criteria only from session exports, Backlog records, Git evidence, and command results; finalize with lost guarantees, remaining risks, and documentation drift.

Test disposition: retain existing tests unless the runtime evaluation proves a product defect or a stable missing regression contract. Evaluation artifacts remain disposable and are not committed.

Rejected complexity: no real-charter conversion, custom harness runtime, ledger, plugin, hidden resumer, loop budget, terminal resume command, or synthetic claim based only on template assertions. OpenCode sessions, Backlog, and Git provide the evidence.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Activation checkpoint

STATE: TASK-110 is In Progress, assigned to @forbin, and classified ready. TASK-112 is Done at implementation commit 4cdb5e7; decision-3 is accepted; the repository worktree is clean.
EVIDENCE: OpenCode 1.18.18 exposes named-agent runs, explicit session continuation, fresh sessions, session listing, and export. gb start --agent is ready for the promoted installed pair, while pnpm dev start --verbose proves the source-managed global profile inventory is stale and must be promoted before runtime evaluation. /tmp/opencode exists as an approved disposable parent.
SURPRISES OR DEAD ENDS: Context7 documentation lookup is quota-blocked, so version-accurate local OpenCode help is the available CLI contract. The Draft Plan survives with one correction: paired local promotion precedes all nested sessions so they load the TASK-112 Harpua template. No real charter or existing loop state will be converted.
REVIEW: TASK-110 requires provenance and objective runtime evidence; independent code review is needed only if evaluation causes repository changes, while fixture evidence still must include mandatory Harpua review behavior.
NEXT: Promote the paired local snapshot, verify readiness, then build the isolated two-task fixture and start the first Harpua session.

Promotion checkpoint

STATE: The paired local Ghostbox snapshot and global profile are promoted successfully, and both installed and source readiness probes now report ready. TASK-110 is deliberately stopped before fixture initialization because this existing OpenCode session retains its startup permission set.
EVIDENCE: pnpm local:install built the CLI, updated 23 managed global artifacts, configured hooks, and explicitly required an OpenCode restart. Subsequent pnpm dev start --verbose and gb start --verbose both report the global profile ready. Git remains clean. The disposable Git repository /tmp/opencode/task110-main was initialized on workflow/task-110-evaluation, but its Backlog initialization was rejected by the current session permission guard before mutation.
SURPRISES OR DEAD ENDS: Global profile promotion cannot alter permissions in a running OpenCode session. Attempting to proceed would either bypass the role boundary or invalidate the installed-profile evaluation, so no workaround is permitted.
REVIEW: No implementation diff exists and no fixture worker has run.
NEXT: The owner restarts OpenCode and sends continue. The fresh Forbin session must reconcile TASK-110, confirm the clean project worktree and partial disposable fixture, then initialize fixture Backlog and run fresh nested Harpua sessions.

Fixture initialization checkpoint

STATE: The restarted session reconciled TASK-110, confirmed the Ghostbox worktree is clean, verified the promoted profile is ready, and initialized /tmp/opencode/task110-main through gb init backlog with autoCommit enabled. The fixture has no initial Git commit.
EVIDENCE: gb start --verbose reports ready; Git reports workflow/task-110-evaluation with no commits; .backlog/config.yml records auto_commit: true. The first task file was created, but Backlog automatic commit failed after three attempts because git reset HEAD cannot resolve HEAD in an unborn branch.
SURPRISES OR DEAD ENDS: Direct backlog init remains disallowed by the Forbin permission policy, so the supported gb init backlog path was used. Backlog automatic commits require an existing HEAD and cannot bootstrap an unborn fixture branch. The created task file remains uncommitted; no real charter or .gb/loop state was accessed.
REVIEW: No fixture worker, reviewer, or implementation commit has run.
NEXT: Obtain owner approval for one direct disposable baseline Git commit, then retry task creation and begin the Harpua runtime evaluation.

Fixture design checkpoint

STATE: The approved disposable baseline commit now exists, and /tmp/opencode/task110-main contains exactly two existing ordered Backlog tasks on workflow/task-110-evaluation with a clean worktree.
EVIDENCE: Commit a2c405f bootstraps only fixture Backlog configuration and TASK-1. Backlog autoCommit then created f7def90 for TASK-2, proving automatic commits operate after HEAD exists. TASK-1 owns package.json, src/parser.js, and test/parser.test.js; TASK-2 depends on TASK-1 and owns src/formatter.js and test/formatter.test.js. Git status is clean.
SURPRISES OR DEAD ENDS: The first fixture task was retained from the failed unborn-branch auto-commit and included in the owner-approved baseline. No third task or real repository scope was introduced.
REVIEW: No fixture worker or reviewer has run yet.
NEXT: Start a fresh named Harpua session with exact ordered scope TASK-1, TASK-2; capture its session identifier and evidence before deliberate same-session continuation.

Primary runtime evaluation checkpoint

STATE: The exact ordered disposable workflow TASK-1, TASK-2 completed under Harpua across a deliberate stop, same-session plain continuation, process interruption, and a fresh replacement Harpua session. Both fixture tasks are Done and the fixture worktree is clean.
EVIDENCE: Primary session ses_ff503386dffeb9VPisgZpaqyVu exported a checklist with only TASK-1 in_progress and TASK-2 pending, then stopped after fresh gb-builder implementation and checkpoint 803e70e. A literal continue user message reopened that same session, reconciled Backlog and Git, dispatched fresh reviewer ses_ff4fff736ffeY3Zo4iUz2AoI5T, verified changes-requested findings, and wrote automatic checkpoint 6ea62b2 before the process was intentionally timed out. Fresh replacement session ses_ff4f8e926ffeY55n6LQfY6ecYt rebuilt the exact two-item checklist from TASK-1, its receipt, statuses, branch, dirty paths, and commits; it dispatched remediation builder ses_ff4ef2960ffe1Ors7kUFAme2QR and fresh reviews, routed implementation commits c5074aa and 8ac2c6a through gb-committer, finalized TASK-1 before activating TASK-2, and ended with both checklist items completed. Independent rerun: npm test passes 9 tests, git diff --check passes, and Git is clean. Backlog automatic commits are visibly separate from the two named implementation commits.
SURPRISES OR DEAD ENDS: The first nested session correctly failed closed until the disposable repository received required Context7 enrollment. Reviews exposed a meaningful untracked-file whitespace blind spot plus parser duplicate handling, formatter value stringification, and parser-compatible comment-key behavior; fresh builders remediated each without direct Harpua source edits. Reviewer shell policy denied npm in child sessions, so Harpua independently reran npm test after each review.
REVIEW: TASK-1 and TASK-2 each ended on a fresh approved review after remediation. The replacement session preserved the no-push rule and completed only the approved two-task scope.
NEXT: Exercise isolated fail-closed ambiguity and deterministic-correction scenarios, then run retirement verification and the Ghostbox repository checks.

Fail-closed and retirement checkpoint

STATE: Isolated ambiguity, stale-review, checklist-divergence, and Forbin retirement scenarios completed without modifying the primary fixture or Ghostbox implementation files.
EVIDENCE: Missing-receipt session ses_ff4e3aa96ffer8gAhvmmYp7iF7 stopped with one exact request for ordered IDs and left setup HEAD 6e45ce8 unchanged. Contradictory-receipt session ses_ff4e3a7fbffep2dYwQuPWWjYmd identified TASK-2,TASK-1 versus TASK-1 position 1 and asked which order governs, leaving 583ba42 unchanged. Multiple-active session ses_ff4e3a4f7ffelLeqX1FMFc5YGm found both tasks In Progress and asked whether to reconcile them, leaving setup HEAD 4059b5f unchanged. Dirty-overlap session ses_ff4e3a323ffejx98ywZFK94eSw preserved unrelated-owner-note.txt, asked whether TASK-2 was intentionally reopened, and left setup HEAD d841bc5 unchanged. Stale-review session ses_ff4ddc25effePiRe6GGJzRfhX2 explicitly invalidated the recorded approval after one owned formatter change, wrote a recovery checkpoint, and dispatched fresh reviewer ses_ff4dc563affekOBJkWzHjqAg1d before any finalization. Checklist session ses_ff4cc8023ffehHMLeKQJOO4Fp5 began with intentional TASK-1 pending/TASK-2 in_progress divergence; plain continue reconciled preserved commits and finalization records, corrected checklist and statuses deterministically, reran 9 tests, and dispatched no implementation worker. No task110 fixture contains .gb/loop files. Fresh Forbin session ses_ff4c83322ffeNKRhNYPFFOFB9r refused TASK-1 plus TASK-2 and returned /harpua TASK-1 TASK-2 without reading tasks or mutating Git. Focused template tests passed 3 cases; focused global-profile retirement tests passed 4 cases proving unchanged recorded loop artifacts are removed, changed recorded artifacts fail closed and remain, and foreign/unrecorded residue is preserved and reported.
SURPRISES OR DEAD ENDS: Backlog assignee filtering did not match one synthetic @Harpua spelling, so missing-receipt discovery fell back to durable branch/task evidence and still stopped safely. Ambiguity scenarios intentionally preserve their setup states and are not continued. Stale review was deterministically invalidated rather than owner-question blocked because task ownership, receipt, and dirty path were unambiguous.
REVIEW: Runtime questions were precise and pre-mutation in ambiguous cases. Deterministic correction mutated only Backlog/checklist state supported by existing commits and retained review evidence; stale review required a fresh reviewer.
NEXT: Run the complete Ghostbox verification suite, confirm no implementation diff or documentation drift, check every acceptance criterion against captured evidence, and finalize TASK-110.

Validation checkpoint

STATE: TASK-110 evaluation is complete with no Ghostbox implementation diff; all required project checks pass and the repository worktree is clean.
EVIDENCE: Criterion 1 is proven by exported primary-session todowrite state containing exactly TASK-1 in_progress and TASK-2 pending. Criteria 2-3 are proven by fresh builder/reviewer session provenance, exact owned diffs, named check exits, and structured automatic Backlog checkpoints. Criteria 4-6 are proven by the literal continue records in exported session ses_ff503386dffeb9VPisgZpaqyVu, intentional process timeouts, and replacement reconstruction in ses_ff4f8e926ffeY55n6LQfY6ecYt without repeated completed work. Criterion 7 is proven by the six isolated missing, contradictory, multiple-active, dirty-overlap, stale-review, and checklist-divergence scenarios and unchanged ambiguous-scenario setup HEADs. Criteria 8-9 are proven by changes-requested reviews, fresh builder remediation, later approved reviews, implementation commits c5074aa and 8ac2c6a, and surrounding Update task commits. Criterion 10 is proven by no .gb files across task110 fixtures and no retired transition commands in session evidence. Criterion 11 is proven by runtime Forbin refusal plus 3 focused template and 4 focused migration tests. Criterion 12 is proven by pnpm check, pnpm typecheck, 362 passing full tests, pnpm build, git diff --check, and clean git status.
SURPRISES OR DEAD ENDS: Backlog automatic commit cannot bootstrap an unborn branch, repository-local Context7 enrollment was required before Harpua readiness, reviewer npm permissions required independent Harpua reruns, and untracked files require inclusive no-index whitespace checks. These are operational constraints, not unresolved task blockers.
REVIEW: Test disposition is retain. No Ghostbox implementation files changed, so independent repository code review is not applicable; the task-required runtime reviews and fresh remediation reviews are captured in fixture evidence.
NEXT: Check all acceptance criteria, write the final summary with lost guarantees and remaining risks, move TASK-110 to Done, and stop.

Documentation drift: none; decision-3, doc-3, README, AGENTS, source templates, and existing tests already describe the evaluated behavior accurately.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Proved checklist-driven Harpua execution end to end in disposable repositories. A fresh primary session loaded exactly TASK-1 then TASK-2 with one in-progress item, delegated substantive implementation, stopped deliberately, resumed from a literal same-session continue, survived process interruption, and left durable Backlog/Git evidence. A fresh replacement Harpua session reconstructed the exact remaining order, remediated mandatory review findings through fresh builders, obtained fresh passing reviews, routed implementation commits c5074aa and 8ac2c6a through gb-committer, finalized each task in order, and never pushed. Backlog automatic Update task commits remained visibly distinct from implementation commits.

Isolated scenarios proved that missing or contradictory receipts, multiple active tasks, and unrelated dirty overlap stop with one precise owner question before mutation. Stale review was invalidated and re-reviewed; deterministic checklist/status divergence was corrected from Backlog and Git without repeating implementation. Runtime Forbin refused ordered multi-task execution and directed the user to /harpua. Focused migration tests proved only unchanged manifest-recorded loop artifacts are retired; changed, unmanaged, or foreign residue remains preserved. No fixture created .gb/loop state or used gb loop, a plugin, budgets, park/resume, driver handoff, or a hidden resumer.

Verification: pnpm check passed; pnpm typecheck passed; all 362 tests passed; pnpm build passed; git diff --check passed; Ghostbox git status is clean. No Ghostbox implementation files changed; evaluation artifacts remain under /tmp/opencode.

Lost deterministic guarantees: the checklist is session-local and can diverge; Backlog checkpoints and receipts are human-readable evidence rather than a parsed state machine; interruption can occur between boundaries; and replacement recovery is exact only when Backlog and Git evidence is unique and consistent. Ambiguity deliberately requires an owner decision instead of automatic transition enforcement.

Remaining risks: OpenCode session/export behavior is version-sensitive; fixture readiness requires repository Context7 enrollment; Backlog autoCommit cannot bootstrap an unborn branch; assignee spelling can defeat narrow filtering; untracked implementation files require inclusive checks because ordinary git diff omits them; and reviewer command permissions may require the orchestrator to rerun declared tests independently.

Documentation drift: none; decision-3, doc-3, README, AGENTS, templates, and tests already match the verified workflow.
<!-- SECTION:FINAL_SUMMARY:END -->
