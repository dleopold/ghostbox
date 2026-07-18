---
id: doc-4
title: Ghostbox Glossary and Risks
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-07-18 21:28'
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
- **`frontend` target**: installs managed Tela and `gb-frontend-design` workflow artifacts and safely migrates retired managed designer state.
- **Tela**: primary product design and frontend craft agent; it follows approved project direction, obtains user decisions when top-level direction is unresolved, and keeps browser tooling opt-in through `gb-ui-debug`.
- **`gb-frontend-design`**: reusable frontend craft doctrine and optional project-direction vocabulary.
- **Direction lens**: adaptable starting vocabulary rather than a fixed theme, palette, component kit, or restriction. Lenses may be blended, reinterpreted, or replaced by a project-defined direction.
- **Style tile**: comparable direction proposal using the same representative content and state. New products, major redesigns, and unresolved top-level direction use two or three tiles before user approval; bounded work under an established guide does not.
- **`gb-ui-debug`**: opt-in agent-browser direct-check skill. It requires declared lifecycle inputs and records scoped outcome-linked evidence; it is not permission to launch a browser or guess app setup.
- **Agent-browser scope**: deterministic tuple derived from task ID, canonical worktree path, and unique run ID. It owns a namespace, session, browser profile/config, artifact directory, app marker, port allocation, and test-data namespace.
- **Outcome-linked evidence**: an observed page assertion or snapshot tied to the expected result, with concise relevant console/network/trace/HAR data. Screenshots are corroboration, not proof by themselves.
- **Owned app**: an app started by the scoped direct check and recorded with its command, PID/process group, readiness diagnostics, and ownership marker. Reused apps are unowned and must never be stopped.
- **Tela model policy**: repository policy defaults `agent.tela` to Sol/high as the quality-first choice for its direction-setting and frontend-craft role while generated Tela and skill templates remain provider-neutral; customize with `gb model set tela <provider/model>`.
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
- **Managed block**: named `AGENTS.md` region that Ghostbox can update while preserving surrounding user content.
- **Backlog.md / Backlog**: CLI-backed task, document, and decision system.
- **Visible `.backlog` diffs**: expected when Backlog auto-commit is not enabled.
- **CodeGraph**: optional repository index and exploration tool.

## Risk Register

### Agent-Browser Direct-Check Lifecycle Drift

A direct UI check can collide with another run, use a shared profile or persisted state, guess app lifecycle details, leave a browser or child process behind, or treat a screenshot as conclusive evidence.

Mitigation: run only on explicit user/task demand with complete declared inputs. Derive and atomically reserve the full scope tuple, run bounded declared readiness, use only scoped artifacts and secret-free evidence, and clean only the owned session, trace/HAR, process group, and marker on every result path. Missing tooling, readiness data, or isolation is `blocked`; missing approval for sensitive or destructive work is `unsafe`. The hermetic TASK-46 fixture covers successful interaction plus readiness timeout evidence and cleanup without production services or shared state.

### Writes Into User Repositories

`gb init` writes managed workflow and configuration surfaces. Safety depends on the Git-root guard, ownership metadata, structured JSON conflict checks, explicit opt-ins, idempotence, and managed-only stale-file removal. Tests cover these boundaries in `test/init.test.ts`.

### Frontend Identity Migration

Renaming an installed agent can destroy unmanaged files, discard user-selected models, overwrite a newer destination, or leave a promptless stale identity.

Mitigation: the frontend installer writes `.opencode/agent/tela.md`, removes `.opencode/agent/designer.md` only with Ghostbox ownership proof, preserves and reports unmanaged conflicts, and keeps the skill under managed-template protection. Model policy migrates policy-only legacy model and variant values to Tela, preserves existing Tela choices, and retains customized legacy or unrelated configuration when deletion is not demonstrably safe.

### Project UI Style Guide Ownership Drift

A generic preinstalled style guide would confuse Ghostbox workflow ownership with user-owned project knowledge, while direct `.backlog` edits or substitute files would bypass the durable document system.

