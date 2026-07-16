---
id: doc-4
title: Ghostbox Glossary and Risks
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-16 17:53'
tags:
  - ghostbox
  - glossary
  - risks
  - safety
  - verification
  - forbin
  - icculus
  - delegation
---
# Ghostbox Glossary And Risks

## Glossary

- **`gb`**: shipped binary built from `src/main.ts` into `dist/main.js`.
- **`gb init`**: initializes selected targets in the current Git-root repository.
- **Init target**: selectable bootstrap unit; defaults are `codegraph`, `backlog`, `tools`, `frontend`, `icculus`, `forbin`, and `scribe`.
- **`frontend` target**: installs managed designer and `gb-frontend-design` workflow artifacts.
- **designer**: primary frontend/UI implementation and refinement agent; browser tooling remains opt-in through `gb-ui-debug`.
- **`gb-frontend-design`**: reusable frontend design craft skill.
- **`gb-ui-debug`**: opt-in Playwright-oriented browser verification and debugging skill.
- **Designer model default**: no provider model is hardcoded; configure one with `gb model set designer <provider/model>`.
- **Project UI Style Guide**: canonical user-owned Backlog guide, discovered by exact title and created lazily by Scribe only when durable project design guidance is needed. It is never a prepopulated Ghostbox-managed project file.
- **Tela-to-Scribe handoff**: structured design-documentation request carrying the decision, rationale, status, affected screens or components, implementation source references, superseded guidance, and remaining questions. Approved status includes the approved decision and explicit user approval. Scribe returns the guide document ID and concise update summary.
- **Guidance status**: style-guide content is provisional or approved; provisional material cannot replace approved direction.
- **Style-guide change class**: extension, project-wide revision, or local exception. Project-wide revisions require explicit user approval; exceptions remain narrowly scoped.
- **Scribe**: documentation agent that curates durable Backlog docs and decisions and owns the lazy Project UI Style Guide lifecycle.
- **icculus**: planning-only primary agent that creates Backlog tasks when asked or approved.
- **forbin**: single-task-by-default Backlog execution orchestrator.
- **Worker agents**: scoped exploration, research, review, implementation, and test subagents.
- **`--backlog-auto-commit`**: explicit opt-in to enable Backlog automatic commits after init.
- **`gb model`**: persistent repo model configuration UI and scriptable commands.
- **`gb-model-router`**: temporary active-session override plugin; overrides are not persistent.
- **Managed ownership metadata**: `ghostbox.managed` proof that Ghostbox may update a generated workflow artifact. Legacy HTML markers remain accepted for upgrades.
- **Managed block**: named `AGENTS.md` region that Ghostbox can update while preserving surrounding content.
- **Backlog.md / Backlog**: CLI-backed task, document, and decision system.
- **Visible `.backlog` diffs**: expected when Backlog auto-commit is not enabled.
- **CodeGraph**: optional repository index and exploration tool.

## Risk Register

### Writes Into User Repositories

`gb init` writes managed workflow and configuration surfaces. Safety depends on the Git-root guard, ownership metadata, structured JSON conflict checks, explicit opt-ins, idempotence, and managed-only stale-file removal. Tests cover these boundaries in `test/init.test.ts`.

### Project UI Style Guide Ownership Drift

A generic preinstalled style guide would confuse Ghostbox workflow ownership with user-owned project knowledge, while direct `.backlog` edits or substitute files would bypass the durable document system.

Mitigation: Scribe discovers the exact `Project UI Style Guide` title, creates it lazily through the Backlog CLI, returns a structured handoff when persistence is unavailable, and never installs or writes an unmanaged substitute. Source templates and regenerated managed Scribe artifacts remain paired.

### Design Approval Drift

Implemented UI changes do not automatically authorize project-wide design policy changes. Provisional proposals, compatible extensions, broad revisions, and local exceptions have different authority and blast radius.

Mitigation: style-guide entries carry provisional or approved status; updates carry a change class; project-wide revisions require explicit user approval and preserve or identify superseded guidance in the change log; local exceptions name their affected screens or components.

### Frontend Browser Boundary Drift

Design work can be confused with browser debugging. Start from code, product context, existing UI systems, and design craft. Use browser tooling only for explicit or useful verification, screenshots, interaction debugging, console/network inspection, or assigned requirements.

### Provider Model Drift

Generated templates must not choose a provider-specific model. Users opt in through `gb model set designer <provider/model>`.

### Template Source-Of-Truth Drift

Installed `.opencode/**` files are artifacts; source templates live under `src/features/*.ts`. Update templates, generated artifacts, and tests together. Managed-file overwrite refusal must remain intact.

### Target Registry Drift

Init target changes require coordinated type, registry, default, help, README, durable-doc, managed-guidance, and test updates. Follow doc-3.

### External Command Availability

Only selected features with non-null `command` are preflighted; currently `backlog`. CodeGraph remains optional. If Backlog writes are unavailable during style-guide work, report the persistence limitation and return the structured handoff.

### Documentation Freshness

README, `AGENTS.md`, Backlog docs, source templates, generated artifacts, and tests describe workflow behavior. Treat code as current when docs conflict, then refresh durable docs deliberately.

### Worker Scope Laundering

Workers must not redefine task scope or durable acceptance criteria. Orchestrators own Backlog writes and verify worker claims.

## Suggested Search Terms And Freshness

Search for `Project UI Style Guide`, `Tela-to-Scribe handoff`, `design approval`, `managed ownership metadata`, `template source of truth`, `frontend browser boundary`, `Backlog auto-commit`, and `worker scope`.

The style-guide ownership and approval contract was added in TASK-39. Frontend workflow defaults date from TASK-36. Backlog auto-commit remains opt-in.

## Evidence

- `src/features/scribe.ts` and `.opencode/agent/scribe.md` for the style-guide lifecycle and handoff contract.
- `src/features/agents.ts`, `src/features/frontend.ts`, and `src/features/forbin.ts` for managed workflow guidance.
- `src/commands/init.ts`, `src/program.ts`, and `test/init.test.ts` for init and safety behavior.
