# Develop ideas conversationally and save proposed work in GitHub issues

- **Status:** accepted
- **Date:** 2026-09-30

## Context

The native kit removed Backlog and custom orchestration, but users still need a way to develop ideas deeply, save unfinished proposals, and resume work with enough context in a new session. These needs do not require a custom tracker or primary planning agent.

## Decision

Provide three on-demand skills: `interrogate` for collaborative, opinionated design discussion; `github-issues` for capturing and maintaining proposed work; and `start-issue` for reconstructing issue context against current code. Plan and Build remain the primary workflow.

GitHub issues are the default destination when the user asks to save an idea or spec. Rough ideas are valid without a completed interview or full template. Developed specs capture intent, behavior, scope, acceptance criteria, verification, agreed constraints, rationale, and unresolved questions. Detailed implementation plans are optional and included only when investigated and agreed.

The issue body represents the current proposal; comments preserve discussion and meaningful revision context. Distinguish accepted decisions from suggestions. A resumed session follows the user's request and active agent, without a mandatory interview or extra readiness gate. Remote mutations require user intent; implementation does not automatically close an issue.

Repository documentation continues to hold current, durable project knowledge and accepted architectural decisions, not the proposed-work queue or session history. This clarifies the task-tracking non-goal in [decision 0001](0001-native-opencode-kit.md): ordinary GitHub issue guidance is supported, while custom tracking and orchestration remain excluded.

## Consequences

Ideas can be saved at any maturity and resumed without relying on session memory. Remote operations require authenticated GitHub access; without it, a draft can remain in the conversation. Current code and project guidance must be checked because issue context can become stale. No installer, integration runtime, project-board policy, or compulsory lifecycle is added.

## Rejected alternatives

- Restore Backlog or a custom task system: unnecessary machinery for saving proposals and recovering context.
- Store the work queue in `docs/`: mixes proposed work with current project knowledge.
- Require exhaustive interviews and implementation plans: prevents lightweight idea capture and gives speculative details undue authority.
