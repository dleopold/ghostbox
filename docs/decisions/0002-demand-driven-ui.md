# Keep UI guidance unified and browser use demand-driven

- **Status:** accepted
- **Date:** 2026-09-28

## Context

Separate design agents, UI skills, and browser protocols duplicated authority and encouraged process-heavy validation. The useful core is a shared set of UI standards and a strict distinction between automated tests, direct browser observations, and committed visual baselines.

## Decision

Retain one framework-neutral `gb-ui` skill for planning, implementation, review, and testing. Projects may keep approved reusable conventions in `docs/ui-guide.md`; code remains authoritative for executable behavior and component APIs.

Browser use requires an explicit requirement, defect reproduction need, or concrete browser-only uncertainty. UI relevance alone is insufficient. Sessions must be isolated and non-persistent, target approved surfaces, avoid personal profiles and disabled sandbox protections, and clean up only resources they own. Credentials, production services, shared data, and external side effects require explicit approval.

## Consequences

Most bounded UI changes rely on code inspection and automated tests. Browser checks remain available without becoming a mandatory workflow stage, and screenshot baselines remain opt-in.

## Rejected alternatives

- A separate primary design agent.
- Browser launch for every UI change.
- A custom browser runtime or structured result protocol.
- Persisted personal browser profiles or a global `--no-sandbox` fallback.
