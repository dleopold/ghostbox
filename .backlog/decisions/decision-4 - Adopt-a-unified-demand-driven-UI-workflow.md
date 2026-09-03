---
id: decision-4
title: Adopt a unified demand-driven UI workflow
date: '2026-09-03 23:07'
status: accepted
---
## Context

Ghostbox had split UI authority across Tela, `gb-frontend-design`, a direct-check configuration guide, and a custom browser protocol. The overlap made project conventions difficult to reuse across planning, implementation, review, and testing, while browser validation could become process-heavy or be inferred from UI relevance alone.

## Decision

Use one framework-neutral `gb-ui` skill across UI-capable roles and one exact-title, user-owned `Project UI Guide` for approved reusable standards. Route `/interrogate-ui` to icculus for one-decision-at-a-time planning and Scribe for approved durable writes. Browser capability remains available through the external `agent-browser` CLI, but only after an explicit requirement, defect reproduction need, or concrete browser-only uncertainty passes the risk gate. Forbin may run one bounded check; Harpua delegates and never operates the browser directly. Retire Tela, `gb-frontend-design`, `gb-ui-check`, and Ghostbox's custom browser runtime while preserving unmanaged overrides.

## Consequences

UI work shares one source of project conventions without forcing a separate designer role. Automated tests remain the default; direct browser evidence and screenshot baselines stay distinct and opt-in. Browser sessions must be isolated and non-persistent, target only approved local surfaces, avoid personal profiles and `--no-sandbox`, and clean up owned resources. Machine-local executable selection remains outside repositories. Legacy managed artifacts are removed conservatively, while unmanaged or foreign-managed files remain untouched.

## Alternatives

Keep Tela as a separate selectable agent; keep `gb-ui-check` and the structured result-envelope protocol; infer browser validation from frontend relevance; use a persistent browser MCP server; or maintain separate style and direct-check guides. These options preserve duplicated authority, encourage unnecessary browser use, or increase runtime and migration complexity.
