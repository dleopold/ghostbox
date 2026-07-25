import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { InitFeature } from "../commands/init.js";
import { writeManagedTemplate } from "../lib/managed-template.js";
import {
	MODEL_ROUTER_MANAGED_MARKER,
	modelRouterPluginTemplate,
} from "./model-router.js";

const OPENCODE_SCHEMA = "https://opencode.ai/config.json";
const TOOLS_MANAGED_MARKER = "<!-- ghostbox:managed tools -->";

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
	await writeManagedTemplate(
		join(cwd, ".opencode", "command", "gb-models.md"),
		gbModelsCommandTemplate(),
		TOOLS_MANAGED_MARKER,
	);
}

export function gbModelsCommandTemplate(): string {
	return `---
description: Inspect and edit temporary live model overrides for agents and subagents.
ghostbox:
  managed: tools
---

Manage temporary model overrides for this OpenCode process conversationally.

Workflow:

1. Call \`gb_models_list\` before asking what to change. If the tool is missing or denied, explain that the active \`gb-model-router\` plugin is unavailable, suggest running \`gb init tools\` and restarting OpenCode, and do not claim or attempt a change. If the call instead reports that provider metadata could not be loaded, show that error, suggest retrying, and do not claim or attempt a change.
2. Render the returned agents as a readable Markdown table with exactly these columns: Agent, Configured model, Observed model, Temporary override. Use \`—\` for missing values. Do not omit known agents or subagents.
3. After every table, state: temporary overrides affect future matching requests in the current OpenCode process, are shared by all conversations in that process, disappear when the process exits, and do not change \`.opencode/opencode.json\` or managed agent files. Persistent settings belong to \`gb model\` and require an OpenCode restart.
4. Offer Set override, Clear override, and Done. Prefer the native \`question\` tool for choices when it is available. If interactive questions are unavailable, denied, or fail, ask the same single question in normal conversational text and wait for the user's reply. Treat Done, cancel, or an equivalent reply as a safe exit without a mutation tool call.
5. For Set override, ask for one agent from the displayed table and one exact \`provider/model\` value. If the requested agent is not in the table, identify it as unknown, show the valid agent names, and do not call the set tool. Use returned provider metadata for model choices when available. If metadata is unavailable or empty, say validation choices are unavailable, allow an exact custom \`provider/model\`, and explain that \`gb_model_set_session\` remains authoritative. Call \`gb_model_set_session\` only after both values are confirmed.
6. For Clear override, ask which agent's current temporary override to clear, then call \`gb_model_clear_session\`. If that agent is unknown or has no temporary override in the table, explain the issue and do not call the clear tool. Never edit persistent config or an agent file to set or clear an override.
7. Report success only when the set or clear tool explicitly succeeds. For an unknown provider, unknown model, unknown agent, missing tool, denied call, or failed application, quote the actionable error, preserve the prior displayed state, and offer retry or cancel without claiming success.
8. After every successful set or clear, immediately call \`gb_models_list\` again, render the refreshed table and scope statement, then offer Set override, Clear override, and Done again. Continue until the user finishes; do not require rerunning \`/gb-models\`.

Do not manage model variants in this workflow.
`;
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
