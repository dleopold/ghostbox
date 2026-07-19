---
id: TASK-52
title: Add bounded dynamic task splitting to `/forbin-loop`
status: In Progress
assignee:
  - '@forbin'
created_date: '2026-07-19 15:06'
updated_date: '2026-07-19 15:25'
labels:
  - forbin
  - workflow
  - loop
  - backlog
dependencies: []
references:
  - TASK-17
  - TASK-18
  - TASK-20
  - src/features/forbin.ts
  - src/features/agents.ts
  - test/init.test.ts
  - README.md
priority: high
type: enhancement
ordinal: 41000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Allow `/forbin-loop` to continue through tasks that are execution-ready in outcome but too large for one focused worker, without requiring routine preflight subdivision by Icculus. Dynamic splitting remains controller-mediated: a fresh task runner may propose a split before implementation edits, the visible loop controller owns policy and queue validation, and a fresh worker materializes only the validated manifest through the Backlog CLI while the controller remains read-only.

The split policy defaults to `split=bounded` when omitted. Explicit alternatives are `split=ask`, which requires approval for every Backlog subdivision, and `split=off`, which preserves terminal `needs-split` behavior. There is no `split=unbounded` mode.

Bounded automation thresholds are five children per split proposal, twelve dynamically generated tasks per loop invocation, and automatic split depth one. There is no separate split-event limit. Within these thresholds, compliant splits are created and run without another owner interruption. Exceeding any automation threshold pauses visibly with the exact proposed manifest, rationale, acceptance-criteria mapping, dependency order, resulting queue, threshold overage, and current loop usage. The owner may approve that exact split and run it, create it and stop, reject it, or request a revised proposal.

Numerical thresholds are approval boundaries rather than absolute prohibitions. Approval is proposal-specific and does not permanently raise limits: changing a child outcome, criterion mapping, dependency edge, order, or scope requires renewed approval, and every later over-bound proposal requires its own approval. Safety invariants are non-overridable: splitting occurs before implementation edits; it cannot resolve unclear product intent, add outcomes, widen scope, lose parent-criterion coverage, introduce cycles, ignore changed task state, continue after partial creation, absorb dirty-worktree uncertainty, bypass failed verification, or proceed unsafely.

