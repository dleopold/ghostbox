import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { InitFeature } from "../commands/init.js";
import { writeManagedTemplate } from "../lib/managed-template.js";
import {
	MODEL_ROUTER_MANAGED_MARKER,
	modelRouterPluginTemplate,
} from "./model-router.js";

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
	await writeManagedTemplate(
		join(cwd, ".opencode", "plugin", "gb-model-router.ts"),
		modelRouterPluginTemplate(),
		MODEL_ROUTER_MANAGED_MARKER,
	);
}

export async function upsertOpencodeMcpConfig(path: string): Promise<void> {
	const existing = await readOptionalFile(path);
	const config = parseConfig(existing, path);
	const next = withStandardAgentTaskPolicy(
		withGhostboxMcpTools(config, path),
		path,
	);
	const content = `${JSON.stringify(next, null, "\t")}\n`;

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

	const existingMcp = {
		...((next.mcp as Record<string, unknown> | undefined) ?? {}),
	};
	const mcp = isLegacyGhostboxPlaywrightMcp(existingMcp.playwright)
		? Object.fromEntries(
				Object.entries(existingMcp).filter(([name]) => name !== "playwright"),
			)
		: existingMcp;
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
		context7: {
			type: "remote",
			url: "https://mcp.context7.com/mcp",
			enabled: true,
		},
	};
}

function isLegacyGhostboxPlaywrightMcp(value: unknown): boolean {
	if (!isPlainObject(value)) {
		return false;
	}

	return (
		Object.keys(value).length === 3 &&
		value.type === "local" &&
		value.enabled === true &&
		Array.isArray(value.command) &&
		deepEqual(value.command, [
			"npx",
			"-y",
			"@playwright/mcp@latest",
			"--isolated",
		])
	);
}

export function withStandardAgentTaskPolicy(
	config: Record<string, unknown>,
	path = ".opencode/opencode.json",
): Record<string, unknown> {
	const next = { ...config };
	if (next.agent !== undefined && !isPlainObject(next.agent)) {
		throw new Error(
			`Refusing to update ${path}: expected "agent" to be an object when present.`,
		);
	}

	const agent = {
		...((next.agent as Record<string, unknown> | undefined) ?? {}),
	};
	for (const name of ["build", "plan"]) {
		agent[name] = withAgentTaskPolicy(agent[name], name, path);
	}
	next.agent = agent;
	return next;
}

export function standardAgentTaskPolicy(): Record<string, string> {
	return {
		"*": "allow",
		"gb-*": "deny",
		scribe: "deny",
		forbin: "deny",
		icculus: "deny",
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

function withAgentTaskPolicy(
	value: unknown,
	name: string,
	path: string,
): Record<string, unknown> {
	if (value !== undefined && !isPlainObject(value)) {
		throw new Error(
			`Refusing to update ${path}: expected agent "${name}" to be an object when present.`,
		);
	}

	const agent = { ...((value as Record<string, unknown> | undefined) ?? {}) };
	if (agent.permission !== undefined && !isPlainObject(agent.permission)) {
		throw new Error(
			`Refusing to update ${path}: expected agent "${name}" permission to be an object when present.`,
		);
	}

	const permission = {
		...((agent.permission as Record<string, unknown> | undefined) ?? {}),
	};
	if (permission.task !== undefined && !isPlainObject(permission.task)) {
		throw new Error(
			`Refusing to update ${path}: expected agent "${name}" permission.task to be an object when present.`,
		);
	}

	const policy = standardAgentTaskPolicy();
	const existingTask =
		(permission.task as Record<string, unknown> | undefined) ?? {};
	for (const [rule, action] of Object.entries(policy)) {
		if (existingTask[rule] !== undefined && existingTask[rule] !== action) {
			throw new Error(
				`Refusing to overwrite existing task permission "${rule}" for agent "${name}" in ${path}. Remove it if Ghostbox should manage standard-agent task routing.`,
			);
		}
	}

	const unmanagedTaskRules = Object.fromEntries(
		Object.entries(existingTask).filter(
			([rule, action]) =>
				!(rule in policy) && !(rule === "gb-steward" && action === "ask"),
		),
	);
	permission.task = { ...unmanagedTaskRules, ...policy };
	agent.permission = permission;
	return agent;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function deepEqual(left: unknown, right: unknown): boolean {
	return JSON.stringify(left) === JSON.stringify(right);
}
