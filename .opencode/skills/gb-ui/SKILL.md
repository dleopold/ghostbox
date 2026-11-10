---
name: GB UI
description: Shared UI design, implementation-consistency, browser-inspection, and testing guidance. Use for work that creates, changes, plans, reviews, or tests an application interface.
---

Use this skill for UI work in any framework. Keep project conventions consistent and make browser inspection available without turning every UI change into an app run.

## Project authority

- Read `docs/ui-guide.md` when it exists. Code remains authoritative for component APIs, tokens, and executable behavior.
- Reuse established components, packages, tokens, interactions, and tests before inventing alternatives. Surface conflicts rather than creating a competing convention silently.
- If no guide exists, infer only reversible task-local choices from current code. Ask about a missing decision only when it materially affects the result.
- Update reusable UI guidance only when the user requests it or has explicitly approved the direction. Classify it as a compatible extension, project-wide revision, or scoped local exception; project-wide revisions require approval. When work relies on a recurring convention that the guide lacks and code does not make obvious, propose a concise addition in your result rather than writing it.

## Design and implementation

- Start with the user goal, content hierarchy, interaction model, information density, responsive transformations, and relevant loading, empty, error, success, hover, focus, active, selected, and disabled states.
- Build a coherent system of typography, spacing, color roles, geometry, surfaces, imagery, motion, and components. Preserve product-specific character and avoid generic template composition.
- Prefer the smallest coherent change. Add a token, variant, component, dependency, or layout primitive only when it improves consistency or protects a repeated need.
- Treat accessibility as product behavior: semantic structure, keyboard reachability, visible focus, labels, contrast, target sizes, error recovery, and reduced motion.
- For a new product, major redesign, or unresolved top-level direction, compare two or three coherent directions using equivalent content and obtain user approval. Skip this for bounded work under established guidance.

## Testing

- Use the nearest existing automated suite and protect observable regressions rather than implementation details.
- Keep automated tests, direct browser inspection, and screenshot baselines distinct. Browser observations are not automatically committed tests.
- Commit screenshot baselines only with explicit approval for a stable, high-value visual contract. Store disposable evidence under `.artifacts/ui/`.

## Browser gate

- UI relevance and general thoroughness do not justify launching or interacting with an app.
- Use browser tooling only for an explicit requirement, defect reproduction, or a concrete interaction, responsive, focus, accessibility, or runtime-state uncertainty that code and automated tests cannot resolve.
- Before launch, name the bounded path, expected outcome, and browser-only evidence gap. Require an approved local launch command, URL, readiness signal, and safety boundary from `docs/ui-guide.md`, repository sources, or the user.
- Load the installed browser tool's current instructions. Use an isolated, non-persistent session and never connect to a personal browser profile.
- Ask before installation or repair, disabling sandbox protections, credentials, real accounts, external or production services, shared or destructive data, uploads, downloads, payments, or external messages.
- Close only sessions and processes started by the current work. Report the observed outcome and useful evidence, or briefly state why browser inspection was unnecessary.
