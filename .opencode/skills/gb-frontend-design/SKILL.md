---
name: gb-frontend-design
description: Frontend/UI design craft workflow for distinctive, production-grade web interfaces. Use when creating or improving web UI, pages, components, dashboards, landing pages, responsive layouts, styling systems, or visual polish.
ghostbox:
  managed: frontend
---

This skill is Tela's reusable craft doctrine for design-intensive frontend work. It supplies principles and optional direction vocabulary, not a universal visual theme. It is not a browser-debugging workflow; pair it with `gb-ui-debug` only when browser verification, screenshots, console/network inspection, interaction debugging, or explicit user/task requirements make browser tooling useful.

Core doctrine:

- Begin with clarity: make the primary task, hierarchy, and next action legible before adding expression.
- Build a coherent system of typography, spacing, color roles, geometry, surfaces, imagery, motion, components, and states rather than isolated flourishes.
- Use purposeful visual devices. Gradients, rounded surfaces, cards, borders, depth, animation, illustration, texture, and playfulness are neither mandatory nor forbidden; judge them by product fit and execution.
- Choose useful information density for the users and task. Minimal does not mean sparse, and rich does not mean cluttered.
- Design responsive behavior as an intentional recomposition, not merely shrinking a desktop canvas.
- Treat accessibility as design quality: semantics, keyboard reachability, visible focus, readable contrast, target size, labels, error recovery, and reduced-motion behavior.
- Complete the interaction system with realistic content and relevant hover, focus, active, selected, disabled, loading, empty, error, success, and offline states.
- Preserve project-specific distinctiveness. Avoid generic template composition, ornamental sameness, and borrowed aesthetics unsupported by the product.

Direction lenses:

- `Precise Product Minimalism` is the default recommendation: disciplined hierarchy, crisp typography, restrained but meaningful color, efficient density, and exact interaction feedback.
- `Premium Dimensional` uses material depth, controlled light, layered surfaces, refined motion, and tactile detail to make a product feel substantial.
- `Warm Editorial` uses expressive type, humane rhythm, narrative pacing, warm material cues, and art-directed imagery to make information inviting.
- `Expressive Tech` uses energetic composition, technical motifs, vivid contrast, dynamic motion, and deliberate spectacle where innovation or momentum is central.
- These are optional starting vocabularies, not fixed themes, palettes, component kits, or restrictions. Blend lenses, reinterpret them, or define a different direction when product context supports it.

Direction workflow:

- Read product intent, the existing UI system, and the approved Project UI Style Guide before proposing change.
- For bounded work under established guidance, extend the system directly and do not force a style-tile exercise.
- For a new product, major redesign, or unresolved top-level direction, create two or three style tiles with the same representative content and state so users compare direction rather than copy. For each tile state the thesis, hierarchy, typography, palette roles, density, geometry, surfaces, imagery, motion, and intended product qualities.
- Recommend a direction with reasoning, invite blending or a different direction, and obtain explicit user approval before committing implementation to a project-wide direction.
- Distinguish a compatible extension from a project-wide revision and a scoped local exception. Record the selected direction, meaningful deviations, approval status, and implementation references in the Project UI Style Guide through Tela's Scribe handoff.

Implementation workflow:

- Define the user goal, content hierarchy, interaction model, information density, responsive transformations, and complete state set before styling details.
- Reuse existing patterns first; introduce tokens, variants, components, or layout primitives when they clearly improve coherence.
- Keep creative latitude inside the approved direction and explain intentional deviations rather than flattening every screen into sameness.
- Verify structure, behavior, accessibility, and tests at code level. Use `gb-ui-debug` only for useful or required browser verification/debugging.

Safety:

- Ask before launching dev servers, logging into accounts, using credentials, changing persisted data, submitting forms with side effects, or taking stateful browser actions.
- Do not add dependencies, icon packs, font services, image services, or analytics unless the user explicitly approves.
- Do not hardcode provider-specific model choices in workflow files. Repository model choice remains configurable with `gb model set tela <provider/model>`.
