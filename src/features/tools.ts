import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { InitFeature } from "../commands/init.js";

const OPENCODE_SCHEMA = "https://opencode.ai/config.json";

export const toolsFeature: InitFeature = {
	target: "tools",
	command: null,
	description: "Installing opencode MCP tools",
	async run(cwd) {
		await installTools(cwd);
	},
};

export async function installTools(cwd: string): Promise<void> {
	await upsertOpencodeMcpConfig(join(cwd, ".opencode", "opencode.json"));
}

export async function upsertOpencodeMcpConfig(path: string): Promise<void> {
	const existing = await readOptionalFile(path);
	const config = parseConfig(existing, path);
	const next = withGhostboxMcpTools(config, path);
	const content = `${JSON.stringify(next, null, 2)}\n`;

	if (existing === content) {
		return;
	}

	await mkdir(dirname(path), { recursive: true });
	await writeFile(path, content, "utf8");
}

export function withGhostboxMcpTools(
	config: Record<string, unknown>,
	path = ".opencode/opencode.json",
): Record<string, unknown> {
	const next = { ...config };
	if (next.$schema === undefined) {
		next.$schema = OPENCODE_SCHEMA;
	}

	if (next.mcp !== undefined && !isPlainObject(next.mcp)) {
		throw new Error(
			`Refusing to update ${path}: expected "mcp" to be an object when present.`,
		);
	}

	const mcp = { ...((next.mcp as Record<string, unknown> | undefined) ?? {}) };
	for (const [name, entry] of Object.entries(ghostboxMcpTools())) {
		const existing = mcp[name];
		if (existing !== undefined && !deepEqual(existing, entry)) {
			throw new Error(
				`Refusing to overwrite existing MCP entry "${name}" in ${path}. Remove it if Ghostbox should manage that tool.`,
			);
		}
		mcp[name] = entry;
	}

	next.mcp = mcp;
	return next;
}

export function ghostboxMcpTools(): Record<string, unknown> {
	return {
		playwright: {
			type: "local",
			command: ["npx", "-y", "@playwright/mcp@latest", "--isolated"],
			enabled: true,
		},
		context7: {
			type: "remote",
			url: "https://mcp.context7.com/mcp",
			enabled: true,
		},
	};
}

async function readOptionalFile(path: string): Promise<string | null> {
	try {
		return await readFile(path, "utf8");
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
			throw error;
		}
		return null;
	}
}

function parseConfig(
	content: string | null,
	path: string,
): Record<string, unknown> {
	if (content === null || content.trim() === "") {
		return {};
	}

	let parsed: unknown;
	try {
		parsed = JSON.parse(content);
	} catch (error) {
		throw new Error(
			`Could not parse ${path} as JSON: ${error instanceof Error ? error.message : String(error)}`,
		);
	}

	if (!isPlainObject(parsed)) {
		throw new Error(`Refusing to update ${path}: expected a JSON object.`);
	}

	return parsed;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function deepEqual(left: unknown, right: unknown): boolean {
	return JSON.stringify(left) === JSON.stringify(right);
}
