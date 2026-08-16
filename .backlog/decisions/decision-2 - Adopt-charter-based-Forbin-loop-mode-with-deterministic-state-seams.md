---
id: decision-2
title: Adopt charter-based Forbin loop mode with deterministic state seams
date: '2026-08-14 18:40'
status: superseded
---
## Context

Two prior multi-task loop generations failed in opposite directions: free-form agent text as the handoff carrier produced inconsistent behavior, and a programmatic control plane that made agent behavior deterministic grew unusable and was retired (decision-1). Decision-1 requires a separate explicit decision and fresh proof for any future multi-task execution architecture. A survey of current harnesses (Ralph-style loops, Gas Town/Beads, oh-my-openagent on OpenCode) converges on a simple outer loop over a durable task ledger with a capable single-task inner loop, checkpointed context, objective verification gates, and bounded budgets.

## Decision

Adopt a charter-based Forbin loop mode governed by one principle: code owns state and validation, the model owns behavior, and prose is never load-bearing. Binding commitments:

- A Standard Charter is the canonical fixed one-task profile. An explicit current-user message with loop-execution intent and exactly one named existing Backlog task ID is invocation-as-approval of that charter. `loop <TASK-ID>` uses normal permission prompts; `loop auto <TASK-ID>` explicitly authorizes charter-scoped auto approval for ask-gated operations in the bound root driver and child-session tree. Its complete task set is the named task only; it permits 10 implementation iterations and 3 review cycles, uses a generated workflow/<lowercase-task-id> branch, requires mandatory review, allows one commit after finalization, never pushes, and never auto-adds dependencies.
- Bare, inferred, or missing-ID requests, multi-task requests, and requests with customized budgets, Git policy, branch, dependency expansion, task ordering, or any other permission policy require a proposed Customized Charter and separate explicit user approval. A Customized Charter remains a closed set of existing Backlog tasks with explicit budgets, Git policy, and permission mode. The loop may finish early; it never adds goals and never creates Backlog tasks. Tasks decompose into internal slices checkpointed on the parent task.
- Loop state lives in a schema-validated state file owned by a minimal CLI that records and validates transitions; it never sequences, spawns, or parses agent output.
- Continuation prompts are code-generated from validated state and quote model-authored checkpoint artifacts verbatim; they are never built from session prose.
- Every task passes a mandatory review gate with a bounded number of remediation cycles before finalization.
- After finalization and before advancing, downstream charter tasks are reconciled against the actual execution shape, with only bounded outcomes: recorded no-impact, reference/plan-hint edits that preserve intent and acceptance-criteria semantics, or park/stop on invalidation.
- The loop runs under its explicitly authorized permission mode. Normal mode uses OpenCode's once/always/reject flow. Auto mode promotes only ask outcomes to allow for the bound root driver and its child sessions; pre-resolved explicit denies remain enforced, and unrelated sessions stay outside the scope. A rejected operation in normal mode causes a park only when it is required and no safe allowed alternative exists. Commits are per finalized task on a workflow/* branch, never pushed. Scribe is invoked once, batched, at loop end.

## Consequences

Once accepted, supersedes decision-1's single-task-only constraint for chartered execution; interactive Forbin outside a charter remains single-task. Sizing guardrail for all loop code: it validates what agents did (files, diffs, exit codes, transitions) and is rejected if it must interpret what agents said. Operational design detail lives in the advisory Draft Plans of TASK-97 through TASK-102, not in this record.

## Alternatives

Prompt-only skill without deterministic seams: rejected; leaves the observed iteration-seam failures unaddressed. External per-task session driver: rejected as the first step back toward the retired control plane. Loop-created subtasks: rejected; weakens the never-auto-split rule. A charter-scoped loop log for cross-task context: rejected in favor of the reconciliation step.
