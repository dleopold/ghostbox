import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { InitTarget } from "../commands/init.js";

const OPENCODE_SCHEMA = "https://opencode.ai/config.json";

interface ModelPolicy {
	name: string;
	model: string;
	variant: string;
}

const POLICY_BY_TARGET: Partial<Record<InitTarget, ModelPolicy[]>> = {
	frontend: [{ name: "tela", model: "openai/gpt-5.6-sol", variant: "high" }],
	icculus: [{ name: "icculus", model: "openai/gpt-5.6-sol", variant: "high" }],
	forbin: [
		{ name: "forbin", model: "openai/gpt-5.6-sol", variant: "high" },
		{ name: "gb-builder", model: "openai/gpt-5.6-terra", variant: "medium" },
		{
			name: "gb-commit-pusher",
			model: "openai/gpt-5.6-luna",
			variant: "low",
		},
		{
			name: "gb-committer",
			model: "openai/gpt-5.6-luna",
			variant: "low",
		},
		{
			name: "gb-librarian",
			model: "openai/gpt-5.6-terra",
			variant: "medium",
		},
		{ name: "gb-oracle", model: "openai/gpt-5.6-sol", variant: "high" },
		{
			name: "gb-reviewer",
			model: "openai/gpt-5.6-sol",
			variant: "high",
		},
		{ name: "gb-scout", model: "openai/gpt-5.6-luna", variant: "low" },
		{
			name: "gb-task-runner",
			model: "openai/gpt-5.6-terra",
			variant: "high",
		},
		{
			name: "gb-split-reviser",
			model: "openai/gpt-5.6-terra",
			variant: "high",
		},
		{ name: "gb-tester", model: "openai/gpt-5.6-terra", variant: "medium" },
	],
	scribe: [{ name: "scribe", model: "openai/gpt-5.6-terra", variant: "high" }],
};

export async function applyModelPolicy(
	cwd: string,
	targets: InitTarget[],
	updateExisting = false,
): Promise<boolean> {
	const policies = policiesForTargets(targets);
	if (policies.length === 0) {
		return false;
	}

	const path = join(cwd, ".opencode", "opencode.json");
	const config = await readConfig(path);
	const existingAgents = config.agent;
	if (existingAgents !== undefined && !isPlainObject(existingAgents)) {
		throw new Error(
			`Refusing to update ${path}: expected "agent" to be an object when present.`,
		);
	}
	const agents = { ...(existingAgents ?? {}) };
	let changed = targets.includes("frontend")
		? migrateFrontendAgentPolicy(agents)
		: false;
	if (targets.includes("forbin")) {
		changed = migrateForbinLoopAgentPolicy(agents) || changed;
	}

	for (const policy of policies) {
		const existing = agents[policy.name];
		if (existing !== undefined && !isPlainObject(existing)) {
			throw new Error(
				`Refusing to update ${path}: expected agent "${policy.name}" to be an object when present.`,
			);
		}
		const next = { ...(existing ?? {}) };
		if (updateExisting || next.model === undefined) {
			next.model = policy.model;
			changed ||= next.model !== existing?.model;
		}
		if (updateExisting || next.variant === undefined) {
			next.variant = policy.variant;
			changed ||= next.variant !== existing?.variant;
		}
		if (changedForAgent(existing, next)) {
			agents[policy.name] = next;
		}
	}

	if (!changed) {
		return false;
	}
	config.agent = agents;
	if (config.$schema === undefined) {
		config.$schema = OPENCODE_SCHEMA;
	}
	await mkdir(dirname(path), { recursive: true });
	await writeFile(path, `${JSON.stringify(config, null, "\t")}\n`, "utf8");
	return true;
}

function migrateFrontendAgentPolicy(agents: Record<string, unknown>): boolean {
	const legacy = agents.designer;
	if (!isPlainObject(legacy)) {
		return false;
	}

	const existingTela = agents.tela;
	const legacyIsPolicyOnly = Object.keys(legacy).every(
		(key) => key === "model" || key === "variant",
	);

	if (existingTela === undefined) {
		agents.tela = legacyIsPolicyOnly
			? { ...legacy }
			: {
					...(legacy.model === undefined ? {} : { model: legacy.model }),
					...(legacy.variant === undefined ? {} : { variant: legacy.variant }),
				};
		if (legacyIsPolicyOnly) {
			Reflect.deleteProperty(agents, "designer");
		}
		return true;
	}

	if (legacyIsPolicyOnly) {
		Reflect.deleteProperty(agents, "designer");
		return true;
	}
	return false;
}

// The retired gb-forbin-loop controller is obsolete: primary forbin owns loop
// mode. Conservatively migrate a policy-only legacy entry to forbin when
// forbin lacks those choices, drop it when redundant, and never touch a
// customized legacy entry.
function migrateForbinLoopAgentPolicy(
	agents: Record<string, unknown>,
): boolean {
	const legacy = agents["gb-forbin-loop"];
	if (!isPlainObject(legacy)) {
		return false;
	}
	const legacyIsPolicyOnly = Object.keys(legacy).every(
		(key) => key === "model" || key === "variant",
	);
	if (!legacyIsPolicyOnly) {
		return false;
	}

	const existingForbin = agents.forbin;
	if (existingForbin === undefined) {
		agents.forbin = { ...legacy };
		Reflect.deleteProperty(agents, "gb-forbin-loop");
		return true;
	}
	if (!isPlainObject(existingForbin)) {
		return false;
	}

	const next = { ...existingForbin };
	if (next.model === undefined && legacy.model !== undefined) {
		next.model = legacy.model;
	}
	if (next.variant === undefined && legacy.variant !== undefined) {
		next.variant = legacy.variant;
	}
	agents.forbin = next;
	Reflect.deleteProperty(agents, "gb-forbin-loop");
	return true;
}

function policiesForTargets(targets: InitTarget[]): ModelPolicy[] {
	return targets.flatMap((target) => POLICY_BY_TARGET[target] ?? []);
}

async function readConfig(path: string): Promise<Record<string, unknown>> {
	let content: string;
	try {
		content = await readFile(path, "utf8");
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") {
			return {};
		}
		throw error;
	}
	if (content.trim() === "") {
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

function changedForAgent(
	existing: Record<string, unknown> | undefined,
	next: Record<string, unknown>,
): boolean {
	return (
		existing === undefined ||
		existing.model !== next.model ||
		existing.variant !== next.variant
	);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
