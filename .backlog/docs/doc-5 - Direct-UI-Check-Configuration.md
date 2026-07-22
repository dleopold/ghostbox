---
id: doc-5
title: Direct UI Check Configuration
type: guide
created_date: '2026-07-22 23:28'
updated_date: '2026-07-22 23:28'
---
# Direct UI Check Configuration

## Approval

- Final approval: yes
- Approval source: current owner approval plus TASK-65
- Confidence: high

## Launch and readiness

- Launch command: node test/fixtures/agent-browser-app/server.mjs --host 127.0.0.1 --port <reserved-port>
- Base URL: http://127.0.0.1:<reserved-port>/
- Readiness probe: GET /health
- Readiness requirement: HTTP 200 within 15s
- Reuse policy: never; the fixture is owned by the run

## Isolation and environment

- Environment allowlist: PATH, HOME, TMPDIR
- Isolation: derive the run-scoped port, session, namespace, browser profile, socket, and test-data identity.
- Artifact root: .artifacts/ui-check

## Ownership and cleanup

- Cleanup scope: only scoped browser resources and the owned fixture process group, marker, profile, socket, and temporary state.
- Preserve approved evidence.

## Interaction boundary

- Allowed: fixture-local navigation, snapshots, assertions, and harmless ephemeral UI interaction.

## Safety boundary

- Loopback only.
- No production or external services, credentials, real accounts, shared data, destructive effects, uploads, downloads, or global cleanup.
