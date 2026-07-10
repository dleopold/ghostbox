import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

const OPENCODE_SCHEMA = "https://opencode.ai/config.json";

export type ModelRowKind = "default" | "small" | "agent";

export interface ModelRow {
	name: string;
	kind: ModelRowKind;
	model: string | null;
}

export interface ModelTableRow extends ModelRow {
	mode: string;
	source: "config" | "agent-file" | "system";
}

export interface EffectiveModelTableRow extends ModelTableRow {
	overrideModel: string | null;
	effectiveModel: string | null;
	variant: string | null;
	effectiveVariant: string | null;
	effectiveSource: "repository" | "agent-file" | "global" | "unset";
}

export interface ModelChange {
	name: string;
	kind: ModelRowKind;
	model: string | null;
}

export interface ModelCommandResult {
	message: string;
	restartRequired: boolean;
}

export async function listModelRows(cwd: string): Promise<ModelRow[]> {
	const { config } = await readOpencodeConfig(cwd);
	return deriveModelRows(config);
}

export async function listModelTableRows(
	cwd: string,
): Promise<EffectiveModelTableRow[]> {
	const { config } = await readOpencodeConfig(cwd);
	const global = await readOpencodeConfigPath(
		join(
			process.env.XDG_CONFIG_HOME ?? join(homedir(), ".config"),
			"opencode",
			"opencode.json",
		),
	);
	return deriveEffectiveModelTableRows(
		global.config,
		config,
		await readAgentFileRows(cwd),
	);
}

export async function applyModelChanges(
	cwd: string,
	changes: ModelChange[],
): Promise<ModelCommandResult> {
	for (const change of changes) {
		if (change.model !== null) assertModelRef(change.model);
	}
	const loaded = await readOpencodeConfig(cwd);
	const config = cloneConfig(loaded.config);
	ensureSchema(config);

	const agentChanges = changes.filter((change) => change.kind === "agent");
	if (agentChanges.length > 0) {
		if (config.agent !== undefined && !isPlainObject(config.agent)) {
			throw new Error(
				`Refusing to update ${loaded.path}: expected "agent" to be an object when present.`,
			);
		}
		const agents = {
			...((config.agent as Record<string, unknown> | undefined) ?? {}),
		};
		for (const change of agentChanges) {
			const existing = agents[change.name];
			if (existing !== undefined && !isPlainObject(existing)) {
				throw new Error(
					`Refusing to update ${loaded.path}: expected agent "${change.name}" to be an object when present.`,
				);
			}
			const current = (existing as Record<string, unknown> | undefined) ?? {};
			if (change.model === null) {
				const {
					model: _,
					variant: __,
					reasoningEffort: ___,
					...next
				} = current;
				agents[change.name] = next;
			} else agents[change.name] = { ...current, model: change.model };
		}
		config.agent = agents;
	}

	for (const change of changes) {
		if (change.kind === "default") {
			if (change.model !== null) config.model = change.model;
		}
		if (change.kind === "small") {
			if (change.model !== null) config.small_model = change.model;
		}
	}

	await writeOpencodeConfig(loaded.path, config);
	return {
		message: `Saved ${changes.length} model change${changes.length === 1 ? "" : "s"}. Restart opencode for persistent config changes to affect active sessions.`,
		restartRequired: true,
	};
}

export async function setAgentModel(
	cwd: string,
	agentName: string,
	model: string,
): Promise<ModelCommandResult> {
	assertNonEmptyName(agentName, "agent");
	assertModelRef(model);
	const loaded = await readOpencodeConfig(cwd);
	const config = cloneConfig(loaded.config);
	ensureSchema(config);

	if (config.agent !== undefined && !isPlainObject(config.agent)) {
		throw new Error(
			`Refusing to update ${loaded.path}: expected "agent" to be an object when present.`,
		);
	}

	const agents = {
		...((config.agent as Record<string, unknown> | undefined) ?? {}),
	};
	const existing = agents[agentName];
	if (existing !== undefined && !isPlainObject(existing)) {
		throw new Error(
			`Refusing to update ${loaded.path}: expected agent "${agentName}" to be an object when present.`,
		);
	}
	agents[agentName] = {
		...((existing as Record<string, unknown> | undefined) ?? {}),
		model,
	};
	config.agent = agents;

	await writeOpencodeConfig(loaded.path, config);
	return {
		message: `Set ${agentName} model to ${model}. Restart opencode for persistent config changes to affect active sessions.`,
		restartRequired: true,
	};
}

