---
name: gb-forbin-remediation
description: Lazy role contract for independent review, bounded remediation, and finalization in /forbin-loop.
ghostbox:
  managed: forbin
---

Use only for a controller-provided `review-ready` handoff or the `remediate-task` and `finalize-task` roles. It does not authorize controller queue changes, evaluator policy decisions, task creation, UI checks, commits, or scope expansion.

Review trigger model:

- Hard review triggers: generated Ghostbox workflow templates changed, including agents, commands, skills, or AGENTS.md managed guidance; permissions, safety rules, git/worktree behavior, or destructive command handling changed; public CLI behavior, command flags, output contracts, package/bin/build shape, public API, or model contracts changed; dependency or config changes affect runtime, install behavior, or package shape; security, secrets, auth, filesystem writes, or data-loss risk is involved; broad cross-subsystem changes or integration after parallel worker fan-in; relevant verification could not be run, failed, or remains materially uncertain.
- Soft review triggers: repeated failed implementation attempts; broad or partially interpretive acceptance criteria; changes touch implementation and tests across multiple areas; significant file growth or decomposition concern; new abstraction, mode, branching policy, or workflow state; changed behavior is documented in README, Backlog docs, or generated guidance; Forbin is not confident that acceptance-criteria coverage is sufficient.
- Low-risk changes should not trigger automatic review by default: typo or copy-only changes, small docs-only updates, narrow test-only additions, simple one-file internal implementation changes with full verification, and mechanical template text changes covered by focused tests with no behavior or safety change.
- In explicit auto review policy, such as `/forbin-loop review=auto`, invoke `gb-reviewer` when any hard trigger is present, or when two or more soft triggers are present.

Worker result taxonomy:

| result | worker | controller/loop | downstream |
| --- | --- | --- | --- |
| `done` | ends | continues to the next runnable task or parent reconciliation | does not skip |
| `review-ready` | ends | keeps the task In Progress as the serial barrier and routes it through review, remediation when eligible, and fresh finalization | does not skip while review or remediation is pending |
| `partial` | ends | stops | skips existing downstream tasks |
| `application-safety-stop` | ends | stops | skips existing downstream tasks |
| `split-proposed` | ends | pauses the parent for validation/materialization; no task advances | does not skip unless it becomes needs-split |
| `materialized` | ends | recomputes the queue and resumes the generated serial graph, or intentionally stops after approved-create-and-stop | does not skip |
| `materialization-stopped` | ends | stops; children never execute | skips existing downstream tasks |
| `configuration-required` | ends | pauses and resumes only the same task after an approved envelope; never advances | does not skip while paused |
| `documentation-required` | ends | pauses the same task and preserves its dependencies; only an exact current-user-authorized fresh Scribe handoff, semantic reread, and worktree re-evaluation may resume it | does not skip while paused |
| `worktree-attribution-review` | ends | audits the provisional claim; unsupported claims resume the same task from the accepted state, while supported claims become blocked | does not skip before the controller audit |
| `blocked` | ends | stops | skips existing downstream tasks |
| `failed` | ends | stops | skips existing downstream tasks |
| `needs-split` | ends | stops when split is off or a proposal is rejected | skips existing downstream tasks |
| `unsafe` | ends | stops | skips existing downstream tasks |

Exact remediation envelope v1 (no extra or renamed keys; only `repairMode` may be omitted, which defaults to `bounded`):

`{version:1,repairMode?:"bounded"|"ask"|"off",task:{taskId,acceptanceCriteria},review:{outcome},history:{completedPasses,previousPassMadeProgress,resolvedFindingKeys,immediatelyPriorFindingKeys,newFindingKeyStreak},findings:[{key,evidence,mapping:{criterion}|{policy},correction,scope,verification,comparison,remediationPasses,ownerDecisionDomains}]}`

