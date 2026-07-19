---
id: TASK-58
title: Evaluate structured read-only tooling for hidden agent roles
status: To Do
assignee: []
created_date: '2026-07-19 16:36'
labels:
  - security
  - permissions
  - agents
  - architecture
dependencies:
  - TASK-54
references:
  - TASK-54
  - src/features/permissions.ts
  - 'https://opencode.ai/docs/permissions/'
priority: medium
type: spike
ordinal: 47000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
Assess whether hidden Ghostbox agent roles can move from Option 3 curated default-deny Bash guardrails to structured read-only tooling with an enforceable mutation boundary. This is a long-term investigation only; do not execute implementation from this task.
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 Inventory the repository, Git, CodeGraph, and Backlog read operations each hidden role requires.
- [ ] #2 Reassess current OpenCode permission parser semantics and available tools against the active permission sources.
- [ ] #3 Compare native, MCP, and plugin non-shell interfaces for the required reads.
- [ ] #4 Define a hard-boundary threat model, including unsafe helpers and command composition.
- [ ] #5 Validate that candidate approaches prevent mutation through redirects and unsafe helpers.
- [ ] #6 Describe migration, compatibility, rollout, and verification requirements for owner-approved implementation proposals.
- [ ] #7 Recommend whether to retain, tighten, or replace Option 3 curated default-deny Bash guardrails.
<!-- AC:END -->