The original task remains the fan-in and downstream dependency barrier. Created children run serially in fresh one-task workers. After all required children finish, a fresh worker reconciles the original acceptance criteria and integrated verification before finalizing the parent; any non-done child or failed parent reconciliation preserves downstream skip behavior.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 Invoking `/forbin-loop` without a split option behaves as `split=bounded`, and startup progress states that bounded splitting is the default together with the active automation thresholds.
- [x] #2 The command accepts `split=bounded`, `split=ask`, and `split=off`; an unknown or conflicting split value blocks before queue execution with a concise usage explanation, and no `split=unbounded` mode is offered.
- [x] #3 Under `split=bounded`, a compliant proposal may be automatically created and executed only when it has at most five children, keeps the invocation total at or below twelve generated tasks, and is at automatic depth one; no independent split-event cap is applied.
- [x] #4 `split=ask` requires visible proposal-specific approval before every Backlog subdivision, while `split=off` records terminal `needs-split`, performs no split-task writes, and preserves downstream dependency skip propagation.
- [x] #5 A per-task worker may return a structured split proposal only before implementation edits and only when the parent outcome is clear but execution size, subsystem ownership, or focused-context boundaries require separate tasks; ambiguous product intent remains blocked rather than being treated as splittable.
- [x] #6 Each split proposal identifies the root and immediate parent, proposed child outcomes, mapping from every child to existing parent acceptance criteria, scope exclusions, verification expectations, dependency edges, execution order, split depth, and resulting queue; the union of child scope covers but does not enlarge the parent scope.
- [x] #7 The visible loop controller, not the proposing worker, validates queue-wide budgets, scope preservation, criterion coverage, lineage, dependencies, cycles, task freshness, and worktree state before authorizing materialization.
- [x] #8 The loop controller remains implementation- and Backlog-write-free; a fresh worker receives the exact validated manifest, creates only those tasks through direct Backlog CLI commands, re-reads every created task and relationship, and returns their IDs and reconstructed graph before any child executes.
- [x] #9 Partial creation, a mismatched re-read, a changed parent or queue, an unexpected relationship, a cycle, or dirty-worktree uncertainty stops the loop without executing children, deleting or archiving created tasks, retrying creation silently, or widening the manifest.
- [x] #10 When a proposal exceeds an automation threshold, the visible controller shows the exact manifest, split rationale, acceptance-criteria mapping, dependency order, resulting queue, threshold overage, and current usage, then offers: approve this exact split and run it; create it and stop; reject and retain `needs-split`; or request a revised proposal.
- [x] #11 An over-bound approval applies only to the displayed manifest and one materialization attempt; any changed child, outcome, criterion mapping, dependency edge, execution order, or scope requires renewed approval, and approval does not authorize later over-bound proposals.
- [x] #12 A dynamically generated child may not split automatically because it exceeds depth one; it may return a new proposal, but the controller must obtain separate visible approval before creating or executing that deeper split.
- [x] #13 Created children retain explicit root and immediate-parent lineage, inherit the parent prerequisites as appropriate, and form an acyclic serial subgraph whose completion feeds a parent reconciliation barrier; existing downstream tasks continue to depend on the original parent rather than individual children.
- [x] #14 Each created child executes in a fresh one-task worker. After all required children are done, a fresh parent worker verifies the original acceptance criteria and integrated outcome before finalizing the parent; no child completion alone marks the parent done.
- [x] #15 A blocked, failed, unsafe, unfinalized, or still-needing-split child leaves the parent unfinished and propagates existing downstream skips; failed parent reconciliation likewise prevents downstream execution.
- [x] #16 Non-overridable safeguards prohibit splitting after implementation edits, scope or outcome expansion, invented acceptance criteria, ambiguous intent laundering, dependency cycles, stale approval, unsafe operations, and continuation after failed verification or uncertain repository state.
- [x] #17 Progress and final reports show the selected split mode, generated-task count, current depth, automatic versus explicitly approved splits, created task IDs and lineage, queue recomputation, parent reconciliation, skipped downstream tasks, and remaining risks without streaming worker scratch context.
- [x] #18 Generated source templates and installed managed artifacts, compact Forbin/AGENTS guidance, README command documentation, and focused template assertions remain consistent with the new default and controller/worker contract.
- [x] #19 Tests cover default bounded behavior, all explicit modes, threshold boundaries, over-bound approval and reapproval, depth handling, immutable manifests, fresh materialization, partial-write stops, parent fan-in, downstream skips, unknown options, and preservation of normal single-task Forbin behavior.
- [x] #20 Verification includes the focused Forbin template tests plus `pnpm check`, `pnpm typecheck`, `pnpm test`, and `pnpm build` because the default user-facing init/workflow surface changes.
- [x] #21 Before recording the executable implementation plan, Forbin verifies the installed Backlog CLI command forms and parent/dependency mutation semantics needed for split materialization; if required relationships cannot be created and re-read safely, implementation stops with the unsupported contract and smallest viable alternative rather than guessing or editing Backlog Markdown.
- [x] #22 User-facing guidance describes the numerical limits as behavioral automation and approval thresholds rather than transactional enforcement guarantees; deterministic hard enforcement is not claimed unless implementation introduces and verifies a programmatic validator.
<!-- AC:END -->

## Definition of Done
<!-- DOD:BEGIN -->
- [x] #1 The final summary includes a one-line documentation-drift assessment and recommends `/map-repo` after the milestone if durable workflow context may be stale.
<!-- DOD:END -->

## Implementation Plan

<!-- SECTION:PLAN:BEGIN -->
Preflight: ready. The change is broad but bounded to the Forbin workflow contract, generated artifacts, compact guidance, README, and focused template tests; it introduces no runtime validator or dependency. Backlog CLI contract verified before edits: task create supports --parent and repeatable --depends-on/--dep at creation; task edit safely replaces dependencies but cannot mutate parent; task view --plain/--json re-reads parent/dependency state. Implementation: 1. Update the source loop controller, task-runner, command, and normal Forbin guidance with split=bounded default, ask/off modes, structured proposal validation, threshold/approval rules, fresh materialization, fan-in reconciliation, and safety/reporting invariants. 2. Update compact AGENTS guidance detection/source and README command documentation. 3. Add focused assertions covering modes, boundaries, manifests, materialization stops, lineage/fan-in, downstream skips, and unchanged single-task behavior. 4. Regenerate managed repository artifacts from source and inspect the owned diff. 5. Run focused Forbin tests, pnpm check, pnpm typecheck, pnpm test, and pnpm build; record evidence and finalize only after required review handling.
<!-- SECTION:PLAN:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
Preflight classified ready after repository and prior-task inspection. Backlog CLI materialization contract verified from installed help: direct task creation can atomically set an existing parent and dependencies; parent is immutable through task edit, dependencies can be replaced, and task view supports plain/JSON re-read. Therefore the workflow can require exact create-once lineage plus post-create reconstruction without editing Backlog Markdown. Test disposition: update existing template/install tests and add focused contract assertions because this is a generated workflow and safety-policy change.

