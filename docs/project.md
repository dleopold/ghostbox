# Project frame

Ghostbox is a small personal OpenCode configuration kit. It supplements the built-in Plan and Build agents with optional specialists for research, architectural challenge, independent review, and narrowly permissioned Git publication, plus reusable documentation and UI skills.

## Goals

- Keep ordinary work on OpenCode's native Plan and Build workflow.
- Use separate subagents only when a distinct model, permission boundary, fresh context, or independent judgment has clear value.
- Load specialized instructions on demand rather than placing extensive procedure in every session.
- Keep durable project knowledge in ordinary Markdown that works without a task-management tool.
- Remain simple enough to inspect, copy, and modify manually.

## Non-goals

- Installing, updating, or owning user configuration automatically.
- Tracking tasks, coordinating unattended multi-task execution, or recovering orchestration state.
- Replacing native OpenCode planning, implementation, session selection, or permission behavior.
- Generating repository inventories or preserving completed-work narration as current guidance.

## Constraints

The kit must preserve unrelated user configuration, keep specialist roles read-only unless a future role clearly requires edits, and treat external tools such as Context7 and browser automation as optional capabilities. Persistent OpenCode configuration changes require a restart.
