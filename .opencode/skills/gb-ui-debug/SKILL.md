---
name: gb-ui-debug
description: Opt-in browser and UI debugging workflow using Playwright MCP. Use only when the user explicitly asks for browser/UI debugging, console or network inspection, or when a Backlog task specifically requires UI investigation.
---
<!-- ghostbox:managed forbin -->

This skill is for task-scoped browser and UI debugging.

Trigger rules:

- Use only when the user explicitly asks for UI/browser debugging, interaction reproduction, visual verification, console inspection, or network inspection.
- Use when an assigned Backlog task specifically requires browser/UI investigation.
- Do not use during ordinary backend, CLI, test, or refactor work.
- Ask before starting if UI debugging would require launching a dev server or logging into a real account.

Workflow:

- Confirm the target URL, route, or command that starts the app.
- Use Playwright MCP for browser navigation, screenshots, console logs, network failures, and interaction reproduction.
- Prefer isolated browser contexts.
- Capture only the minimum evidence needed to diagnose the issue: reproduction steps, console errors, network failures, screenshots, or accessibility snapshots when useful.
- Compare observed behavior against expected behavior.
- Report the smallest next fix and what evidence supports it.

Output format:

- Target: URL, route, or app command.
- Reproduction: exact steps.
- Evidence: console/network/screenshot/accessibility findings.
- Diagnosis: likely root cause and uncertainty.
- Next fix: smallest recommended change.
