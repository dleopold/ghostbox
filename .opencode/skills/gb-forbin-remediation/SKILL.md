---
name: gb-forbin-remediation
description: Lazy role contract for independent review, bounded remediation, and finalization in Forbin loop mode.
ghostbox:
  managed: forbin
---

Use only for a controller-provided `review-ready` handoff or the `remediate-task` and `finalize-task` roles. It does not authorize controller queue changes, evaluator policy decisions, task creation, UI checks, commits, or scope expansion.

Review trigger model:

- Hard review triggers: generated Ghostbox workflow templates changed, including agents, commands, skills, or AGENTS.md managed guidance; permissions, safety rules, git/worktree behavior, or destructive command handling changed; public CLI behavior, command flags, output contracts, package/bin/build shape, public API, or model contracts changed; dependency or config changes affect runtime, install behavior, or package shape; security, secrets, auth, filesystem writes, or data-loss risk is involved; broad cross-subsystem changes or integration after parallel worker fan-in; relevant verification could not be run, failed, or remains materially uncertain.
- Soft review triggers: repeated failed implementation attempts; broad or partially interpretive acceptance criteria; changes touch implementation and tests across multiple areas; significant file growth or decomposition concern; new abstraction, mode, branching policy, or workflow state; changed behavior is documented in README, Backlog docs, or generated guidance; Forbin is not confident that acceptance-criteria coverage is sufficient.
- Low-risk changes should not trigger automatic review by default: typo or copy-only changes, small docs-only updates, narrow test-only additions, simple one-file internal implementation changes with full verification, and mechanical template text changes covered by focused tests with no behavior or safety change.
- In explicit auto review policy, such as loop mode with `review=auto`, invoke `gb-reviewer` when any hard trigger is present, or when two or more soft triggers are present.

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
| `handoff-assembly-no-write` | ends | validates unchanged canonical state and may redispatch one fresh worker through handoff.no-write-assembly-retry | does not skip while the one-attempt recovery is evaluated |
| `blocked` | ends | stops | skips existing downstream tasks |
| `failed` | ends | stops | skips existing downstream tasks |
| `needs-split` | ends | stops when split is off or a proposal is rejected | skips existing downstream tasks |
| `unsafe` | ends | stops | skips existing downstream tasks |

Preferred event-derived remediation envelope v2 (no extra or renamed keys; only `repairMode` may be omitted, which defaults to `bounded`):

`{version:2,repairMode?:"bounded"|"ask"|"off",task:{taskId,acceptanceCriteria},review:{outcome},history:{priorReviewFindingKeySets:[string[]]},findings:[{key,evidence,mapping:{criterion}|{policy},correction,scope,paths,verification,comparison,ownerDecisionDomains}]}`

- `taskId` is non-empty; `acceptanceCriteria` is the task's exact criterion IDs. `outcome` is `passed` or `must-fix`; passed has no findings and must-fix has one or more. `history.priorReviewFindingKeySets` lists only earlier review snapshots in chronological order; never append the current review and never hand-author completed-pass, resolution, progress, novelty, or per-finding pass summaries. The helper validates every transition, rejects any key that reappears after absence and any review after an empty passed snapshot, derives those facts, and returns `normalizedHistory` plus `historyDigest`.
- Findings are concrete and stably keyed across re-reviews. Their exact v2 fields are `key`, `evidence`, `mapping`, `correction`, `scope`, `paths`, `verification`, `comparison`, and `ownerDecisionDomains`; `remediationPasses` is derived. `mapping` has exactly one non-empty `criterion` xor `policy`; `scope` is `owned` or `expanded`; paths are canonical repository-relative POSIX paths; comparison is `new`, `narrowed`, `unchanged`, or `regressed`. Evidence states path, behavior, command output, diff, or criterion/policy basis; do not infer missing evidence.
- Canonical v1 envelopes remain supported. A cumulative-resolution conflict is `controller-fixable` only when optional `history.priorReviewFindingKeySets` proves every dropped key belongs to an older retained review and its final snapshot matches `immediatelyPriorFindingKeys`; arbitrary, stale, or missing provenance is terminal. The controller may apply that exact replacement once only after fresh canonical-review-record and unchanged-state digest evidence proves `writeBoundaryReached: false`, `writesObserved: false`, `authorizationConsumed: false`, and retry attempt 1/1. Repeated, changed, semantic, owner, unsafe, write-crossed, or budget failures remain terminal.
- The controller binds the exact evaluator input/result, authorization, task, and attempt in one private remediation bundle. A `remediate-task` prompt receives only its compact opaque receipt and must run `gb loop evaluate-remediation-bundle --receipt <exact-receipt-json>` before interpreting findings or writing. Preserve the helper-returned action, approval evidence, attempt/history fields, review result, and derived plan exactly; malformed, unavailable, stale, mismatched, or uncertain bundles are non-done and never repaired, reinterpreted, or reconstructed from prompt prose.
- A documentation-proposal-only correction is not remediation and never permits a worker to reconstruct omitted controller records. The controller retains the canonical bundle until worker-result and state acknowledgement, then runs `gb loop cleanup-remediation-bundle --receipt <same-receipt-json>`. A typed transport omission may normalize either `handoff-assembly-no-write` or generic `blocked` only with the same retained receipt identity, matching record/state digests, not-reached write boundary, no writes, unconsumed authorization, and no semantic or safety uncertainty; status wording and prose alone are never sufficient. Cleanup failure never reopens authorization.

