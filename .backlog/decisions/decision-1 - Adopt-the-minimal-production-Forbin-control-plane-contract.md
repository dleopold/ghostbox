---
id: decision-1
title: Adopt the minimal production Forbin control-plane contract
date: '2026-07-26 15:46'
status: superseded
---
## Context

The production Forbin controller experiment was implemented and evaluated, but its multi-task loop architecture was not usable enough to retain. The controller, dispatch protocol, journals, runtime identity tool, loop-only agents and skills, and `gb loop` CLI have now been retired. Historical TASK-88 through TASK-94 records remain evidence, not current authority.

## Decision

Supersede the minimal production Forbin control-plane contract. Ghostbox now supports single-task Forbin only. No loop controller, named resume, journal recovery, production dispatch, or compatibility promise remains active. Any future multi-task execution architecture requires a separate explicit decision and fresh proof.

## Consequences

Active source, generated workflows, CLI help, global-profile artifacts and model fields, README, AGENTS guidance, and durable docs must omit operational loop guidance while conservatively retiring unchanged managed artifacts. Existing completed task records remain historical. Unmanaged same-name files and unrelated worktree state remain protected.

## Alternatives

Retaining the controller as dormant compatibility code was rejected because it preserves a large unusable surface and misleading authority. Automatic conversion of old journals or unmanaged artifacts was rejected because ownership and semantic safety cannot be established.
