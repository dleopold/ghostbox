import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { InitTarget } from "../commands/init.js";
import { removeManagedBlock } from "../lib/managed-block.js";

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
	if (targets.includes("codegraph")) {
		next = removeManagedBlock(next, "codegraph");
	}
	if (targets.some((target) => RETIRED_OPERATIONAL_TARGETS.has(target))) {
		next = unwrapManagedBlock(next, "project");
	}
	for (const name of RETIRED_OPERATIONAL_BLOCKS) {
		if (targets.includes(name.target)) {
			next = removeAllManagedBlocks(next, name.block);
		}
	}

	if (next !== content) {
		await writeFile(path, next, "utf8");
	}
}

const RETIRED_OPERATIONAL_TARGETS = new Set<InitTarget>([
	"backlog",
	"forbin",
	"scribe",
]);
const RETIRED_OPERATIONAL_BLOCKS: ReadonlyArray<{
	target: InitTarget;
	block: string;
}> = [
	{ target: "backlog", block: "backlog" },
	{ target: "forbin", block: "forbin" },
	{ target: "scribe", block: "scribe" },
	{ target: "scribe", block: "steward" },
];

function unwrapManagedBlock(content: string, name: string): string {
	const start = `<!-- ghostbox:start ${name} -->`;
	const end = `<!-- ghostbox:end ${name} -->`;
	const pattern = new RegExp(
		`${escapeRegExp(start)}([\\s\\S]*?)${escapeRegExp(end)}`,
		"g",
	);
	return content.replace(pattern, "$1");
}

function removeAllManagedBlocks(content: string, name: string): string {
	let next = content;
	while (true) {
		const removed = removeManagedBlock(next, name);
		if (removed === next) {
			return next;
		}
		next = removed;
	}
}

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
