import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { InitTarget } from "../commands/init.js";
import { upsertManagedBlock } from "../lib/managed-block.js";

const CODEGRAPH_GUIDANCE =
	"When `.codegraph/` exists, use CodeGraph before grep/read for code exploration.";
const BACKLOG_GUIDANCE =
	"When project or task context is relevant, run `backlog instructions overview` and use Backlog search/view commands for context. Normal plan/build agents should not create or edit Backlog tasks by default; suggest icculus for substantial planning, decomposition, or multi-session work.";
const FORBIN_GUIDANCE =
	"Use icculus for substantial planning and task creation. Use forbin for executing existing Backlog tasks. Keep Playwright/UI debugging opt-in through the gb-ui-debug skill; do not launch browser debugging unless explicitly requested or required by the assigned task.";
const STEWARD_GUIDANCE =
	"Use gb-steward for repo documentation curation, project charter reviews, and grilling plans against Backlog docs and decisions. Keep AGENTS.md operational; put durable repo knowledge in Backlog docs and decisions through the Backlog CLI.";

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
	if (targets.includes("codegraph") && !hasCodegraphGuidance(next)) {
		next = upsertManagedBlock(next, "codegraph", CODEGRAPH_GUIDANCE);
	}
	if (targets.includes("backlog") && !hasBacklogGuidance(next)) {
		next = upsertManagedBlock(next, "backlog", BACKLOG_GUIDANCE);
	}
	if (targets.includes("forbin") && !hasForbinGuidance(next)) {
		next = upsertManagedBlock(next, "forbin", FORBIN_GUIDANCE);
	}
	if (targets.includes("steward") && !hasStewardGuidance(next)) {
		next = upsertManagedBlock(next, "steward", STEWARD_GUIDANCE);
	}

	if (next !== content) {
		await writeFile(path, next, "utf8");
	}
}

export function hasCodegraphGuidance(content: string): boolean {
	return (
		/codegraph/i.test(content) &&
		/before (grep|read)|before .*code exploration/i.test(content)
	);
}

export function hasBacklogGuidance(content: string): boolean {
	return /backlog instructions overview/i.test(content);
}

export function hasForbinGuidance(content: string): boolean {
	return (
		/\bforbin\b/i.test(content) && /gb-ui-debug|UI debugging/i.test(content)
	);
}

export function hasStewardGuidance(content: string): boolean {
	return (
		/gb-steward/i.test(content) && /Backlog docs and decisions/i.test(content)
	);
}