Mixed finding batches and subset repair:

- When a batch mixes independently owned eligible findings with owner-required or ineligible findings, the evaluator may return `subset-repair` (or `approval-required` under `repair=ask`) with `subsetRepair.eligibleFindingKeys` only when scope, canonical exact `paths` (including ancestor/descendant overlap), criterion or policy mappings, and focused verification strings are disjoint from every blocked finding; uncertain coupling retains whole-batch blocking. Regression, exhausted budgets, and no-progress evidence remain whole-batch terminal, and blocked findings always prevent finalization until the named owner resolves them and a fresh passed review covers the whole task.
- A `subset-repair` pass corrects only the eligible finding keys; it never silently repairs, widens, or rekeys blocked findings.

Progress classification and key continuity:

- The reviewer/controller classifies semantic equivalence before envelope creation; the evaluator intentionally cannot prove it and must not be treated as automated semantic proof.
- `narrowed` means smaller exact residual evidence with bounded correction, or objectively improved named verification. File edits, recommendation rewording, and unchanged check reruns are not progress.
- A changed key for equivalent evidence is `unchanged`, not novel, and retains the same finding budget (including `remediationPasses` continuity). Do not re-key to evade a budget.
- Distinct new findings remain eligible only under the existing rules.

Review-ready and review:

- The executor and reconciler return `review-ready` only after implementation/integrated verification, leave the task In Progress, and do not check criteria complete, write a final summary, or mark Done.
- The independent read-only reviewer maps `pass` and `pass-with-nits` to `passed`, and `changes-requested` to `must-fix`; `needs-more-evidence` is non-done and unevaluated. A reviewer neither implements nor accepts its own finding resolution. A re-review compares every prior key, records resolved keys separately, and supplies fresh evidence rather than trusting a remediation claim.

Remediate-task:

- Evaluate the exact opaque receipt, re-read the assigned task, and correct only the helper-derived `remediationPlan.findingKeys` and returned exact finding records. This plan already restricts work to `subsetRepair.eligibleFindingKeys` when the evaluator named a subset. Do not widen files, criteria, scope, dependencies, parentage, or create tasks. Owner-gated, expanded, regressed, uncertain, unapproved, receipt-mismatched, or derived-evidence-mismatched work stops non-done for the controller.
- A premature Done task may be reopened only when the exact remediation envelope requires it. Among task metadata, update only the Implementation Plan and notes; do not alter title, description, acceptance criteria, dependencies, or other metadata.
- Record concise progress: finding keys addressed, exact paths changed, checks run and results, remaining findings/risks, and evidence for the next independent review. Do not mark criteria complete, write a final summary, or mark Done.
- Refresh the documentation classification and proposal against the corrected state; a changed classification supersedes the prior proposal as new evidence and never mutates the prior proposal's recorded audit trail.
- Return `review-ready` after bounded correction and verification, with receipt identity, exact helper input/result digests, progress, and stable findings; otherwise return the applicable structured non-done result. Never copy the stored evaluator envelope back into the prompt or summary.

Finalize-task:

- Require this exact passed-review finalization envelope: `{version:1,task:{taskId,acceptanceCriteria},review:{outcome:"passed",verdict:"pass"|"pass-with-nits",findings:[]},audit:{taskId,reviewedPaths,criterionEvidence,verification}}`. Every taskId equals the assigned task, and audit evidence binds each supplied criterion to implementation and verification.
- A legitimate review bypass uses this exact non-forged finalization envelope instead: `{version:1,task:{taskId,acceptanceCriteria},authorization:{kind:"review-bypass",reviewMode:"auto"|"ask"|"off",basis:"no-trigger"|"user-declined"|"policy-off",evidence},audit:{taskId,reviewedPaths,criterionEvidence,verification}}`. The mode/basis pair must be auto/no-trigger, ask/user-declined, or off/policy-off; no `review` field or synthetic reviewer verdict is allowed.
- Finalization alone follows `backlog instructions task-finalization`, checks each criterion against that bound evidence, writes the concise final summary, and moves the task to Done. Any missing, stale, contradictory, or insufficient evidence leaves the task unfinished and returns non-done. Do not remediate, revise the plan, change scope/criteria/dependencies, create tasks, or substitute reviewer judgment.
- Review preservation: documentation reclassification and bounded documentation-only Scribe updates preserve a passed implementation review and never require re-review. Any product, source, generated artifact, test, acceptance-meaning, or verification change invalidates the relevant review evidence and requires fresh review before finalization.

All roles retain exactly one-task boundaries, Backlog CLI-only writes, direct-UI opt-in, split restrictions, respect for unrelated changes, and no commit/push/reset/stash/clean authority.