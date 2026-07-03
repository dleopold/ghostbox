import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { InitTarget } from "../commands/init.js";
import {
	removeManagedBlock,
	upsertManagedBlock,
} from "../lib/managed-block.js";

const CODEGRAPH_GUIDANCE = `For code exploration, try \`codegraph explore "..."\` before grep/read. Do not rely on file discovery of \`.codegraph/\` because hidden or ignored directories may be missed. If \`codegraph\` is unavailable or fails, say so, ask whether to install or initialize it, and only then fall back to normal file exploration.

Use CodeGraph as the first-pass map for code symbols, source, call paths, and impact. Treat source blocks it returns as primary evidence, but not as the only evidence source for the whole repository.

Supplement CodeGraph with normal file search/read tools when behavior may be driven by config, docs, tests, generated or ignored files, migrations, scripts, Docker/Terraform, package metadata, exact strings, globs, templates, prompts, or other non-symbol/text-based assets.

If CodeGraph results omit expected files, conflict with visible source, or appear stale, run \`codegraph sync .\`. For a full rebuild, use \`codegraph index .\`; only use \`codegraph index --force\` when intentionally bypassing the home/root safety guard.`;
const BACKLOG_GUIDANCE = `When project or task context is relevant, use Backlog as read-only context before editing:

- Run \`backlog instructions overview\` when the request mentions tasks, plans, repo docs, decisions, architecture, workflows, or prior project context.
- Search durable context with \`backlog search "<topic>" --plain\`, \`backlog search "<topic>" --type document --plain\`, and \`backlog search "<topic>" --type decision --plain\`.
- List or read docs with \`backlog doc list --plain\` and \`backlog doc view <doc-id>\`.
- Read explicit tasks with \`backlog task view <task-id> --plain\`.
- Run Backlog commands directly with \`backlog ...\`; do not prefix them with environment assignments such as \`TERM=dumb\`, wrappers, or chained shell commands.
- If the \`backlog\` CLI is unavailable but \`.backlog/\` exists, say the CLI is recommended, ask whether to install it when writes are needed, and read committed context directly from \`.backlog/docs/\` and \`.backlog/decisions/\`; read \`.backlog/tasks/\` only when task history is relevant.
- Never modify \`.backlog/**/*.md\` directly; Backlog writes must go through the CLI.
- Do not create or edit Backlog tasks, docs, or decisions in normal plan/build flow unless the user explicitly asks; use icculus for task planning and Scribe for repo docs/decisions.
- Treat Scribe dry-run output, including \`/map-repo dry run\`, as advisory only; do not convert it into Backlog tasks, docs, or implementation unless the user explicitly approves that next step.
- If Backlog docs conflict with code, treat code as current, mention the stale doc risk, and suggest Scribe if durable docs should be updated.`;
const FORBIN_GUIDANCE =
	"Use icculus for substantial planning and task creation. Use forbin for executing existing Backlog tasks. Normal/main Forbin execution is single-task: finish one task, report its terminal state, and stop unless the user explicitly requests another task or /forbin-loop. Use /forbin-loop only for explicit multi-task queues; it runs dependency-aware serial execution with fresh per-task workers, downstream skip propagation, and review=auto|ask|off|always policy. Use gb-reviewer for read-only task-aware or standalone code review when explicitly requested or risk-triggered by Forbin policy. Forbin may parallelize read-only research and only run implementation workers in explicit parallel-safe waves with non-overlapping ownership and final fan-in verification. Keep Playwright/UI debugging opt-in through the gb-ui-debug skill; do not launch browser debugging unless explicitly requested or required by the assigned task.";
const SCRIBE_GUIDANCE =
	"Use Scribe for repo documentation curation and project charter reviews. Keep AGENTS.md operational; put durable repo knowledge in Backlog docs and decisions through the Backlog CLI.";

export async function ensureAgentGuidance(
	cwd: string,
	targets: InitTarget[],
): Promise<void> {
	const path = join(cwd, "AGENTS.md");
	let content = "";
	try {
		content = await readFile(path, "utf8");
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
			throw error;
		}
	}

	let next = content;
	if (targets.includes("backlog")) {
		next = removeDefaultBacklogGuidelines(next);
	}
	if (
		targets.includes("codegraph") &&
		(hasManagedBlock(next, "codegraph") || !hasCodegraphGuidance(next))
	) {
		next = upsertManagedBlock(next, "codegraph", CODEGRAPH_GUIDANCE);
	}
	if (
		targets.includes("backlog") &&
		(hasManagedBlock(next, "backlog") || !hasBacklogGuidance(next))
	) {
		next = upsertManagedBlock(next, "backlog", BACKLOG_GUIDANCE);
	}
	if (
		targets.includes("forbin") &&
		(hasManagedBlock(next, "forbin") || !hasForbinGuidance(next))
	) {
		next = upsertManagedBlock(next, "forbin", FORBIN_GUIDANCE);
	}
	if (
		targets.includes("scribe") &&
		(hasManagedBlock(next, "scribe") ||
			hasManagedBlock(next, "steward") ||
			!hasScribeGuidance(next))
	) {
		next = removeManagedBlock(next, "steward");
		next = upsertManagedBlock(next, "scribe", SCRIBE_GUIDANCE);
	}

	if (next !== content) {
		await writeFile(path, next, "utf8");
	}
}

export function hasCodegraphGuidance(content: string): boolean {
	return (
		/codegraph/i.test(content) &&
		/codegraph explore/i.test(content) &&
		/do not rely on file discovery of `.codegraph\/`/i.test(content) &&
		/Supplement CodeGraph with normal file search\/read tools/i.test(content)
	);
}

export function hasBacklogGuidance(content: string): boolean {
	return (
		/ghostbox:start backlog/.test(content) ||
		(/backlog search "<topic>" --plain/.test(content) &&
			/backlog doc list --plain/.test(content))
	);
}

export function hasForbinGuidance(content: string): boolean {
	return (
		/\bforbin\b/i.test(content) && /gb-ui-debug|UI debugging/i.test(content)
	);
}

export function hasScribeGuidance(content: string): boolean {
	return (
		/\bScribe\b/i.test(content) && /Backlog docs and decisions/i.test(content)
	);
}

function hasManagedBlock(content: string, name: string): boolean {
	return new RegExp(`<!-- ghostbox:start ${name} -->`).test(content);
}

export function removeDefaultBacklogGuidelines(content: string): string {
	return content.replace(
		/\n?<!-- BACKLOG\.MD GUIDELINES START -->[\s\S]*?<!-- BACKLOG\.MD GUIDELINES END -->\n?/,
		content.startsWith("<!-- BACKLOG.MD GUIDELINES START -->") ? "" : "\n",
	);
}
