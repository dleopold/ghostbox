import type { Dirent } from "node:fs";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, extname, join, relative } from "node:path";
import { type ParseError, parse } from "jsonc-parser";

const OPENCODE_SCHEMA = "https://opencode.ai/config.json";
const RESTART_NOTICE =
	"Restart OpenCode for persistent configuration changes to affect new work. Configured policy does not prove an active session's selected model.";

export type ModelRowKind = "default" | "small" | "agent";

export interface ModelRow {
	name: string;
	kind: ModelRowKind;
	model: string | null;
}

export interface ModelTableRow extends ModelRow {
	mode: string;
	source: "config" | "agent-file" | "system";
	variant?: string | null;
}

export interface EffectiveModelTableRow extends ModelTableRow {
	overrideModel: string | null;
	effectiveModel: string | null;
	inheritedModel: string | null;
	variant: string | null;
	effectiveVariant: string | null;
	inheritedVariant: string | null;
	effectiveSource: "repository" | "agent-file" | "global" | "unset";
	inheritedSource: "repository" | "agent-file" | "global" | "unset";
}

export interface ModelChange {
	name: string;
	kind: ModelRowKind;
	/** Undefined preserves an agent's existing model override for a variant-only edit. */
	model?: string | null;
	variant?: string | null;
}

export type ModelVariantCatalog = Record<string, string[]> | null;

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
	const globalRoot = join(
		process.env.XDG_CONFIG_HOME || join(homedir(), ".config"),
		"opencode",
	);
	const globalConfig = await readMergedOpencodeConfigs(
		[
			join(globalRoot, "config.json"),
			join(globalRoot, "opencode.json"),
			join(globalRoot, "opencode.jsonc"),
		],
		"global OpenCode configuration",
	);
	const repositoryConfig = await readMergedOpencodeConfigs(
		[
			join(cwd, "opencode.json"),
			join(cwd, "opencode.jsonc"),
			join(cwd, ".opencode", "opencode.json"),
			join(cwd, ".opencode", "opencode.jsonc"),
		],
		"repository OpenCode configuration",
	);
	const agentDefinitions = await readAgentFileDefinitions(cwd);
	assertNoAmbiguousAgentDefinitions(agentDefinitions);
	const agentFileRows = agentDefinitions.map(({ row }) => row);
	return deriveEffectiveModelTableRows(
		globalConfig,
		repositoryConfig,
		agentFileRows,
	);
}

export async function applyModelChanges(
	cwd: string,
	changes: ModelChange[],
): Promise<ModelCommandResult> {
	for (const change of changes) {
		if (change.model !== undefined && change.model !== null)
			assertModelRef(change.model);
		if (change.variant !== undefined && change.kind !== "agent") {
			throw new Error("Variants can only be set for agents.");
		}
	}
	await assertRepositoryChangesUnshadowed(cwd, changes);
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
			} else {
				const next: Record<string, unknown> = {
					...current,
				};
				if (change.model !== undefined) next.model = change.model;
				if (change.variant === null) Reflect.deleteProperty(next, "variant");
				else if (change.variant !== undefined) next.variant = change.variant;
				agents[change.name] = next;
			}
		}
		config.agent = agents;
	}

	for (const change of changes) {
		if (change.kind === "default") {
			if (change.model === null) Reflect.deleteProperty(config, "model");
			else if (change.model !== undefined) config.model = change.model;
		}
		if (change.kind === "small") {
			if (change.model === null) Reflect.deleteProperty(config, "small_model");
			else if (change.model !== undefined) config.small_model = change.model;
		}
	}

	await writeOpencodeConfig(loaded.path, config);
	return {
		message: `Saved ${changes.length} model change${changes.length === 1 ? "" : "s"}. ${RESTART_NOTICE}`,
		restartRequired: true,
	};
}

export async function setAgentModelVariant(
	cwd: string,
	agentName: string,
	model: string,
	variant: string,
	catalog: ModelVariantCatalog,
): Promise<ModelCommandResult> {
	assertNonEmptyName(agentName, "agent");
	assertModelRef(model);
	assertVariant(variant);
	assertVariantCompatibility(model, variant, catalog);
	const result = await applyModelChanges(cwd, [
		{ name: agentName, kind: "agent", model, variant },
	]);
	return catalog === null
		? {
				...result,
				message: `${result.message} OpenCode variant metadata was unavailable, so this opaque variant was persisted without compatibility verification.`,
			}
		: result;
}

