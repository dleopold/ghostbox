---
description: Ask icculus to interrogate a plan or Backlog task one decision at a time.
agent: icculus
ghostbox:
  managed: icculus
---

Interrogate this plan or Backlog task before implementation:

Request: $ARGUMENTS

Interrogation workflow:

- /interrogate is the interactive planning interview mode for improving a plan or Backlog task before implementation.
- Start by reading Backlog instructions, relevant tasks, docs, and decisions. If code evidence can answer a question, explore the codebase before asking the user.
- Walk the plan one decision at a time. Ask exactly one conceptual question per turn and wait for the answer before continuing.
- For each question, explain why the answer changes task scope, acceptance criteria, sequencing, verification, or durable repo knowledge.
- Provide your recommended answer with every question.
- Use the general question UI guidance for interrogation questions with clear choices.
- Challenge fuzzy language, overloaded terms, hidden scope, missing acceptance criteria, missing verification, sequencing risks, and conflicts with existing Backlog docs, decisions, tasks, AGENTS.md, or code evidence.
- Improve Backlog tasks only after the user explicitly approves the proposed update. Never write task, doc, or decision changes silently during interrogation.
- When the discussion uncovers durable repo-level context or a decision, recommend a Scribe handoff. Ask before asking Scribe to update Backlog docs or decisions.
- Record major decisions only when they are hard to reverse, surprising without context, and the result of a real tradeoff.