export async function unsetAgentModel(
	cwd: string,
	agentName: string,
): Promise<ModelCommandResult> {
	assertNonEmptyName(agentName, "agent");
	const loaded = await readOpencodeConfig(cwd);
	const config = cloneConfig(loaded.config);
	if (config.agent === undefined) {
		return {
			message: `No repository override exists for ${agentName}.`,
			restartRequired: false,
		};
	}
	if (!isPlainObject(config.agent)) {
		throw new Error(
			`Refusing to update ${loaded.path}: expected "agent" to be an object when present.`,
		);
	}
	const agents = { ...config.agent };
	const existing = agents[agentName];
	if (existing === undefined) {
		return {
			message: `No repository override exists for ${agentName}.`,
			restartRequired: false,
		};
	}
	if (!isPlainObject(existing)) {
		throw new Error(
			`Refusing to update ${loaded.path}: expected agent "${agentName}" to be an object when present.`,
		);
	}
	const { model: _, variant: __, reasoningEffort: ___, ...next } = existing;
	agents[agentName] = next;
	config.agent = agents;
	await writeOpencodeConfig(loaded.path, config);
	return {
		message: `Removed ${agentName} repository model and reasoning overrides. Restart opencode for persistent config changes to affect active sessions.`,
		restartRequired: true,
	};
}

export async function setDefaultModel(
	cwd: string,
	model: string,
): Promise<ModelCommandResult> {
	assertModelRef(model);
	const loaded = await readOpencodeConfig(cwd);
	const config = cloneConfig(loaded.config);
	ensureSchema(config);
	config.model = model;
	await writeOpencodeConfig(loaded.path, config);
	return {
		message: `Set default model to ${model}. Restart opencode for persistent config changes to affect active sessions.`,
		restartRequired: true,
	};
}

export async function setSmallModel(
	cwd: string,
	model: string,
): Promise<ModelCommandResult> {
	assertModelRef(model);
	const loaded = await readOpencodeConfig(cwd);
	const config = cloneConfig(loaded.config);
	ensureSchema(config);
	config.small_model = model;
	await writeOpencodeConfig(loaded.path, config);
	return {
		message: `Set small model to ${model}. Restart opencode for persistent config changes to affect active sessions.`,
		restartRequired: true,
	};
}

export function deriveModelRows(config: Record<string, unknown>): ModelRow[] {
	assertKnownConfigShapes(config, ".opencode/opencode.json");
	const rows: ModelRow[] = [
		{
			name: "default",
			kind: "default",
			model: stringOrNull(config.model),
		},
		{
			name: "small_model",
			kind: "small",
			model: stringOrNull(config.small_model),
		},
	];

	const agent = config.agent as Record<string, unknown> | undefined;
	if (agent) {
		for (const [name, value] of Object.entries(agent).sort(([left], [right]) =>
			left.localeCompare(right),
		)) {
			if (!isPlainObject(value)) {
				throw new Error(
					`Refusing to read .opencode/opencode.json: expected agent "${name}" to be an object when present.`,
				);
			}
			rows.push({
				name,
				kind: "agent",
				model: stringOrNull(value.model),
			});
		}
	}

	return rows;
}

export function deriveModelTableRows(
	config: Record<string, unknown>,
	agentFileRows: ModelTableRow[],
): ModelTableRow[] {
	const configRows = deriveModelRows(config);
	const rows: ModelTableRow[] = configRows.map((row) => ({
		...row,
		mode:
			row.kind === "default"
				? "primary"
				: row.kind === "small"
					? "system"
					: configAgentMode(config, row.name),
		source: row.kind === "agent" ? "config" : "system",
	}));
	const configuredAgents = new Set(
		rows.filter((row) => row.kind === "agent").map((row) => row.name),
	);
	for (const fileRow of agentFileRows) {
		if (!configuredAgents.has(fileRow.name)) {
			rows.push(fileRow);
		}
	}
	return [
		...rows.filter((row) => row.kind !== "agent"),
		...rows
			.filter((row) => row.kind === "agent")
			.sort((left, right) => left.name.localeCompare(right.name)),
	];
}

