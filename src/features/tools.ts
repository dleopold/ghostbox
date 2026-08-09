import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { InitFeature } from "../commands/init.js";
import {
	isManagedTemplate,
	removeManagedTemplate,
	writeManagedTemplate,
} from "../lib/managed-template.js";

const OPENCODE_SCHEMA = "https://opencode.ai/config.json";
const TOOLS_MANAGED_MARKER = "<!-- ghostbox:managed tools -->";
export const GB_LOOP_RUNTIME_MANAGED_MARKER = TOOLS_MANAGED_MARKER;
const MODEL_ROUTER_MANAGED_MARKER = "<!-- ghostbox:managed model-router -->";
const RETIRED_MODEL_ROUTER_TOOLS = [
	"gb_models_list",
	"gb_model_set_session",
	"gb_model_clear_session",
];

export const toolsFeature: InitFeature = {
	target: "tools",
	command: null,
	description: "Installing OpenCode tools",
	async run(cwd) {
		await installTools(cwd);
	},
};

export async function installTools(cwd: string): Promise<void> {
	await retireUnsupportedModelRouter(cwd);
	await upsertOpencodeMcpConfig(join(cwd, ".opencode", "opencode.json"));
	await writeManagedTemplate(
		join(cwd, ".opencode", "tools", "gb_loop_runtime.ts"),
		gbLoopRuntimeToolTemplate(),
		GB_LOOP_RUNTIME_MANAGED_MARKER,
	);
}

export function gbLoopRuntimeToolTemplate(): string {
	return `// ${GB_LOOP_RUNTIME_MANAGED_MARKER}
import { tool } from "@opencode-ai/plugin";

const SERVER_URL_ENV = "GB_OPENCODE_SERVER_URL";

export function resolveRuntimeContext(
	sessionID: string | undefined,
	serverBaseUrl: string | undefined,
) {
	const currentSessionID = sessionID?.trim();
	if (!currentSessionID) {
		throw new Error("OpenCode did not provide the active session ID.");
	}

	const configuredUrl = serverBaseUrl?.trim();
	if (!configuredUrl) {
		throw new Error(
			\`\${SERVER_URL_ENV} is required for production-v2 loop execution.\`,
		);
	}

	let url: URL;
	try {
		url = new URL(configuredUrl);
	} catch {
		throw new Error(
			\`\${SERVER_URL_ENV} must be a valid credential-free HTTP(S) URL.\`,
		);
	}
	if (
		!["http:", "https:"].includes(url.protocol) ||
		url.username !== "" ||
		url.password !== "" ||
		url.search !== "" ||
		url.hash !== ""
	) {
		throw new Error(
			\`\${SERVER_URL_ENV} must be a valid credential-free HTTP(S) URL without query parameters or fragments.\`,
		);
	}

	return {
		version: 1 as const,
		serverBaseUrl: configuredUrl,
		parentSessionId: currentSessionID,
	};
}

export default tool({
	description:
		"Return the trusted active OpenCode session identity and configured credential-free production-v2 server URL.",
	args: {},
	async execute(_args, context) {
		return JSON.stringify(
			resolveRuntimeContext(
				context.sessionID,
				process.env[SERVER_URL_ENV],
			),
		);
	},
});
`;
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
	const next = withStandardAgentTaskPolicy(
		removeRetiredModelRouterToolPermissions(withGhostboxMcpTools(config, path)),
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