Mitigation: Scribe discovers the exact `Project UI Style Guide` title, creates it lazily through the Backlog CLI, returns a structured handoff when persistence is unavailable, and never installs or writes an unmanaged substitute. Source templates and regenerated managed Scribe artifacts remain paired.

### Design Approval Drift

Implemented UI changes do not automatically authorize project-wide design policy changes. Provisional proposals, compatible extensions, broad revisions, and local exceptions have different authority and blast radius.

Mitigation: Tela follows approved guidance without reopening it, uses comparable style tiles only when top-level direction is unresolved, and asks for explicit user approval before a project-wide direction change. Style-guide entries carry provisional or approved status plus a change class; local exceptions name their affected screens or components.

### Direction Lens Ossification

Named lenses can become repetitive fixed themes that erase project identity or encourage categorical rules about visual techniques.

Mitigation: Precise Product Minimalism, Premium Dimensional, Warm Editorial, and Expressive Tech are optional starting vocabularies. Projects can blend, reinterpret, or replace them. Gradients, rounded surfaces, cards, depth, animation, playfulness, and other techniques are judged by purpose, product fit, accessibility, and execution.

### Frontend Browser Boundary Drift

Design work can be confused with browser debugging. Start from code, product context, approved direction, existing UI systems, and design craft. Use browser tooling only for explicit or useful verification, screenshots, interaction debugging, console/network inspection, or assigned requirements.

### Provider Model Drift

Repository policy may choose defaults, but generated Tela and skill templates must remain provider-neutral. Users override the persistent Tela choice with `gb model set tela <provider/model>`; active-session router overrides remain temporary.

### Template Source-Of-Truth Drift

Installed `.opencode/**` files are artifacts; source templates live under `src/features/*.ts`. Update templates, generated artifacts, and tests together. Managed-file overwrite refusal must remain intact.

### Target Registry Drift

Init target changes require coordinated type, registry, default, help, README, durable-doc, managed-guidance, and test updates. Follow doc-3.

### External Command Availability

Only selected features with non-null `command` are preflighted; currently `backlog`. CodeGraph remains optional. If Backlog or Scribe support is unavailable during style-guide work, Tela continues safely, reports the persistence limitation, and returns the structured handoff.

### Documentation Freshness

README, `AGENTS.md`, Backlog docs, source templates, generated artifacts, and tests describe workflow behavior. Treat code as current when docs conflict, then refresh durable docs deliberately.

### Worker Scope Laundering

Workers must not redefine task scope or durable acceptance criteria. Orchestrators own Backlog writes and verify worker claims. Tela may ask Scribe for the structured style-guide update but receives no broad permission to unrelated subagents and never edits Backlog Markdown directly.

## Suggested Search Terms And Freshness

Search for `agent-browser direct checks`, `outcome-linked evidence`, `managed ownership metadata`, `Tela`, `direction lenses`, `style tiles`, `Project UI Style Guide`, `Tela-to-Scribe handoff`, `design approval`, `frontend browser boundary`, `Backlog auto-commit`, and `worker scope`.

The agent-browser direct-check lifecycle risks were added in TASK-46 after TASK-42/TASK-45. The Tela identity, direction workflow, and migration safety were added in TASK-40. The style-guide ownership and approval contract was added in TASK-39. Frontend workflow defaults originated in TASK-36. Backlog auto-commit remains opt-in.

## Evidence

- `src/features/forbin.ts`, `src/features/agents.ts`, `README.md`, and `AGENTS.md` for direct-check and managed guidance.
- `test/agent-browser-workflow.test.ts` and `test/init.test.ts` for deterministic lifecycle, cleanup, template, install, migration, target, and safety evidence.
- `src/features/frontend.ts`, `.opencode/agent/tela.md`, and `.opencode/skills/gb-frontend-design/SKILL.md` for Tela and the craft workflow.
- `src/features/model-policy.ts` and `.opencode/opencode.json` for repository defaults and migration.
- `src/features/scribe.ts` and `.opencode/agent/scribe.md` for the style-guide lifecycle and handoff contract.