export function deriveEffectiveModelTableRows(
	globalConfig: Record<string, unknown>,
	repositoryConfig: Record<string, unknown>,
	agentFileRows: ModelTableRow[],
): EffectiveModelTableRow[] {
	assertKnownConfigShapes(globalConfig, "global OpenCode config");
	assertKnownConfigShapes(repositoryConfig, ".opencode/opencode.json");
	const globalAgents = agentConfig(globalConfig);
	const repositoryAgents = agentConfig(repositoryConfig);
	const fileAgents = new Map(agentFileRows.map((row) => [row.name, row]));
	const names = new Set([
		...Object.keys(globalAgents),
		...Object.keys(repositoryAgents),
		...fileAgents.keys(),
	]);
	const globalDefault = stringOrNull(globalConfig.model);
	const repositoryDefault = stringOrNull(repositoryConfig.model);
	const rows: EffectiveModelTableRow[] = [
		defaultEffectiveRow("default", "primary", repositoryDefault, globalDefault),
		defaultEffectiveRow(
			"small_model",
			"system",
			stringOrNull(repositoryConfig.small_model),
			stringOrNull(globalConfig.small_model),
		),
	];
	for (const name of [...names].sort()) {
		const repository = repositoryAgents[name] ?? {};
		const global = globalAgents[name] ?? {};
		const file = fileAgents.get(name);
		const overrideModel = stringOrNull(repository.model);
		const fileModel = file?.model ?? null;
		const globalModel = stringOrNull(global.model);
		const effectiveModel =
			overrideModel ??
			fileModel ??
			globalModel ??
			repositoryDefault ??
			globalDefault;
		const effectiveSource = overrideModel
			? "repository"
			: fileModel
				? "agent-file"
				: globalModel
					? "global"
					: repositoryDefault
						? "repository"
						: globalDefault
							? "global"
							: "unset";
		rows.push({
			name,
			kind: "agent",
			model: effectiveModel,
			mode: file?.mode ?? configAgentMode(repositoryConfig, name),
			source: overrideModel ? "config" : file ? "agent-file" : "system",
			overrideModel,
			effectiveModel,
			variant: stringOrNull(repository.variant),
			effectiveVariant:
				stringOrNull(repository.variant) ??
				stringOrNull(global.variant) ??
				null,
			effectiveSource,
		});
	}
	return rows;
}

export function modelOptionsForRows(rows: ModelTableRow[]): string[] {
	return [
		...new Set(rows.flatMap((row) => (row.model ? [row.model] : []))),
	].sort();
}

export function formatModelRows(
	rows: Array<ModelRow | EffectiveModelTableRow>,
): string {
	const effective = rows.every((row) => "effectiveModel" in row);
	const headers = effective
		? [
				"Name",
				"Kind",
				"Effective model",
				"Variant",
				"Source",
				"Repository override",
			]
		: ["Name", "Kind", "Model"];
	const data = rows.map((row) => {
		if ("effectiveModel" in row) {
			return [
				row.name,
				row.kind,
				row.effectiveModel ?? "(unset)",
				row.effectiveVariant ?? "(unset)",
				row.effectiveSource,
				row.overrideModel ?? "(none)",
			];
		}
		return [row.name, row.kind, row.model ?? "(unset)"];
	});
	const widths = headers.map((header, index) =>
		Math.max(header.length, ...data.map((row) => row[index].length)),
	);
	const format = (cells: string[]) =>
		cells.map((cell, index) => cell.padEnd(widths[index])).join("  ");

	return [
		format(headers),
		format(widths.map((width) => "-".repeat(width))),
		...data.map(format),
	].join("\n");
}

async function readOpencodeConfig(
	cwd: string,
): Promise<{ path: string; config: Record<string, unknown> }> {
	return readOpencodeConfigPath(join(cwd, ".opencode", "opencode.json"));
}

async function readOpencodeConfigPath(
	path: string,
): Promise<{ path: string; config: Record<string, unknown> }> {
	let content: string | null = null;
	try {
		content = await readFile(path, "utf8");
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
			throw error;
		}
	}

	if (content === null || content.trim() === "") {
		return { path, config: {} };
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
	assertKnownConfigShapes(parsed, path);
	return { path, config: parsed };
}

