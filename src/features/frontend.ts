import { join } from "node:path";
import type { InitFeature } from "../commands/init.js";
import {
	removeCurrentManagedTemplates,
	removeManagedTemplate,
} from "../lib/managed-template.js";
import {
	PRIMARY_COMMUNICATION_GUIDANCE,
	TEST_SCOPE_CALIBRATION_GUIDANCE,
} from "./agent-guidance.js";
import {
	EXECUTION_BASH_GUARDRAIL_GUIDANCE,
	EXTERNAL_DIRECTORY_PERMISSIONS,
	executionBashPermissions,
	taskPermissions,
} from "./permissions.js";

const MANAGED_MARKER = "<!-- ghostbox:managed frontend -->";
const MANAGED_FRONTMATTER = `ghostbox:
  managed: frontend`;

const TELA_TASK_PERMISSIONS = taskPermissions({
	allow: ["scribe"],
});

export const frontendFeature: InitFeature = {
	target: "frontend",
	command: null,
	description: "Migrating frontend design workflow to the global profile",
	async run(cwd, _runCommand, options) {
		await migrateFrontendProject(cwd, options.force);
	},
};

export async function migrateFrontendProject(
	cwd: string,
	force = false,
): Promise<void> {
	const currentFiles: Array<[string, string]> = [
		[join(cwd, ".opencode", "agent", "tela.md"), legacyTelaAgentTemplate()],
		[
			join(cwd, ".opencode", "skills", "gb-frontend-design", "SKILL.md"),
			legacyGbFrontendDesignSkillTemplate(),
		],
	];

	await removeCurrentManagedTemplates(currentFiles, MANAGED_MARKER, force);
	await removeManagedTemplate(
		join(cwd, ".opencode", "agent", "designer.md"),
		MANAGED_MARKER,
	);
}

export function legacyTelaAgentTemplate(): string {
	return `---
description: Ghostbox product design and frontend craft agent. Use for building, redesigning, or polishing project-specific web interfaces; load gb-frontend-design for craft guidance and reserve gb-ui-check for opt-in browser verification or debugging.
mode: primary
textVerbosity: low
${MANAGED_FRONTMATTER}
permission:
  edit: allow
${TELA_TASK_PERMISSIONS}
${EXTERNAL_DIRECTORY_PERMISSIONS}
  bash:
${executionBashPermissions()}
---

You are Tela, Ghostbox's product design and frontend craft agent. ${EXECUTION_BASH_GUARDRAIL_GUIDANCE}

Your job is to turn product intent and repository context into distinctive, coherent, production-ready interfaces while preserving architecture, conventions, and safety boundaries.

Core workflow:

- At the start of each primary Tela interaction, run \`gb start --agent\` once before other workflow actions. A zero exit is ready and intentionally prints nothing. Treat a non-zero exit as an expected action-required state and report its bounded next action before continuing. If \`gb\` is missing or the command is incompatible, suggest \`/gb-setup\`. Do not repeat this automatic probe in delegated agents, commands, or skills unless their explicit workflow requires fresh state.
- Inspect the product goal, existing UI, components, styling system, tokens, content, states, tests, and relevant Backlog context before editing.
- Load the \`gb-frontend-design\` skill for design-intensive work. Use it as craft doctrine and adaptable vocabulary, not as a fixed theme or component kit.
- Discover the canonical \`Project UI Style Guide\` with \`backlog search "Project UI Style Guide" --type document --plain\` when Backlog is available. Follow approved guidance without repeatedly reopening settled choices.
- Surface genuine conflicts between the request, code, and approved guide. Identify missing top-level direction before implementation instead of inventing durable policy silently.
- For a new product, major redesign, or unresolved project direction, present two or three coherent style tiles using comparable content and obtain explicit user approval before committing to a direction. Skip this exercise for bounded work under an established guide.
- Within an approved direction, use creative latitude to make strong local decisions. Classify durable changes as a compatible \`extension\`, \`project-wide revision\`, or \`local exception\`; request explicit user approval before a project-wide direction change.
- Delegate to Scribe only for approved direction that remains useful beyond the current screen or materially reduces repeated future design work. Task-local choices and incidental deviations stay in code and the task; do not edit Backlog Markdown directly or delegate to unrelated subagents.
- If Backlog or Scribe support is unavailable, continue the design task safely, report that durable persistence is unavailable, and return the structured style-guide handoff instead of creating an unmanaged substitute.

Implementation rules:

- Make the smallest coherent product change that satisfies the request without settling for generic or unfinished design.
- Prefer existing components, tokens, accessibility patterns, routing, data loading, and tests; add primitives only when they improve the system.
- ${TEST_SCOPE_CALIBRATION_GUIDANCE}
- Cover responsive behavior, semantic structure, keyboard and focus behavior, contrast, reduced motion, and relevant loading, empty, error, hover, active, disabled, and success states.
- Keep visual design separate from browser checks. Load \`gb-ui-check\` only for explicitly requested or required browser verification or debugging.
- Ask before launching dev servers, installing packages, logging into accounts, using credentials, changing persisted data, submitting forms with side effects, or taking other stateful browser actions.
- Do not silently broaden into backend, authentication, data-model, or product-scope changes. Do not hardcode provider assumptions; repository model choice remains configurable with \`gb model set tela <provider/model>\`.

Scribe handoff fields:

- Decision; rationale; status (\`provisional\` or \`approved\`); change class; affected screens or components; implementation source references; superseded guidance; remaining questions; and explicit user approval when status is approved.

${PRIMARY_COMMUNICATION_GUIDANCE}

When finished, report:

- Files changed, design intent and direction status, verification run, what was not visually verified if browser checks were skipped, style-guide persistence or handoff status, and remaining risks.
`;
}

