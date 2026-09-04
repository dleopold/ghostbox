---
id: doc-4
title: Ghostbox Glossary and Risks
type: guide
created_date: '2026-07-01 04:18'
updated_date: '2026-09-04 04:56'
tags:
  - ghostbox
  - glossary
  - risks
  - safety
  - authority
  - backlog
---
## Glossary

- **Global profile:** Reusable user-level OpenCode workflow installation whose manifest binds the exact artifacts and configuration fields Ghostbox owns.
- **Repository enrollment:** Conservative application of project-specific state after the global profile exists; it is not ownership of the repository.
- **Configured model provenance:** The merged configuration source reported by Ghostbox. It is not proof of the model selected by a running session.
- **Observed session evidence:** Bounded read-only evidence from an explicitly identified OpenCode server and session. It never persists or overrides a model choice.
- **Workflow receipt:** A lightweight record of an explicitly approved ordered Harpua task set and its branch, review, commit, and no-push constraints. It supports bounded recovery but is not a state machine.
- **Review independence:** Separation between a read-only reviewer and implementation ownership. Remediation may resume the same reviewer without sacrificing independence.
- **Verification ownership:** The assignment of focused worker feedback, combined primary-agent fan-in checks, and final broad verification to distinct roles so duplicated execution is not mistaken for stronger evidence.
- **Cold task history:** Successfully completed task records retained for exact audit or recovery reads but excluded from routine context and precedent.
- **Project UI Guide:** The exact-title, user-owned Backlog guide for approved reusable UI implementation standards, visual direction, development configuration, and verification policy.
- **Browser-use gate:** The requirement for an explicit task need, defect reproduction, or concrete browser-only uncertainty before any app or browser launch. UI relevance alone does not pass the gate.

## Risk Register

### Managed Artifact Safety

Broad ownership recognition can destroy user state. Require byte identity or manifest-bound hashes where applicable, preserve unmanaged and foreign-managed files, and fail closed on changed, missing, ambiguous, or symlink-traversing artifacts. Never bypass an ownership conflict by deleting its manifest or rewriting unrelated state.

### Authority And Scope Drift

A checklist, task note, generated summary, or superseded decision can be mistaken for current authority. Current accepted decisions own durable commitments, active tasks own approved scope, repository sources own implemented behavior, and Git owns repository state. Harpua reconciles these sources and stops on ambiguity rather than inferring scope.

### Historical Context Contamination

Completed task details can impose obsolete constraints or revive failed architecture. Routine searches exclude terminal tasks; completed records are read only by exact reference for explicit history, a current authoritative reference, or bounded recovery. Durable docs do not cite task narration as authority.

### Recovery Limits

Session-local checklists and lightweight receipts cannot guarantee exact repository-level recovery. Harpua verifies Backlog records against Git, requires fresh review of meaning-changing work, and asks the owner when active tasks, order, ownership, or dirty paths are ambiguous. The accepted tradeoff is simpler user-resumable coordination rather than a custom deterministic runtime.

### Review Churn

Creating a context-free reviewer after every remediation can repeatedly scan a large diff, lose prior dispositions, and surface related defects serially. Start one independent reviewer per assigned surface, require its complete finding set, and resume it through remediation so it verifies closure and changed impact. Continue for valid defects until the current implementation passes; do not impose a hard cycle budget or weaken the final review gate.

### Verification Duplication

Repeated broad suites by builders, testers, reviewers, and primary executors consume time without creating independent behavioral coverage. Workers use focused checks for development feedback, the primary executor owns one combined affected fan-in check, reviewers inspect evidence without executing tests, and the primary executor alone runs the final broad or full suite after review is clean. A real failure still returns through remediation, review of changed implementation, and a final rerun.

### Model Evidence Confusion

Configured values and observed session evidence can be over-trusted. Keep them visibly separate; observation requires explicit inputs and remains unavailable when identity or response evidence is incomplete.

### Browser Authorization

UI relevance, general thoroughness, and persisted configuration can be mistaken for permission to operate a browser or shared application. Browser capability remains demand-driven under decision-4. Require the browser-use gate, one bounded local check, an isolated non-persistent session, synthetic data, and cleanup of only owned resources. Harpua delegates rather than operating the browser. Never use personal profiles, a global `--no-sandbox`, credentials, production services, or external side effects without explicit approval.

### Documentation Accretion

Routine task evidence can make durable docs larger, staler, and more prescriptive. Default to no durable write; require future value, difficult recoverability or material efficiency gain, clear authority, and concise expression. Prefer pruning and replacement over chronology.

## Suggested Search Terms

managed artifact safety, authority drift, cold task history, historical contamination, recovery limits, review churn, review independence, verification ownership, verification duplication, focused checks, full suite, configured provenance, observed session evidence, Project UI Guide, browser-use gate, demand-driven browser, documentation accretion