function agentConfig(
	config: Record<string, unknown>,
): Record<string, Record<string, unknown>> {
	const agents = config.agent;
	if (!isPlainObject(agents)) {
		return {};
	}
	return Object.fromEntries(
		Object.entries(agents).map(([name, value]) => {
			if (!isPlainObject(value)) {
				throw new Error(`Expected agent "${name}" to be an object.`);
			}
			return [name, value];
		}),
	);
}

function defaultEffectiveRow(
	name: "default" | "small_model",
	mode: string,
	overrideModel: string | null,
	globalModel: string | null,
): EffectiveModelTableRow {
	return {
		name,
		kind: name === "default" ? "default" : "small",
		model: overrideModel ?? globalModel,
		mode,
		source: "system",
		overrideModel,
		effectiveModel: overrideModel ?? globalModel,
		variant: null,
		effectiveVariant: null,
		effectiveSource: overrideModel
			? "repository"
			: globalModel
				? "global"
				: "unset",
	};
}

async function readAgentFileRows(cwd: string): Promise<ModelTableRow[]> {
	const rows: ModelTableRow[] = [];
	for (const dirName of ["agent", "agents"]) {
		const dir = join(cwd, ".opencode", dirName);
		let entries: string[] = [];
		try {
			entries = await readdir(dir);
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
				throw error;
			}
			continue;
		}
		for (const entry of entries.filter((name) => name.endsWith(".md"))) {
			const content = await readFile(join(dir, entry), "utf8");
			const frontmatter = parseFrontmatter(content);
			if (!frontmatter) {
				continue;
			}
			rows.push({
				name: entry.replace(/\.md$/, ""),
				kind: "agent",
				mode: frontmatter.mode ?? "primary",
				model: frontmatter.model ?? null,
				source: "agent-file",
			});
		}
	}
	return rows;
}

function parseFrontmatter(content: string): Record<string, string> | null {
	const match = /^---\n([\s\S]*?)\n---/.exec(content);
	if (!match) {
		return null;
	}
	const values: Record<string, string> = {};
	for (const line of match[1].split("\n")) {
		const field = /^(\w[\w_-]*):\s*(.+?)\s*$/.exec(line);
		if (field) {
			values[field[1]] = field[2].replace(/^['"]|['"]$/g, "");
		}
	}
	return values;
}

async function writeOpencodeConfig(
	path: string,
	config: Record<string, unknown>,
): Promise<void> {
	await mkdir(dirname(path), { recursive: true });
	await writeFile(path, `${JSON.stringify(config, null, "\t")}\n`, "utf8");
}

function assertKnownConfigShapes(
	config: Record<string, unknown>,
	path: string,
) {
	for (const key of ["model", "small_model"]) {
		if (config[key] !== undefined && typeof config[key] !== "string") {
			throw new Error(
				`Refusing to read ${path}: expected "${key}" to be a string when present.`,
			);
		}
	}
	if (config.agent !== undefined && !isPlainObject(config.agent)) {
		throw new Error(
			`Refusing to read ${path}: expected "agent" to be an object when present.`,
		);
	}
}

function assertModelRef(model: string) {
	if (!/^[^/\s]+\/.+\S$/.test(model) || /\s/.test(model)) {
		throw new Error(
			`Invalid model "${model}". Expected a provider/model value such as openai/gpt-5.5.`,
		);
	}
}

function assertNonEmptyName(value: string, label: string) {
	if (value.trim() === "") {
		throw new Error(`Invalid ${label} name: value must not be empty.`);
	}
}

function cloneConfig(config: Record<string, unknown>): Record<string, unknown> {
	return structuredClone(config) as Record<string, unknown>;
}

function ensureSchema(config: Record<string, unknown>) {
	if (config.$schema === undefined) {
		config.$schema = OPENCODE_SCHEMA;
	}
}

function stringOrNull(value: unknown): string | null {
	return typeof value === "string" ? value : null;
}

function configAgentMode(
	config: Record<string, unknown>,
	name: string,
): string {
	const agent = config.agent as Record<string, unknown> | undefined;
	const value = agent?.[name];
	return isPlainObject(value) && typeof value.mode === "string"
		? value.mode
		: "agent";
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
