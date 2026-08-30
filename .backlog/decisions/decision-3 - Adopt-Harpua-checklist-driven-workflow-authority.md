---
id: decision-3
title: Adopt Harpua checklist-driven workflow authority
date: '2026-08-16 04:06'
status: accepted
---
## Context

The former charter-loop contract made a custom ledger, state machine, budgets, driver binding, generated continuation, and a compaction plugin durable product requirements. Ghostbox needed a simpler authority model that preserved explicit scope, review, Git truth, and recoverability without maintaining a second workflow runtime.

## Decision

Harpua is Ghostbox's exclusive autonomous multi-task orchestrator; Forbin remains the interactive executor for one existing task and small direct work. Harpua accepts only an exact user-approved task order. OpenCode's checklist is session-local working state, Backlog owns active task scope and bounded workflow records, and Git owns repository content and commits. Harpua reconciles Backlog claims against Git, delegates substantive edits to bounded workers, requires fresh independent review before finalization, routes commits without pushing, and stops for owner resolution when scope, order, ownership, or repository state is ambiguous. A lightweight workflow receipt may support bounded replacement-session recovery but is not a state machine. Completed tasks are cold history, not current authority.

## Consequences

Ghostbox deliberately gives up repository-level deterministic transition enforcement and exact recovery guarantees in exchange for simpler user-resumable coordination. The retired custom runtime remains historical only. Existing legacy state is preserved and requires completion, explicit abandonment, or owner-approved reconstruction before incompatible retirement. Current behavior remains implementation-owned rather than duplicated into this decision.

## Alternatives

Two-way checklist and Backlog synchronization is rejected because it conflates session-local work with durable authority. Porting the ledger, plugin, or budgets is rejected because it preserves the complexity this decision removes. Automatic in-flight state translation is rejected because equivalent workflow state cannot be proved. Claiming exact recovery without an explicit durable order and reconciled Git evidence is rejected.
