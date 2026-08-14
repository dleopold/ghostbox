---
id: decision-2
title: Adopt charter-based Forbin loop mode with deterministic state seams
date: '2026-08-14 18:40'
status: accepted
---
## Context

Two prior multi-task loop generations failed in opposite directions: free-form agent text as the handoff carrier produced inconsistent behavior, and a programmatic control plane that made agent behavior deterministic grew unusable and was retired (decision-1). Decision-1 requires a separate explicit decision and fresh proof for any future multi-task execution architecture. A survey of current harnesses (Ralph-style loops, Gas Town/Beads, oh-my-openagent on OpenCode) converges on a simple outer loop over a durable task ledger with a capable single-task inner loop, checkpointed context, objective verification gates, and bounded budgets.

## Decision

Adopt a charter-based Forbin loop mode governed by one principle: code owns state and validation, the model owns behavior, and prose is never load-bearing. Binding commitments:

- Execution runs only under a closed, user-approved charter of existing Backlog tasks with explicit budgets and git policy. The loop may finish early; it never adds goals and never creates Backlog tasks. Tasks decompose into internal slices checkpointed on the parent task.
- Loop state lives in a schema-validated state file owned by a minimal CLI that records and validates transitions; it never sequences, spawns, or parses agent output.
- Continuation prompts are code-generated from validated state and quote model-authored checkpoint artifacts verbatim; they are never built from session prose.
- Every task passes a mandatory review gate with a bounded number of remediation cycles before finalization.
- After finalization and before advancing, downstream charter tasks are reconciled against the actual execution shape, with only bounded outcomes: recorded no-impact, reference/plan-hint edits that preserve intent and acceptance-criteria semantics, or park/stop on invalidation.
- The loop runs under normal permissions; an ask gate firing is a park/stop signal, never auto-approved. Commits are per finalized task on a workflow/* branch, never pushed. Scribe is invoked once, batched, at loop end.

Acceptance gate: the kill-and-resume eval (TASK-102) must pass before this decision moves from proposed to accepted.

## Consequences

Once accepted, supersedes decision-1's single-task-only constraint for chartered execution; interactive Forbin outside a charter remains single-task. Sizing guardrail for all loop code: it validates what agents did (files, diffs, exit codes, transitions) and is rejected if it must interpret what agents said. Operational design detail lives in the advisory Draft Plans of TASK-97 through TASK-102, not in this record.

## Alternatives

Prompt-only skill without deterministic seams: rejected; leaves the observed iteration-seam failures unaddressed. External per-task session driver: rejected as the first step back toward the retired control plane. Loop-created subtasks: rejected; weakens the never-auto-split rule. A charter-scoped loop log for cross-task context: rejected in favor of the reconciliation step.