Implemented the bounded splitting contract in source templates, compact guidance, README, and focused assertions. Focused Forbin tests pass (38 passed, 124 skipped). The documented 
> ghostbox@0.1.0 dev /home/mockingbird/Projects/ghostbox
> tsx src/main.ts -- init ... --force

┌  ghostbox init
│
■  Unknown init target: .... Valid targets are: codegraph, backlog, tools, frontend, icculus, forbin, scribe.
 ELIFECYCLE  Command failed with exit code 1. form failed twice because pnpm forwarded a literal option terminator; after required oracle critique, regenerated only managed Forbin artifacts by invoking installForbin directly and refreshed only the managed Forbin AGENTS block via ensureAgentGuidance. Owned diff is limited to nine expected source/generated/doc/test files; git diff --check passes.

Final implementation verification after the last contract refinement: focused Forbin template tests passed (38 passed); pnpm check passed; pnpm typecheck passed; pnpm test passed (164 tests); pnpm build passed; git diff --check passed. Generated artifacts were refreshed from source. The final diff remains limited to .opencode/agent/{forbin,gb-forbin-loop,gb-task-runner}.md, .opencode/command/forbin-loop.md, AGENTS.md, README.md, src/features/{agents,forbin}.ts, and test/init.test.ts.

Required blocker-focused gb-reviewer review initially found four contract contradictions (materialized continuation, controller note writes, normal Forbin needs-split wording, and pre-write freshness). All were fixed in source, regenerated artifacts, and focused assertions. Verification was rerun successfully, and reviewer follow-up returned pass with no must-fix or should-fix findings and judged AC #1-22 adequately covered.
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
Implemented bounded dynamic task splitting for . The generated controller and command now default to , accept ask/off modes, enforce behavioral approval thresholds of five children, twelve generated tasks, and automatic depth one, validate immutable scope/criteria/dependency manifests, revalidate approval freshness, delegate exact Backlog creation/re-read to a fresh materializer, and preserve the original task as a fresh-worker reconciliation barrier. Normal single-task Forbin remains non-splitting; compact AGENTS guidance, README documentation, installed managed artifacts, and focused assertions are synchronized. Verified with focused Forbin tests (38 passed), 
> ghostbox@0.1.0 check /home/mockingbird/Projects/ghostbox
> biome check .

Checked 28 files in 64ms. No fixes applied., 
> ghostbox@0.1.0 typecheck /home/mockingbird/Projects/ghostbox
> tsc --noEmit, full 
> ghostbox@0.1.0 test /home/mockingbird/Projects/ghostbox
> vitest run

 RUN  v2.1.9 /home/mockingbird/Projects/ghostbox

 ✓ test/init.test.ts (162 tests) 125ms
 ✓ test/agent-browser-workflow.test.ts (2 tests) 668ms
   ✓ agent-browser direct-check fixture > captures bounded readiness failure evidence and cleans the owned app without browser state 516ms

 Test Files  2 passed (2)
      Tests  164 passed (164)
   Start at  09:25:12
   Duration  904ms (transform 273ms, setup 0ms, collect 333ms, tests 794ms, environment 1ms, prepare 100ms) (164 passed), 
> ghostbox@0.1.0 build /home/mockingbird/Projects/ghostbox
> tsup

CLI Building entry: src/main.ts
CLI Using tsconfig: tsconfig.json
CLI tsup v8.5.1
CLI Using tsup config: /home/mockingbird/Projects/ghostbox/tsup.config.ts
CLI Target: node20
CLI Cleaning output folder
ESM Build start
ESM dist/main.js     181.33 KB
ESM dist/main.js.map 258.79 KB
ESM ⚡️ Build success in 29ms
DTS Build start
DTS ⚡️ Build success in 608ms
DTS dist/main.d.ts 13.00 B, , and a final gb-reviewer pass. Remaining risk: thresholds are intentionally behavioral workflow/approval boundaries, not a transactional programmatic validator. Documentation drift: durable Backlog workflow docs may still describe the prior terminal needs-split behavior; run  after the milestone to reconcile them.
<!-- SECTION:FINAL_SUMMARY:END -->
