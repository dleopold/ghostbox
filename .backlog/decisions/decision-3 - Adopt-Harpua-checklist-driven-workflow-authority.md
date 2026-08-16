---
id: decision-3
title: Adopt Harpua checklist-driven workflow authority
date: '2026-08-16 04:06'
status: accepted
---
## Context

The accepted charter-loop contract in decision-2 made a custom ledger, state machine, budgets, driver binding, continuation generation, and compaction plugin product requirements. TASK-108 establishes the replacement authority contract only. TASK-109 owns profile/runtime cutover, TASK-112 owns checkpoint and continue behavior, and TASK-110 owns end-to-end proof.

## Decision

Harpua is Ghostbox's exclusive autonomous multi-task orchestrator. Forbin remains the interactive executor for one existing Backlog task and small direct non-task work.

OpenCode's built-in checklist is session-local working state for the exact ordered tasks and actions. It is not durable authority and is never bidirectionally synchronized with Backlog. Backlog durably owns each task's status, assignee, verified executable plan, latest meaningful execution checkpoint, review state, and final summary. Git owns branch, dirty paths, implementation state, verification-relevant diff, and commits. Before mutation or finalization, Harpua reconciles checklist and Backlog claims against Git.

Each meaningful verified worker, review, remediation, commit/finalization, or deliberate-stop boundary records one checkpoint with exactly these headings: STATE, EVIDENCE, SURPRISES OR DEAD ENDS, REVIEW, and NEXT. Checkpoints are never recorded per tool call. A current-user continue resumes from the existing checklist when available. Otherwise, Harpua reconstructs from Backlog plus Git and a lightweight workflow receipt when needed. Ambiguous active tasks, order, ownership, receipt data, or dirty overlap stop before mutation for one owner decision.

Harpua delegates every substantive implementation or remediation slice to gb-builder or gb-tester with bounded ownership, verifies actual diffs and named checks, requires independent gb-reviewer before each task finalization, and routes implementation commits through gb-committer without pushing. Backlog automatic commits are distinct durable workflow records. Multi-task scope is only the exact explicit ordered set named by the user or by a durable lightweight workflow receipt. Harpua never adds goals, creates tasks, silently changes order, or infers missing scope.

No active charter is implicitly converted. Cutover requires completion under the old promoted runtime, explicit abandonment, or owner-approved reconstruction under Harpua. Existing .gb/loop state and unmanaged or changed artifacts are preserved rather than deleted or migrated.

TASK-108 accepts this contract. TASK-109 implements profile/runtime cutover. TASK-112 implements checkpoint and continue behavior. TASK-110 supplies end-to-end proof.

## Consequences

The custom ledger, iteration and review budgets, park/resume state machine, driver binding, idle-injection counter, code-generated continuation, and compaction plugin are no longer product requirements. Ghostbox deliberately loses repository-level deterministic transition enforcement and exact recovery guarantees in exchange for a simpler user-resumable workflow. Decision-2 remains historical rationale but its active commitments are superseded.

## Alternatives

Two-way checklist and Backlog synchronization is rejected because it conflates session-local working state with durable authority. Porting the ledger, plugin, or budgets to Harpua is rejected because the replacement deliberately avoids a custom runtime control plane. Automatic in-flight ledger translation is rejected because it cannot prove equivalent workflow state. Claiming exact replacement-session recovery without a durable ordered receipt is rejected because neither the checklist nor incomplete repository evidence can establish it.