export async function unsetAgentVariant(
	cwd: string,
	agentName: string,
): Promise<ModelCommandResult> {
	assertNonEmptyName(agentName, "agent");
	await assertRepositoryChangesUnshadowed(cwd, [
		{ name: agentName, kind: "agent", variant: null },
	]);
	const loaded = await readOpencodeConfig(cwd);
	if (!isPlainObject(loaded.config.agent)) {
		return {
			message: `No repository variant exists for ${agentName}.`,
			restartRequired: false,
		};
	}
	const existing = loaded.config.agent[agentName];
	if (!isPlainObject(existing) || typeof existing.variant !== "string") {
		return {
			message: `No repository variant exists for ${agentName}.`,
			restartRequired: false,
		};
	}
	const config = cloneConfig(loaded.config);
	const agents = config.agent as Record<string, Record<string, unknown>>;
	const { variant: _, ...next } = agents[agentName];
	agents[agentName] = next;
	await writeOpencodeConfig(loaded.path, config);
	return {
		message: `Removed ${agentName} repository variant override; the inherited configured variant is visible again. ${RESTART_NOTICE}`,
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
	await assertRepositoryChangesUnshadowed(cwd, [
		{ name: agentName, kind: "agent", model },
	]);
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
		message: `Set ${agentName} repository model override to ${model}. ${RESTART_NOTICE}`,
		restartRequired: true,
	};
}

export async function unsetAgentModel(
	cwd: string,
	agentName: string,
): Promise<ModelCommandResult> {
	assertNonEmptyName(agentName, "agent");
	await assertRepositoryChangesUnshadowed(cwd, [
		{ name: agentName, kind: "agent", model: null },
	]);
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
		message: `Removed ${agentName} repository model, variant, and reasoning overrides; inherited configured policy is visible again. ${RESTART_NOTICE}`,
		restartRequired: true,
	};
}

export async function setDefaultModel(
	cwd: string,
	model: string,
): Promise<ModelCommandResult> {
	assertModelRef(model);
	await assertRepositoryChangesUnshadowed(cwd, [
		{ name: "default", kind: "default", model },
	]);
	const loaded = await readOpencodeConfig(cwd);
	const config = cloneConfig(loaded.config);
	ensureSchema(config);
	config.model = model;
	await writeOpencodeConfig(loaded.path, config);
	return {
		message: `Set repository default model to ${model}. ${RESTART_NOTICE}`,
		restartRequired: true,
	};
}

