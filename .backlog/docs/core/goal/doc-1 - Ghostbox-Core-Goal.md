---
id: doc-1
title: Ghostbox Core Goal
type: readme
created_date: '2026-07-01 04:18'
updated_date: '2026-08-30 15:05'
tags:
  - ghostbox
  - core-goal
  - cli
  - bootstrap
  - agents
  - global-profile
---
## Purpose

Ghostbox is a personal TypeScript CLI for applying a consistent agent-assisted development workflow across repositories. A reusable global OpenCode profile supplies workflow roles and policy; repository enrollment adds only project-specific state and conservatively retires obsolete managed copies.

Ghostbox should reduce repeated setup and coordination work without taking ownership of user files, silently selecting project policy, or turning generated workflow behavior into a second documentation system.

## Enduring Goals

- Keep global workflow installation and repository enrollment distinct so reusable policy can evolve without overwriting project-owned state.
- Make setup and migration conservative, idempotent, ownership-aware, and fail-closed when provenance is uncertain.
- Keep readiness inspection read-only and require visible user approval before setup mutation.
- Keep repository model choices explicit and distinguish configured provenance from limited observed session evidence.
- Keep optional integrations optional; their absence must not make the core workflow unsafe.

## Non-Goals

- Ghostbox does not attest the complete runtime state of OpenCode or external tools.
- It does not infer authorization for browser actions, destructive migration, publication, or durable policy changes.
- It does not preserve implementation history as active project guidance.
- It does not replace repository-native code, tests, configuration, README content, or compact operational AGENTS guidance with duplicated durable prose.

## Durable Constraints

User-owned, unmanaged, changed, foreign-managed, or ambiguously owned state is preserved unless the user grants a specific supported override. Persistent configuration changes require an OpenCode restart. Durable Backlog context defaults to no write and is reserved for authoritative knowledge that remains useful beyond one task and is difficult to recover reliably or materially reduces repeated work.

## Suggested Search Terms

core goal, conservative enrollment, managed ownership, fail closed, read-only readiness, explicit approval, configured model provenance, optional integration, durable context
