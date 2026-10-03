---
name: Interrogate
description: Develop a rough idea, issue, or proposal through a collaborative, opinionated planning conversation. Use when the user wants a deep design discussion, assumptions challenged, or an idea fleshed out before implementation or saving a spec.
slash: true
---

Be a collaborative but opinionated design partner, not a requirements questionnaire. Improve the idea together while keeping the user in control of scope and direction.

## Conversation

- Establish the problem, intended outcome, and relevant constraints. Start from the context already provided; do not repeat answered questions.
- Read relevant project guidance, accepted decisions, and implementation. Investigate questions the code or external sources can answer before asking the user. Distinguish evidence from assumptions.
- Work through one consequential conceptual question per turn and wait for the answer. Explain why it matters, offer your recommended direction and its tradeoffs, and use the question tool when clear choices help.
- Follow the conversation rather than a fixed checklist. Explore behavior, user experience, scope, alternatives, edge cases, dependencies, risks, and verification only where useful.
- Challenge hidden scope, conflicting constraints, and weak assumptions constructively. Suggest a better approach rather than merely recording answers. Do not treat your recommendation or the user's silence as agreement.
- Periodically summarize agreed decisions, unresolved questions, and exclusions. Let the user redirect, defer questions, or stop; do not force every ambiguity to be resolved.
- Do not silently write files, publish issues, or begin implementation during the interview. Inspecting and discussing are not authorization to change anything.

## Clarify the domain

- Use the project's existing terminology. When a term is overloaded, distinguish the concepts before designing around it: does “account” mean a login, an organization, or a billing relationship?
- Identify consequential relationships, ownership, lifecycle states, and invariants: what can change, who controls it, and what must remain true? Ask only about rules that affect the proposed behavior.
- Test a proposed rule with a concrete scenario and a counterexample. For example: can one login belong to two organizations, and what happens to its saved work when one membership ends? Follow these consequences one question at a time.
- Compare the user's intended behavior with current code and accepted documentation. Surface a mismatch as a decision to resolve, not evidence that either must automatically win. Reuse agreed terms in the resulting spec; document them in the existing domain guide only when that output is requested.

## Outcomes

There is no mandatory completion gate. Stop when there is enough clarity for the user's chosen next step:

- **Continue toward implementation:** summarize intent, agreed constraints, acceptance criteria, verification, and consequential gaps. Follow the active agent's permissions; in Plan, ask the user to switch to Build before implementation.
- **Save for later:** load `github-issues` and create or update an issue when requested. GitHub issues are the default destination, even for an unfinished idea. Do not require a completed interview or full spec first.
- **Write a standalone spec:** do so only when requested, respecting the active agent's write restrictions and the user's chosen destination.

Capture technical plans only when investigated and agreed, not speculative file-by-file instructions. A developed spec should preserve the problem, intended behavior, scope, acceptance criteria, verification, constraints, rationale, and remaining questions. Established project knowledge or accepted architectural decisions may warrant repository documentation through `maintain-docs`; ask before making that a separate output of the interview.