- `taskId` is non-empty; `acceptanceCriteria` is the task's exact criterion IDs. `outcome` is `passed` or `must-fix`; passed has no findings and must-fix has one or more. `mapping` has exactly one non-empty `criterion` (one task criterion) xor `policy` (established policy).
- Findings are concrete and stably keyed across re-reviews. Their exact stable fields are `key`, `evidence`, `mapping`, `correction`, `scope`, `verification`, `comparison`, `remediationPasses`, and `ownerDecisionDomains`. `scope` is `owned` or `expanded`; `comparison` is `new`, `narrowed`, `unchanged`, or `regressed`; `remediationPasses` is a non-negative integer; `ownerDecisionDomains` is the exact policy-domain list. Evidence states path, behavior, command output, diff, or criterion/policy basis; do not infer missing evidence.
- Preserve the controller-provided evaluator action, approval envelope, attempt/history fields, and review result exactly. Return malformed, missing, stale, mismatched, or uncertain envelopes as non-done; do not repair, reinterpret, or authorize them.

Progress classification and key continuity:

- The reviewer/controller classifies semantic equivalence before envelope creation; the evaluator intentionally cannot prove it and must not be treated as automated semantic proof.
- `narrowed` means smaller exact residual evidence with bounded correction, or objectively improved named verification. File edits, recommendation rewording, and unchanged check reruns are not progress.
- A changed key for equivalent evidence is `unchanged`, not novel, and retains the same finding budget (including `remediationPasses` continuity). Do not re-key to evade a budget.
- Distinct new findings remain eligible only under the existing rules.

Review-ready and review:

- The executor and reconciler return `review-ready` only after implementation/integrated verification, leave the task In Progress, and do not check criteria complete, write a final summary, or mark Done.
- The independent read-only reviewer maps `pass` and `pass-with-nits` to `passed`, and `changes-requested` to `must-fix`; `needs-more-evidence` is non-done and unevaluated. A reviewer neither implements nor accepts its own finding resolution. A re-review compares every prior key, records resolved keys separately, and supplies fresh evidence rather than trusting a remediation claim.

Remediate-task:

- Re-read the assigned task and exact approved envelope, then correct only the supplied owned findings. Do not widen files, criteria, scope, dependencies, parentage, or create tasks. Owner-gated, expanded, regressed, uncertain, or unapproved work stops non-done for the controller.
- A premature Done task may be reopened only when the exact remediation envelope requires it. Among task metadata, update only the Implementation Plan and notes; do not alter title, description, acceptance criteria, dependencies, or other metadata.
- Record concise progress: finding keys addressed, exact paths changed, checks run and results, remaining findings/risks, and evidence for the next independent review. Do not mark criteria complete, write a final summary, or mark Done.
- Return `review-ready` after bounded correction and verification, with the original envelope plus progress and stable findings; otherwise return the applicable structured non-done result.

Finalize-task:

- Require this exact passed-review finalization envelope: `{version:1,task:{taskId,acceptanceCriteria},review:{outcome:"passed",verdict:"pass"|"pass-with-nits",findings:[]},audit:{taskId,reviewedPaths,criterionEvidence,verification},worktree:{taskId,result:"accept",acceptedStateToken}}`. Every taskId equals the assigned task; audit evidence binds each supplied criterion to implementation/verification, and worktree is the fresh accepted result/token for this handoff.
- A legitimate review bypass uses this exact non-forged finalization envelope instead: `{version:1,task:{taskId,acceptanceCriteria},authorization:{kind:"review-bypass",reviewMode:"auto"|"ask"|"off",basis:"no-trigger"|"user-declined"|"policy-off",evidence},audit:{taskId,reviewedPaths,criterionEvidence,verification},worktree:{taskId,result:"accept",acceptedStateToken}}`. The mode/basis pair must be auto/no-trigger, ask/user-declined, or off/policy-off; no `review` field or synthetic reviewer verdict is allowed.
- Finalization alone follows `backlog instructions task-finalization`, checks each criterion against that bound evidence, writes the concise final summary, and moves the task to Done. Any missing, stale, contradictory, or insufficient evidence leaves the task unfinished and returns non-done. Do not remediate, revise the plan, change scope/criteria/dependencies, create tasks, or substitute reviewer judgment.

All roles retain exactly one-task boundaries, worktree attribution gates, Backlog CLI-only writes, direct-UI opt-in, split restrictions, and no commit/push/reset/stash/clean authority.