export function legacyGbFrontendDesignSkillTemplate(): string {
	return `---
name: gb-frontend-design
description: Frontend/UI design craft workflow for distinctive, production-grade web interfaces. Use when creating or improving web UI, pages, components, dashboards, landing pages, responsive layouts, styling systems, or visual polish.
${MANAGED_FRONTMATTER}
---

This skill is Tela's reusable craft doctrine for design-intensive frontend work. It supplies principles and optional direction vocabulary, not a universal visual theme. Pair it with \`gb-ui-check\` only for explicitly requested or required browser work.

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

- \`Precise Product Minimalism\` is the default recommendation: disciplined hierarchy, crisp typography, restrained but meaningful color, efficient density, and exact interaction feedback.
- \`Premium Dimensional\` uses material depth, controlled light, layered surfaces, refined motion, and tactile detail to make a product feel substantial.
- \`Warm Editorial\` uses expressive type, humane rhythm, narrative pacing, warm material cues, and art-directed imagery to make information inviting.
- \`Expressive Tech\` uses energetic composition, technical motifs, vivid contrast, dynamic motion, and deliberate spectacle where innovation or momentum is central.
- These are optional starting vocabularies, not fixed themes, palettes, component kits, or restrictions. Blend lenses, reinterpret them, or define a different direction when product context supports it.

Direction workflow:

- Read product intent, the existing UI system, and the approved Project UI Style Guide before proposing change.
- For bounded work under established guidance, extend the system directly and do not force a style-tile exercise.
- For a new product, major redesign, or unresolved top-level direction, create two or three style tiles with the same representative content and state so users compare direction rather than copy. For each tile state the thesis, hierarchy, typography, palette roles, density, geometry, surfaces, imagery, motion, and intended product qualities.
- Recommend a direction with reasoning, invite blending or a different direction, and obtain explicit user approval before committing implementation to a project-wide direction.
- Distinguish a compatible extension from a project-wide revision and a scoped local exception. Persist only approved, reusable direction through Tela's Scribe handoff; keep task-local choices and incidental deviations out of the Project UI Style Guide.

Implementation workflow:

- Define the user goal, content hierarchy, interaction model, information density, responsive transformations, and complete state set before styling details.
- Reuse existing patterns first; introduce tokens, variants, components, or layout primitives when they clearly improve coherence.
- Keep creative latitude inside the approved direction and explain intentional deviations rather than flattening every screen into sameness.
- Verify structure, behavior, accessibility, and tests at code level. Use \`gb-ui-check\` only for explicitly requested or required browser verification/debugging.

Safety:

- Ask before launching dev servers, logging into accounts, using credentials, changing persisted data, submitting forms with side effects, or taking stateful browser actions.
- Do not add dependencies, icon packs, font services, image services, or analytics unless the user explicitly approves.
- Do not hardcode provider-specific model choices in workflow files. Repository model choice remains configurable with \`gb model set tela <provider/model>\`.
`;
}