export async function setSmallModel(
	cwd: string,
	model: string,
): Promise<ModelCommandResult> {
	assertModelRef(model);
	await assertRepositoryChangesUnshadowed(cwd, [
		{ name: "small_model", kind: "small", model },
	]);
	const loaded = await readOpencodeConfig(cwd);
	const config = cloneConfig(loaded.config);
	ensureSchema(config);
	config.small_model = model;
	await writeOpencodeConfig(loaded.path, config);
	return {
		message: `Set repository small model to ${model}. ${RESTART_NOTICE}`,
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
		const inheritedModel =
			fileModel ?? globalModel ?? repositoryDefault ?? globalDefault;
		const inheritedSource = fileModel
			? "agent-file"
			: globalModel
				? "global"
				: repositoryDefault
					? "repository"
					: globalDefault
						? "global"
						: "unset";
		const effectiveModel =
			fileModel ??
			overrideModel ??
			globalModel ??
			repositoryDefault ??
			globalDefault;
		const effectiveSource = fileModel
			? "agent-file"
			: overrideModel
				? "repository"
				: inheritedSource;
		const fileVariant = file?.variant ?? null;
		const inheritedVariant = fileVariant ?? stringOrNull(global.variant);
		rows.push({
			name,
			kind: "agent",
			model: effectiveModel,
			mode: file?.mode ?? configAgentMode(repositoryConfig, name),
			source: fileModel ? "agent-file" : overrideModel ? "config" : "system",
			overrideModel,
			effectiveModel,
			inheritedModel,
			variant: stringOrNull(repository.variant),
			effectiveVariant:
				fileVariant ?? stringOrNull(repository.variant) ?? inheritedVariant,
			inheritedVariant,
			effectiveSource,
			inheritedSource,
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
				"Configured model",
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

	const table = [
		format(headers),
		format(widths.map((width) => "-".repeat(width))),
		...data.map(format),
	].join("\n");
	return effective
		? `${table}\n\nConfigured sources are not runtime attestation; restart OpenCode after persistent configuration changes.`
		: table;
}

async function readMergedOpencodeConfigs(
	paths: readonly string[],
	label: string,
): Promise<Record<string, unknown>> {
	let merged: Record<string, unknown> = {};
	for (const path of paths) {
		let content: string;
		try {
			content = await readFile(path, "utf8");
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code === "ENOENT") continue;
			throw error;
		}
		if (content.trim() === "") continue;
		const errors: ParseError[] = [];
		const parsed: unknown = parse(content, errors, {
			allowTrailingComma: true,
		});
		if (errors.length > 0) {
			throw new Error(
				`Could not parse ${path} as OpenCode JSON/JSONC configuration.`,
			);
		}
		if (!isPlainObject(parsed)) {
			throw new Error(`Refusing to read ${path}: expected a JSON object.`);
		}
		assertKnownConfigShapes(parsed, path);
		merged = deepMergeConfig(merged, parsed);
	}
	assertKnownConfigShapes(merged, label);
	return merged;
}

async function assertRepositoryChangesUnshadowed(
	cwd: string,
	changes: readonly ModelChange[],
): Promise<void> {
	const jsoncPath = join(cwd, ".opencode", "opencode.jsonc");
	const jsonc = await readOptionalJsoncConfig(jsoncPath);
	const definitions = await readAgentFileDefinitions(cwd);
	for (const change of changes) {
		const fields = targetedModelFields(change);
		if (change.kind === "default" && fields.includes("model")) {
			if (jsonc.model !== undefined)
				throw shadowedRepositoryFieldError(jsoncPath, "model");
			continue;
		}
		if (change.kind === "small" && fields.includes("model")) {
			if (jsonc.small_model !== undefined)
				throw shadowedRepositoryFieldError(jsoncPath, "small_model");
			continue;
		}
		if (change.kind !== "agent") continue;
		const matchingDefinitions = definitions.filter(
			({ row }) => row.name === change.name,
		);
		assertNoAmbiguousAgentDefinitions(matchingDefinitions);
		const jsoncAgent = isPlainObject(jsonc.agent)
			? jsonc.agent[change.name]
			: undefined;
		if (jsoncAgent !== undefined && !isPlainObject(jsoncAgent)) {
			throw new Error(
				`Refusing to update .opencode/opencode.json: later repository source ${jsoncPath} defines agent "${change.name}" as a non-object. Resolve that source first.`,
			);
		}
		for (const field of fields) {
			if (isPlainObject(jsoncAgent) && jsoncAgent[field] !== undefined) {
				throw shadowedRepositoryFieldError(
					jsoncPath,
					`agent.${change.name}.${field}`,
				);
			}
			for (const definition of matchingDefinitions) {
				if (definition.frontmatter[field] !== undefined) {
					throw new Error(
						`Refusing to update .opencode/opencode.json: later agent definition ${definition.path} configures ${field} for "${change.name}" and would shadow this repository override. Remove or relocate that frontmatter field first.`,
					);
				}
			}
		}
	}
}

function targetedModelFields(
	change: ModelChange,
): Array<"model" | "variant" | "reasoningEffort"> {
	if (change.kind !== "agent")
		return change.model === undefined ? [] : ["model"];
	const fields: Array<"model" | "variant" | "reasoningEffort"> = [];
	if (change.model !== undefined) fields.push("model");
	if (change.variant !== undefined || change.model === null)
		fields.push("variant");
	if (change.model === null) fields.push("reasoningEffort");
	return fields;
}

function shadowedRepositoryFieldError(path: string, field: string): Error {
	return new Error(
		`Refusing to update .opencode/opencode.json: later repository source ${path} configures ${field} and would shadow this override. Remove or relocate that field first.`,
	);
}

async function readOptionalJsoncConfig(
	path: string,
): Promise<Record<string, unknown>> {
	let content: string;
	try {
		content = await readFile(path, "utf8");
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
		throw error;
	}
	if (content.trim() === "") return {};
	const errors: ParseError[] = [];
	const parsed: unknown = parse(content, errors, { allowTrailingComma: true });
	if (errors.length > 0) {
		throw new Error(
			`Could not parse ${path} as OpenCode JSON/JSONC configuration.`,
		);
	}
	if (!isPlainObject(parsed)) {
		throw new Error(`Refusing to read ${path}: expected a JSON object.`);
	}
	assertKnownConfigShapes(parsed, path);
	return parsed;
}

function deepMergeConfig(
	earlier: Record<string, unknown>,
	later: Record<string, unknown>,
): Record<string, unknown> {
	return Object.fromEntries(
		[...new Set([...Object.keys(earlier), ...Object.keys(later)])].map(
			(key) => {
				const earlierValue = earlier[key];
				const laterValue = later[key];
				return [
					key,
					isPlainObject(earlierValue) && isPlainObject(laterValue)
						? deepMergeConfig(earlierValue, laterValue)
						: laterValue === undefined
							? earlierValue
							: laterValue,
				];
			},
		),
	);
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
		inheritedModel: globalModel,
		variant: null,
		effectiveVariant: null,
		inheritedVariant: null,
		effectiveSource: overrideModel
			? "repository"
			: globalModel
				? "global"
				: "unset",
		inheritedSource: globalModel ? "global" : "unset",
	};
}

export function assertVariantCompatibility(
	model: string,
	variant: string,
	catalog: ModelVariantCatalog,
): void {
	if (catalog === null) return;
	const variants = catalog[model];
	if (variants === undefined) {
		throw new Error(`Unknown model "${model}" in available OpenCode metadata.`);
	}
	if (variants.length === 0) {
		throw new Error(
			`Model "${model}" has no supported variants in OpenCode metadata.`,
		);
	}
	if (!variants.includes(variant)) {
		throw new Error(
			`Variant "${variant}" is not supported by model "${model}".`,
		);
	}
}

function assertVariant(variant: string): void {
	if (variant.trim() === "") {
		throw new Error(
			"Invalid variant: expected a non-empty opaque variant name.",
		);
	}
}

interface AgentFileDefinition {
	path: string;
	frontmatter: Record<string, string>;
	row: ModelTableRow;
}

async function readAgentFileDefinitions(
	cwd: string,
): Promise<AgentFileDefinition[]> {
	const definitions: AgentFileDefinition[] = [];
	for (const dirName of ["agent", "agents"]) {
		const dir = join(cwd, ".opencode", dirName);
		for (const path of await markdownFilesRecursively(dir)) {
			const content = await readFile(path, "utf8");
			const frontmatter = parseFrontmatter(content);
			if (!frontmatter) {
				continue;
			}
			definitions.push({
				path,
				frontmatter,
				row: {
					name: agentIdentityFromRelativePath(relative(dir, path)),
					kind: "agent",
					mode: frontmatter.mode ?? "primary",
					model: frontmatter.model ?? null,
					variant: frontmatter.variant ?? null,
					source: "agent-file",
				},
			});
		}
	}
	return definitions;
}

export function agentIdentityFromRelativePath(path: string): string {
	const normalized = path.replaceAll("\\", "/");
	const extension = extname(normalized);
	return extension ? normalized.slice(0, -extension.length) : normalized;
}

function assertNoAmbiguousAgentDefinitions(
	definitions: readonly AgentFileDefinition[],
): void {
	const byName = new Map<string, string[]>();
	for (const definition of definitions) {
		const paths = byName.get(definition.row.name) ?? [];
		paths.push(definition.path);
		byName.set(definition.row.name, paths);
	}
	for (const [name, paths] of byName) {
		if (paths.length > 1) {
			throw new Error(
				`Refusing ambiguous OpenCode agent definitions for "${name}": ${paths.join(", ")}. Keep exactly one singular or plural agent path.`,
			);
		}
	}
}

async function markdownFilesRecursively(dir: string): Promise<string[]> {
	let entries: Dirent[];
	try {
		entries = await readdir(dir, { withFileTypes: true });
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
		throw error;
	}
	const paths: string[] = [];
	for (const entry of entries) {
		const path = join(dir, entry.name);
		if (entry.isDirectory())
			paths.push(...(await markdownFilesRecursively(path)));
		else if (entry.isFile() && entry.name.endsWith(".md")) paths.push(path);
	}
	return paths;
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
