---
name: gb-frontend-design
description: Frontend/UI design craft workflow for distinctive, production-grade web interfaces. Use when creating or improving web UI, pages, components, dashboards, landing pages, responsive layouts, styling systems, or visual polish.
ghostbox:
  managed: frontend
---

This skill guides design-intensive frontend work. It is not a browser-debugging workflow; pair it with `gb-ui-debug` only when browser verification, screenshots, console/network inspection, interaction debugging, or explicit user/task requirements make browser tooling useful.

Design bar:

- Aim for a specific visual point of view that fits the product and repository, not a generic template look.
- Use hierarchy, spacing, rhythm, contrast, typography, color, motion, and information density deliberately.
- Prefer cohesive systems: reusable tokens, components, variants, and states over one-off styling.
- Make interfaces feel complete: hover/focus/active states, loading/empty/error states, responsive behavior, and realistic content matter.
- Keep accessibility and usability inseparable from aesthetics.

Workflow:

- Read the existing UI before inventing a direction: framework, component library, CSS strategy, tokens, layout conventions, routes, fixtures, and tests.
- Identify the primary user goal, page density, content hierarchy, and interaction model.
- Sketch the change in terms of layout, components, visual language, state coverage, and responsive behavior before editing.
- Implement with existing patterns first; introduce new styling primitives only when they clearly improve consistency.
- Verify with code-level checks where possible. Use `gb-ui-debug` for visual/browser verification only when useful or required.

Safety:

- Ask before launching dev servers, logging into accounts, using credentials, changing persisted data, submitting forms with side effects, or taking stateful browser actions.
- Do not add dependencies, icon packs, font services, image services, or analytics unless the user explicitly approves.
- Do not hardcode provider-specific model choices in workflow files. If users want a stronger design model, they can run `gb model set designer <provider/model>`.