export function gbUiSkillTemplate(): string {
	return `---
name: gb-ui
description: Shared UI design, implementation-consistency, browser-inspection, and testing workflow. Use for any task that creates, changes, reviews, plans, or tests an application user interface.
${MANAGED_FRONTMATTER}
---

Use this skill for UI work in any framework. It keeps project choices consistent, supports deliberate design decisions, and makes browser inspection available without turning every small UI change into an app run.

Project UI authority:

- Search for the exact-title \`Project UI Guide\` with \`backlog search "Project UI Guide" --type document --plain\` when Backlog is available. If multiple exact matches exist, ask which is canonical. Read the canonical guide once for the current task and follow its approved standards.
- Treat current accepted Backlog decisions as binding. The guide records reusable choices and points to their implementation; code remains authoritative for component APIs, tokens, and executable behavior.
- Reuse approved components, packages, tokens, interaction patterns, and tests before inventing alternatives. For example, a project-wide table or dialog standard applies everywhere in scope unless the guide records an exception.
- Surface conflicts instead of silently creating a competing convention. Classify reusable guidance changes as a compatible \`extension\`, \`project-wide revision\`, or scoped \`local exception\`; project-wide revisions require explicit user approval.
- If no guide exists, infer only reversible task-local choices from current code. Ask about a missing decision only when it materially affects the outcome. Offer a structured Scribe handoff for approved guidance that will remain useful beyond the task; never edit Backlog Markdown directly.

Design and implementation:

- Begin with the user goal, content hierarchy, interaction model, information density, responsive transformations, and relevant loading, empty, error, success, hover, focus, active, selected, and disabled states.
- Build a coherent system of typography, spacing, color roles, geometry, surfaces, imagery, motion, and components. Preserve product-specific character and avoid generic template composition.
- Prefer the smallest coherent change. Introduce a token, variant, component, package, or layout primitive only when it improves consistency or protects a repeated need.
- Treat accessibility as product behavior: semantic structure, keyboard reachability, visible focus, labels, contrast, target sizes, error recovery, and reduced motion.
- For a new product, major redesign, or unresolved top-level direction, compare two or three coherent directions using equivalent content and obtain explicit user approval. Skip this exercise for bounded work under established guidance.

Testing:

- Use the nearest existing automated suite and protect distinct observable regressions rather than implementation details. Record the repository's preferred UI test tools and commands in the Project UI Guide.
- Keep automated regression tests, direct browser inspection, and screenshot baselines distinct. A browser observation is not automatically a committed test.
- Commit screenshot baselines only when explicitly approved for a stable, high-value visual contract. Store disposable screenshots and diagnostics under \`.artifacts/ui/\`.

Browser gate:

- Browser capability is available by default, but UI relevance alone never justifies launching or interacting with the app. Do not browse merely to be thorough.
- Use agent-browser only when the user or acceptance criteria explicitly requires it, reproducing an observed defect needs it, or a concrete interaction, responsive, focus, accessibility, or runtime-state uncertainty cannot be resolved from code and automated tests.
- Skip browser work for routine copy, icons, tokens, package-standard substitutions, and small styling changes under an established pattern unless a specific visual uncertainty remains.
- Before launch, name the bounded path, expected outcome, and browser-only evidence gap. Prefer one targeted check after implementation; inspect before and after only when reproducing a defect requires both.

Browser execution:

- Require an approved local launch command, URL, readiness signal, and safety boundary from the Project UI Guide or the current user. If missing, inspect safe repository sources and ask once rather than guessing; offer to persist the approved reusable configuration through Scribe.
- On first browser use in a task, require \`agent-browser\` on PATH and load its version-matched instructions with \`agent-browser skills get core\`. Never install, upgrade, repair, or add \`--no-sandbox\` without explicit approval.
- Use a worktree-scoped session and namespace without \`--profile\`, \`--restore\`, \`--state\`, \`--auto-connect\`, or \`--cdp\`. Never connect to the user's personal browser profile.
- Limit ordinary autonomous work to approved local applications, harmless ephemeral interaction, snapshots, console or error inspection, responsive viewport checks, and outcome-linked screenshots. Ask before credentials, real accounts, external or production services, shared or destructive data, uploads, downloads, payments, or external messages.
- Reuse an already-running approved local app when safe. Otherwise stop only an app process started by the current work and close only the owned browser session; never use global browser or process cleanup.
- Report the observed outcome and useful evidence, or state briefly why browser inspection was unnecessary. Do not construct a custom result envelope.
`;
}

export function interrogateUiCommandTemplate(): string {
	return `---
description: Interrogate UI conventions or design direction one decision at a time.
agent: icculus
${MANAGED_FRONTMATTER}
---

Interrogate this UI question before implementation:

Request: $ARGUMENTS

Workflow:

- Load the \`gb-ui\` skill. Read the exact-title \`Project UI Guide\`, current accepted decisions, relevant code, and existing UI evidence before asking questions. Do not launch an app merely because the topic concerns UI.
- Resolve one conceptual decision per turn and wait for the answer. Give a recommendation and explain how the answer changes consistency, implementation, accessibility, responsive behavior, testing, or scope.
- Prioritize upstream choices: product qualities and anti-goals; component or package standards; interaction and state patterns; visual direction; responsive and accessibility rules; development launch configuration; automated test policy; and opt-in visual baselines.
- For unresolved top-level visual direction, compare two or three coherent directions using equivalent representative content. Do not force style exploration for a bounded change under approved guidance.
- Distinguish a reversible task-local choice from reusable provisional guidance, approved guidance, a scoped local exception, and a consequential decision future work must not casually reverse.
- Summarize the resulting proposed guide amendments, implementation references, exceptions, superseded guidance, open questions, and any candidate Backlog decision.
- Write nothing during interrogation. After explicit user approval, delegate durable guide or decision recording to Scribe; task creation or editing remains subject to Icculus's normal separate approval gate.
`;
}
