import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { InitFeature } from "../commands/init.js";
import {
	isManagedTemplate,
	removeManagedTemplate,
} from "../lib/managed-template.js";

const OPENCODE_SCHEMA = "https://opencode.ai/config.json";
const TOOLS_MANAGED_MARKER = "<!-- ghostbox:managed tools -->";
const MODEL_ROUTER_MANAGED_MARKER = "<!-- ghostbox:managed model-router -->";
const RETIRED_MODEL_ROUTER_TOOLS = [
	"gb_models_list",
	"gb_model_set_session",
	"gb_model_clear_session",
];

export const toolsFeature: InitFeature = {
	target: "tools",
	command: null,
	description: "Initializing repository OpenCode tools",
	async run(cwd, _runCommand, options) {
		await installTools(cwd, options.force);
	},
};

export async function installTools(cwd: string, _force = false): Promise<void> {
	const runtimeToolPath = join(cwd, ".opencode", "tools", "gb_loop_runtime.ts");
	await retireUnsupportedModelRouter(cwd);
	await upsertOpencodeMcpConfig(join(cwd, ".opencode", "opencode.json"));
	await removeManagedTemplate(runtimeToolPath, TOOLS_MANAGED_MARKER);
}

async function retireUnsupportedModelRouter(cwd: string): Promise<void> {
	const retired = [
		{
			path: join(cwd, ".opencode", "plugin", "gb-model-router.ts"),
			marker: MODEL_ROUTER_MANAGED_MARKER,
		},
		{
			path: join(cwd, ".opencode", "command", "gb-models.md"),
			marker: TOOLS_MANAGED_MARKER,
		},
	];

	for (const artifact of retired) {
		const content = await readOptionalFile(artifact.path);
		if (content !== null && !isManagedTemplate(content, artifact.marker)) {
			throw new Error(
				`Refusing to remove unmanaged retired model-router artifact: ${artifact.path}. Remove it manually if it is no longer needed.`,
			);
		}
	}

	for (const artifact of retired) {
		await removeManagedTemplate(artifact.path, artifact.marker);
	}
}

export async function upsertOpencodeMcpConfig(path: string): Promise<void> {
	const existing = await readOptionalFile(path);
	const config = parseConfig(existing, path);
	const next = removeStandardAgentTaskPolicy(
		removeRetiredModelRouterToolPermissions(withGhostboxMcpTools(config, path)),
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

export function removeRetiredModelRouterToolPermissions(
	config: Record<string, unknown>,
): Record<string, unknown> {
	if (config.agent === undefined) return { ...config };
	if (!isPlainObject(config.agent)) {
		throw new Error(
			'Refusing to update .opencode/opencode.json: expected "agent" to be an object when present.',
		);
	}

	const agent = Object.fromEntries(
		Object.entries(config.agent).map(([name, value]) => {
			if (!isPlainObject(value)) return [name, value];
			if (value.tools === undefined || !isPlainObject(value.tools)) {
				return [name, value];
			}
			const tools = Object.fromEntries(
				Object.entries(value.tools).filter(
					([tool, enabled]) =>
						!RETIRED_MODEL_ROUTER_TOOLS.includes(tool) || enabled !== true,
				),
			);
			if (Object.keys(tools).length === Object.keys(value.tools).length) {
				return [name, value];
			}
			const { tools: _, ...withoutTools } = value;
			return [
				name,
				Object.keys(tools).length === 0
					? withoutTools
					: { ...withoutTools, tools },
			];
		}),
	);
	return { ...config, agent };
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

export function standardAgentTaskPolicy(): Record<string, string> {
	return {
		"*": "allow",
		"gb-*": "deny",
		scribe: "deny",
		forbin: "deny",
		icculus: "deny",
	};
}

export function removeStandardAgentTaskPolicy(
	config: Record<string, unknown>,
): Record<string, unknown> {
	if (!isPlainObject(config.agent)) {
		return { ...config };
	}

	const agent = { ...config.agent };
	for (const name of ["build", "plan"]) {
		const value = agent[name];
		if (!isPlainObject(value) || !isPlainObject(value.permission)) continue;
		const permission = { ...value.permission };
		if (!isPlainObject(permission.task)) continue;
		const existingTask = permission.task;

		const policy = standardAgentTaskPolicy();
		if (
			!Object.entries(policy).every(
				([rule, action]) => existingTask[rule] === action,
			)
		) {
			continue;
		}

		const task = Object.fromEntries(
			Object.entries(existingTask).filter(([rule]) => !(rule in policy)),
		);
		if (Object.keys(task).length === 0)
			Reflect.deleteProperty(permission, "task");
		else permission.task = task;

		const nextAgent = { ...value };
		if (Object.keys(permission).length === 0)
			Reflect.deleteProperty(nextAgent, "permission");
		else nextAgent.permission = permission;

		if (Object.keys(nextAgent).length === 0)
			Reflect.deleteProperty(agent, name);
		else agent[name] = nextAgent;
	}

	const next = { ...config };
	if (Object.keys(agent).length === 0) Reflect.deleteProperty(next, "agent");
	else next.agent = agent;
	return next;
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
