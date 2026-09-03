import type { Dirent } from "node:fs";
import {
	lstat,
	mkdir,
	readFile,
	readdir,
	stat,
	unlink,
	writeFile,
} from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { type ParseError, parse } from "jsonc-parser";
import { getGitRoot } from "../lib/git.js";

const OPENCODE_SCHEMA = "https://opencode.ai/config.json";
const CONFIG_RELATIVE_PATH = join(".opencode", "opencode.json");
const PERMISSION_STATE_RELATIVE_PATH = join(
	".opencode",
	".ghostbox-reference-state.json",
);
const REFERENCE_ALIAS = /^[a-z][a-z0-9-]*$/;
const PERMISSION_ACTIONS = ["allow", "ask", "deny"] as const;
const PERMISSION_NAMES = ["external_directory", "edit"] as const;

/** Agents that should be able to inspect configured sister repositories. */
export const REFERENCE_AGENT_NAMES = [
	"build",
	"plan",
	"general",
	"explore",
	"tela",
	"icculus",
	"scribe",
	"forbin",
	"harpua",
	"gb-committer",
	"gb-commit-pusher",
	"gb-scout",
	"gb-librarian",
	"gb-oracle",
	"gb-reviewer",
	"gb-builder",
	"gb-tester",
] as const;

/** Agents whose normal in-repository edits should prompt in a sister repo. */
export const REFERENCE_EDIT_AGENT_NAMES = [
	"build",
	"general",
	"tela",
	"forbin",
	"gb-builder",
	"gb-tester",
	"scribe",
] as const;

export interface ReferenceEntry {
	alias: string;
	path: string;
	description?: string;
	location: string;
}

export interface ReferenceCommandResult {
	message: string;
	restartRequired: boolean;
}

interface ConfigSource {
	path: string;
	config: Record<string, unknown>;
}

type PermissionAction = (typeof PERMISSION_ACTIONS)[number];
type PermissionName = (typeof PERMISSION_NAMES)[number];

interface PermissionOwnership {
	externalDirectory: string[];
	edit: string[];
	createdAgents: string[];
	createdPermissions: Array<{ agent: string; name: PermissionName }>;
	scalarPermissions: Array<{ agent: string; value: PermissionAction }>;
	createdAgentContainer: boolean;
}

interface PermissionState {
	version: 1;
	targets: Record<string, PermissionOwnership>;
}

export async function addReference(
	cwd: string,
	alias: string,
	repositoryPath: string,
	description?: string,
): Promise<ReferenceCommandResult> {
	assertAlias(alias);
	const currentRoot = await assertRepositoryRoot(cwd, "the current");
	const targetRoot = await resolveRepositoryRoot(cwd, repositoryPath);
	if (resolve(currentRoot) === resolve(targetRoot)) {
		throw new Error(
			`The reference target must be a different Git repository from ${currentRoot}.`,
		);
	}

	const configPath = join(currentRoot, CONFIG_RELATIVE_PATH);
	await assertNoSymbolicLinks(currentRoot, configPath);
	const permissionState = await readPermissionState(currentRoot);
	const sources = await readProjectConfigSources(currentRoot);
	for (const source of sources) assertConfigShape(source.config, source.path);
	const targetSource = sources.find((source) => source.path === configPath);
	const config = targetSource?.config ?? {};
	assertConfigShape(config, configPath);
	const existingReference = referenceAt(config, alias);
	for (const source of sources) {
		if (
			source.path !== configPath &&
			referenceAt(source.config, alias) !== undefined
		) {
			throw new Error(
				`OpenCode reference "${alias}" already exists in ${source.path}. Remove or rename it first.`,
			);
		}
	}
	await assertNoLaterPermissionShadow(sources, configPath, alias);
	await assertNoAgentFilePermissionShadow(currentRoot);

	const referencePath = relativeReferencePath(configPath, targetRoot);
	const permissionRoot = permissionPath(targetRoot);
	const externalPattern = `${permissionRoot}/**`;
	const editPattern = externalPattern;
	const requestedDescription = normalizeDescription(alias, description);

	if (existingReference !== undefined) {
		const existingReferencePath = localReferencePath(existingReference);
		if (existingReferencePath === undefined) {
			throw new Error(
				`OpenCode reference "${alias}" is not a local path reference in ${configPath}. Remove or rename it first.`,
			);
		}
		const existingTarget = resolveReferencePath(
			dirname(configPath),
			existingReferencePath,
		);
		if (resolve(existingTarget) !== resolve(targetRoot)) {
			throw new Error(
				`OpenCode reference "${alias}" already points to ${existingTarget}. Remove or rename it first.`,
			);
		}
		const existingDescription = isPlainObject(existingReference)
			? typeof existingReference.description === "string"
				? existingReference.description
				: undefined
			: undefined;
		if (
			existingDescription !== undefined &&
			existingDescription !== requestedDescription
		) {
			throw new Error(
				`OpenCode reference "${alias}" already has a different description. Remove or rename it first.`,
			);
		}

		const next = cloneConfig(config);
		const permissionResult = ensureAgentPermissions(
			next,
			externalPattern,
			editPattern,
		);
		if (!permissionResult.changed) {
			return {
				message: `OpenCode reference "${alias}" is already configured for ${targetRoot}.`,
				restartRequired: false,
			};
		}
		await writeConfig(configPath, next);
		mergePermissionOwnership(
			permissionState,
			referencePath,
			permissionResult.ownership,
		);
		await writePermissionState(currentRoot, permissionState);
		return {
			message: `Updated OpenCode reference "${alias}" for ${targetRoot}. Restart OpenCode to load the configuration change.`,
			restartRequired: true,
		};
	}

	const next = cloneConfig(config);
	ensureSchema(next);
	const references = ensureObject(next, "references", configPath);
	references[alias] = {
		path: referencePath,
		description: requestedDescription,
	};
	const permissionResult = ensureAgentPermissions(
		next,
		externalPattern,
		editPattern,
	);
	await writeConfig(configPath, next);
	mergePermissionOwnership(
		permissionState,
		referencePath,
		permissionResult.ownership,
	);
	await writePermissionState(currentRoot, permissionState);

	return {
		message: `Configured OpenCode reference "${alias}" for ${targetRoot}. Reads are allowed; edits in the sister repository will ask for approval. Restart OpenCode to load the configuration change.`,
		restartRequired: true,
	};
}

export async function listReferences(cwd: string): Promise<ReferenceEntry[]> {
	const currentRoot = await assertRepositoryRoot(cwd, "the current");
	const sources = await readProjectConfigSources(currentRoot);
	for (const source of sources) assertConfigShape(source.config, source.path);
	const merged = sources.reduce<Record<string, unknown>>(
		(effective, source) => deepMerge(effective, source.config),
		{},
	);
	assertConfigShape(merged, "merged project OpenCode configuration");
	const references = merged.references;
	if (references === undefined) return [];
	if (!isPlainObject(references)) {
		throw new Error(
			`Refusing to read project OpenCode configuration: expected "references" to be an object.`,
		);
	}

	return Object.entries(references)
		.sort(([left], [right]) => left.localeCompare(right))
		.map(([alias, value]) =>
			referenceEntry(alias, value, "merged project OpenCode configuration"),
		);
}

export function formatReferences(
	references: readonly ReferenceEntry[],
): string {
	if (references.length === 0)
		return "No OpenCode repository references configured.";

	const headers = ["Alias", "Path", "Description"];
	const rows = references.map((reference) => [
		reference.alias,
		reference.path,
		reference.description ?? "(no description)",
	]);
	const widths = headers.map((header, index) =>
		Math.max(header.length, ...rows.map((row) => row[index].length)),
	);
	const format = (cells: string[]) =>
		cells.map((cell, index) => cell.padEnd(widths[index])).join("  ");

	return [
		format(headers),
		format(widths.map((width) => "-".repeat(width))),
		...rows.map(format),
	].join("\n");
}

export async function removeReference(
	cwd: string,
	alias: string,
): Promise<ReferenceCommandResult> {
	assertAlias(alias);
	const currentRoot = await assertRepositoryRoot(cwd, "the current");
	const configPath = join(currentRoot, CONFIG_RELATIVE_PATH);
	await assertNoSymbolicLinks(currentRoot, configPath);
	const permissionState = await readPermissionState(currentRoot);
	const sources = await readProjectConfigSources(currentRoot);
	for (const source of sources) assertConfigShape(source.config, source.path);
	const targetSource = sources.find((source) => source.path === configPath);
	if (!targetSource) {
		throw new Error(
			`No local OpenCode reference "${alias}" exists in ${configPath}.`,
		);
	}
	const config = targetSource.config;
	assertConfigShape(config, configPath);
	const existingReference = referenceAt(config, alias);
	if (existingReference === undefined) {
		throw new Error(
			`No local OpenCode reference "${alias}" exists in ${configPath}.`,
		);
	}
	const existingReferencePath = localReferencePath(existingReference);
	if (existingReferencePath === undefined) {
		throw new Error(
			`OpenCode reference "${alias}" is not a local path reference in ${configPath}; it was not changed.`,
		);
	}

	for (const source of sources) {
		if (
			source.path !== configPath &&
			referenceAt(source.config, alias) !== undefined
		) {
			throw new Error(
				`Refusing to remove OpenCode reference "${alias}": another configuration source also defines it at ${source.path}.`,
			);
		}
	}
	await assertNoLaterPermissionShadow(sources, configPath, alias);
	await assertNoAgentFilePermissionShadow(currentRoot);

	const targetRoot = resolveReferencePath(
		dirname(configPath),
		existingReferencePath,
	);
	const referencePath = relativeReferencePath(configPath, targetRoot);
	const permissionRoot = permissionPath(targetRoot);
	const externalPattern = `${permissionRoot}/**`;
	const next = cloneConfig(config);
	const references = ensureObject(next, "references", configPath);
	Reflect.deleteProperty(references, alias);
	if (Object.keys(references).length === 0)
		Reflect.deleteProperty(next, "references");

	const hasRemainingReference = hasReferenceForTarget(
		sources,
		configPath,
		alias,
		targetRoot,
	);
	if (!hasRemainingReference) {
		const ownership = permissionState.targets[referencePath];
		if (ownership) {
			removeOwnedAgentPermissions(next, externalPattern, ownership, configPath);
			Reflect.deleteProperty(permissionState.targets, referencePath);
		}
	}
	await writeConfig(configPath, next);
	await writePermissionState(currentRoot, permissionState);

	return {
		message: `Removed OpenCode reference "${alias}" and its sister-repository permission rules. Restart OpenCode to load the configuration change.`,
		restartRequired: true,
	};
}

async function resolveRepositoryRoot(
	cwd: string,
	repositoryPath: string,
): Promise<string> {
	if (repositoryPath.trim() === "") {
		throw new Error("The reference repository path must not be empty.");
	}
	const requestedPath = resolve(cwd, repositoryPath);
	const repositoryRoot = await getGitRoot(requestedPath);
	if (!repositoryRoot) {
		throw new Error(
			`The reference target is not a Git repository: ${requestedPath}.`,
		);
	}
	try {
		const targetStat = await stat(repositoryRoot);
		if (!targetStat.isDirectory()) throw new Error("not a directory");
	} catch {
		throw new Error(
			`The reference target is not a directory: ${repositoryRoot}.`,
		);
	}
	return resolve(repositoryRoot);
}

async function assertRepositoryRoot(
	cwd: string,
	label: string,
): Promise<string> {
	const repositoryRoot = await getGitRoot(cwd);
	if (!repositoryRoot) {
		throw new Error(
			`${label} directory is not inside a Git repository: ${cwd}.`,
		);
	}
	if (resolve(cwd) !== resolve(repositoryRoot)) {
		throw new Error(
			`Ghostbox reference commands must run from the Git repository root. Current directory: ${cwd}; Git repository root: ${repositoryRoot}.`,
		);
	}
	return resolve(repositoryRoot);
}

async function readProjectConfigSources(root: string): Promise<ConfigSource[]> {
	const paths = [
		join(root, "opencode.json"),
		join(root, "opencode.jsonc"),
		join(root, CONFIG_RELATIVE_PATH),
		join(root, ".opencode", "opencode.jsonc"),
	];
	const sources: ConfigSource[] = [];
	for (const path of paths) {
		const content = await readOptionalFile(path);
		if (content === null) continue;
		sources.push({ path, config: parseConfig(content, path) });
	}
	return sources;
}

async function assertNoLaterPermissionShadow(
	sources: readonly ConfigSource[],
	targetPath: string,
	alias: string,
): Promise<void> {
	const laterPath = join(dirname(targetPath), "opencode.jsonc");
	const laterSources = sources.filter((source) => source.path === laterPath);
	for (const source of laterSources) {
		const reference = referenceAt(source.config, alias);
		if (reference !== undefined) {
			throw new Error(
				`Refusing to update ${targetPath}: later project configuration ${source.path} defines reference "${alias}" and would shadow this reference.`,
			);
		}

		const agents = source.config.agent;
		if (!isPlainObject(agents)) {
			if (agents !== undefined) {
				throw new Error(
					`Refusing to update ${targetPath}: later project configuration ${source.path} defines "agent" as a non-object and may shadow reference permissions.`,
				);
			}
			continue;
		}
		for (const name of REFERENCE_AGENT_NAMES) {
			const agent = agents[name];
			if (agent === undefined) continue;
			if (!isPlainObject(agent)) {
				throw new Error(
					`Refusing to update ${targetPath}: later project configuration ${source.path} defines agent "${name}" as a non-object and may shadow reference permissions.`,
				);
			}
			const permission = agent.permission;
			if (permission === undefined) continue;
			if (typeof permission === "string") {
				throw new Error(
					`Refusing to update ${targetPath}: later project configuration ${source.path} replaces agent "${name}" permissions and would shadow reference access.`,
				);
			}
			if (!isPlainObject(permission)) {
				throw new Error(
					`Refusing to update ${targetPath}: later project configuration ${source.path} has an invalid permission block for agent "${name}".`,
				);
			}
			const edit = permission.edit;
			const external = permission.external_directory;
			if (edit !== undefined || external !== undefined) {
				throw new Error(
					`Refusing to update ${targetPath}: later project configuration ${source.path} configures permissions for agent "${name}" and may shadow reference access.`,
				);
			}
		}
	}
}

async function assertNoAgentFilePermissionShadow(root: string): Promise<void> {
	for (const directoryName of ["agent", "agents"]) {
		const directory = join(root, ".opencode", directoryName);
		for (const path of await markdownFilesRecursively(directory)) {
			const relativePath = relative(directory, path).replaceAll("\\", "/");
			const agentName = relativePath.endsWith(".md")
				? relativePath.slice(0, -3)
				: relativePath;
			if (!(REFERENCE_AGENT_NAMES as readonly string[]).includes(agentName))
				continue;
			const content = await readFile(path, "utf8");
			const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(
				content,
			)?.[1];
			if (frontmatter && /^\s*permission\s*:/m.test(frontmatter)) {
				throw new Error(
					`Refusing to update ${join(root, CONFIG_RELATIVE_PATH)}: later agent definition ${path} configures permission for "${agentName}" and would shadow reference access. Remove or relocate that frontmatter permission first.`,
				);
			}
		}
	}
}

async function markdownFilesRecursively(directory: string): Promise<string[]> {
	let entries: Dirent[];
	try {
		if ((await lstat(directory)).isSymbolicLink()) {
			throw new Error(
				`Refusing to inspect ${directory}: the agent directory is a symbolic link.`,
			);
		}
		entries = await readdir(directory, { withFileTypes: true });
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
		throw error;
	}
	const paths: string[] = [];
	for (const entry of entries) {
		const path = join(directory, entry.name);
		if (entry.isSymbolicLink()) {
			throw new Error(
				`Refusing to inspect ${directory}: symbolic link ${path} may shadow reference permissions.`,
			);
		}
		if (entry.isDirectory())
			paths.push(...(await markdownFilesRecursively(path)));
		else if (entry.isFile() && entry.name.endsWith(".md")) paths.push(path);
	}
	return paths;
}

function ensureAgentPermissions(
	config: Record<string, unknown>,
	externalPattern: string,
	editPattern: string,
): { changed: boolean; ownership: PermissionOwnership } {
	const createdAgentContainer = config.agent === undefined;
	const agents = ensureObject(
		config,
		"agent",
		"project OpenCode configuration",
	);
	let changed = false;
	const ownership = emptyPermissionOwnership();
	ownership.createdAgentContainer = createdAgentContainer;
	for (const name of REFERENCE_AGENT_NAMES) {
		const current = agents[name];
		const agent =
			current === undefined ? {} : ensurePlainObject(current, `agent.${name}`);
		if (current === undefined) ownership.createdAgents.push(name);
		const permission = agent.permission;
		const scalarPermission =
			typeof permission === "string"
				? assertPermissionAction(permission, `agent.${name}.permission`)
				: undefined;
		const nextPermission =
			permission === undefined
				? {}
				: scalarPermission !== undefined
					? { "*": scalarPermission }
					: ensurePlainObject(permission, `agent.${name}.permission`);
		const nextAgent = { ...agent, permission: { ...nextPermission } };

		const nextExternal = ensurePermissionRules(
			nextAgent.permission,
			"external_directory",
			externalPattern,
			"allow",
			`agent.${name}.permission.external_directory`,
		);
		nextAgent.permission.external_directory = nextExternal.rules;
		const externalChanged = nextExternal.changed;
		if (nextExternal.owned) {
			ownership.externalDirectory.push(name);
			if (permission === undefined)
				ownership.createdPermissions.push({
					agent: name,
					name: "external_directory",
				});
		}

		if ((REFERENCE_EDIT_AGENT_NAMES as readonly string[]).includes(name)) {
			const nextEdit = ensurePermissionRules(
				nextAgent.permission,
				"edit",
				editPattern,
				"ask",
				`agent.${name}.permission.edit`,
			);
			nextAgent.permission.edit = nextEdit.rules;
			changed ||= nextEdit.changed;
			if (nextEdit.owned) {
				ownership.edit.push(name);
				if (permission === undefined)
					ownership.createdPermissions.push({ agent: name, name: "edit" });
			}
		}
		if (
			scalarPermission !== undefined &&
			(ownership.externalDirectory.includes(name) ||
				ownership.edit.includes(name))
		)
			ownership.scalarPermissions.push({
				agent: name,
				value: scalarPermission,
			});

		changed ||=
			externalChanged || current === undefined || permission === undefined;
		agents[name] = nextAgent;
	}
	return { changed, ownership };
}

function removeOwnedAgentPermissions(
	config: Record<string, unknown>,
	externalPattern: string,
	ownership: PermissionOwnership,
	path: string,
): void {
	if (!isPlainObject(config.agent)) {
		throw new Error(
			`Refusing to remove reference permissions from ${path}: the agent configuration is no longer an object.`,
		);
	}
	const agents = config.agent;
	const ownedExternal = new Set(ownership.externalDirectory);
	const ownedEdit = new Set(ownership.edit);
	const names = new Set([...ownedExternal, ...ownedEdit]);
	for (const name of names) {
		const agent = agents[name];
		if (!isPlainObject(agent)) {
			throw new Error(
				`Refusing to remove reference permissions from ${path}: agent "${name}" was changed or removed.`,
			);
		}
		if (!isPlainObject(agent.permission)) {
			throw new Error(
				`Refusing to remove reference permissions from ${path}: agent "${name}" has a changed permission policy.`,
			);
		}
		const permission = agent.permission;
		const permissionNames: PermissionName[] = [];
		if (ownedExternal.has(name)) permissionNames.push("external_directory");
		if (ownedEdit.has(name)) permissionNames.push("edit");
		for (const permissionName of permissionNames) {
			const rules = permission[permissionName];
			if (rules === undefined) continue;
			if (typeof rules === "string") {
				throw new Error(
					`Refusing to remove reference permissions from ${path}: agent "${name}" has a scalar ${permissionName} policy.`,
				);
			}
			if (!isPlainObject(rules)) {
				throw new Error(
					`Refusing to remove reference permissions from ${path}: agent "${name}" has an invalid ${permissionName} policy.`,
				);
			}
			const action = permissionName === "edit" ? "ask" : "allow";
			if (rules[externalPattern] === undefined) continue;
			if (rules[externalPattern] !== action) {
				throw new Error(
					`Refusing to remove changed reference permission rule "${externalPattern}" from ${path}: expected ${action}.`,
				);
			}
			Reflect.deleteProperty(rules, externalPattern);
		}
	}

	for (const {
		agent: name,
		name: permissionName,
	} of ownership.createdPermissions) {
		const agent = agents[name];
		if (!isPlainObject(agent) || !isPlainObject(agent.permission)) continue;
		const rules = agent.permission[permissionName];
		if (isPlainObject(rules) && Object.keys(rules).length === 0)
			Reflect.deleteProperty(agent.permission, permissionName);
		if (Object.keys(agent.permission).length === 0)
			Reflect.deleteProperty(agent, "permission");
	}

	for (const { agent: name, value } of ownership.scalarPermissions) {
		const agent = agents[name];
		if (!isPlainObject(agent) || !isPlainObject(agent.permission)) continue;
		if (
			Object.keys(agent.permission).length === 1 &&
			agent.permission["*"] === value
		) {
			agent.permission = value;
		}
	}

	for (const name of ownership.createdAgents) {
		const agent = config.agent[name];
		if (
			isPlainObject(agent) &&
			isPlainObject(agent.permission) &&
			Object.keys(agent.permission).length === 0
		)
			Reflect.deleteProperty(agent, "permission");
		if (isPlainObject(agent) && Object.keys(agent).length === 0)
			Reflect.deleteProperty(agents, name);
	}
	if (ownership.createdAgentContainer && Object.keys(agents).length === 0)
		Reflect.deleteProperty(config, "agent");
}

function ensurePermissionRules(
	permission: Record<string, unknown>,
	permissionName: "external_directory" | "edit",
	pattern: string,
	action: PermissionAction,
	label: string,
): {
	rules: Record<string, PermissionAction>;
	changed: boolean;
	owned: boolean;
} {
	const existing = permission[permissionName];
	const rules: Record<string, PermissionAction> =
		existing === undefined
			? {}
			: typeof existing === "string"
				? { "*": assertPermissionAction(existing, label) }
				: ensurePermissionRuleObject(existing, label);
	const matchingKeys = Object.keys(rules).filter((key) =>
		equivalentPermissionPattern(key, pattern),
	);
	for (const key of matchingKeys) {
		if (rules[key] !== action) {
			throw new Error(
				`Refusing to change ${label}: existing rule "${key}" is ${rules[key]}, not ${action}.`,
			);
		}
	}
	const keys = Object.keys(rules);
	if (
		existing !== undefined &&
		typeof existing !== "string" &&
		matchingKeys.length === 1 &&
		matchingKeys[0] === pattern &&
		keys.at(-1) === pattern
	) {
		return { rules, changed: false, owned: false };
	}

	const next = { ...rules } as Record<string, PermissionAction>;
	let changed = existing === undefined || typeof existing === "string";
	for (const key of matchingKeys) {
		delete next[key];
		changed = true;
	}
	next[pattern] = action;
	changed ||= Object.keys(next).length !== Object.keys(rules).length;
	if (existing !== undefined && typeof existing === "object") {
		changed ||= JSON.stringify(next) !== JSON.stringify(rules);
	}
	return { rules: next, changed, owned: matchingKeys.length === 0 };
}

function referenceEntry(
	alias: string,
	value: unknown,
	location: string,
): ReferenceEntry {
	if (typeof value === "string") {
		return { alias, path: value, location };
	}
	if (!isPlainObject(value)) {
		throw new Error(
			`Refusing to read ${location}: reference "${alias}" must be a path or object.`,
		);
	}
	if (typeof value.path === "string") {
		return {
			alias,
			path: value.path,
			description:
				typeof value.description === "string" ? value.description : undefined,
			location,
		};
	}
	if (typeof value.repository === "string") {
		return {
			alias,
			path: value.repository,
			description:
				typeof value.description === "string" ? value.description : undefined,
			location,
		};
	}
	throw new Error(
		`Refusing to read ${location}: reference "${alias}" must define "path" or "repository".`,
	);
}

function referenceAt(config: Record<string, unknown>, alias: string): unknown {
	if (!isPlainObject(config.references)) return undefined;
	return config.references[alias];
}

function relativeReferencePath(configPath: string, targetRoot: string): string {
	const value = relative(dirname(configPath), targetRoot).replaceAll("\\", "/");
	return value === "" ? "." : value;
}

function permissionPath(targetRoot: string): string {
	const home = resolve(homedir());
	const relativePath = relative(home, targetRoot).replaceAll("\\", "/");
	if (relativePath === "") return "~";
	if (!relativePath.startsWith("../") && relativePath !== "..") {
		return `~/${relativePath}`;
	}
	return targetRoot.replaceAll("\\", "/");
}

function resolveReferencePath(base: string, value: string): string {
	if (value === "~") return resolve(homedir());
	if (value.startsWith("~/") || value.startsWith("~\\")) {
		return resolve(homedir(), value.slice(2));
	}
	return resolve(base, value);
}

function equivalentPermissionPattern(left: string, right: string): boolean {
	return normalizePermissionPattern(left) === normalizePermissionPattern(right);
}

function normalizePermissionPattern(value: string): string {
	const expanded =
		value.startsWith("~/") || value.startsWith("~\\")
			? join(homedir(), value.slice(2))
			: value;
	return expanded.replaceAll("\\", "/");
}

function hasReferenceForTarget(
	sources: readonly ConfigSource[],
	configPath: string,
	alias: string,
	targetRoot: string,
): boolean {
	for (const source of sources) {
		if (!isPlainObject(source.config.references)) continue;
		for (const [candidateAlias, value] of Object.entries(
			source.config.references,
		)) {
			if (source.path === configPath && candidateAlias === alias) continue;
			const referencePath = localReferencePath(value);
			if (
				referencePath !== undefined &&
				resolveReferencePath(dirname(source.path), referencePath) ===
					resolve(targetRoot)
			)
				return true;
		}
	}
	return false;
}

function localReferencePath(value: unknown): string | undefined {
	if (typeof value === "string") return value;
	if (isPlainObject(value) && typeof value.path === "string") return value.path;
	return undefined;
}

function emptyPermissionOwnership(): PermissionOwnership {
	return {
		externalDirectory: [],
		edit: [],
		createdAgents: [],
		createdPermissions: [],
		scalarPermissions: [],
		createdAgentContainer: false,
	};
}

function emptyPermissionState(): PermissionState {
	return { version: 1, targets: {} };
}

function mergePermissionOwnership(
	state: PermissionState,
	referencePath: string,
	ownership: PermissionOwnership,
): void {
	if (!hasPermissionOwnership(ownership)) return;
	const target = state.targets[referencePath] ?? emptyPermissionOwnership();
	appendUnique(target.externalDirectory, ownership.externalDirectory);
	appendUnique(target.edit, ownership.edit);
	appendUnique(target.createdAgents, ownership.createdAgents);
	for (const permission of ownership.createdPermissions) {
		if (
			!target.createdPermissions.some(
				(existing) =>
					existing.agent === permission.agent &&
					existing.name === permission.name,
			)
		)
			target.createdPermissions.push(permission);
	}
	for (const permission of ownership.scalarPermissions) {
		if (
			!target.scalarPermissions.some(
				(existing) => existing.agent === permission.agent,
			)
		)
			target.scalarPermissions.push(permission);
	}
	target.createdAgentContainer ||= ownership.createdAgentContainer;
	state.targets[referencePath] = target;
}

function appendUnique(target: string[], values: readonly string[]): void {
	for (const value of values) if (!target.includes(value)) target.push(value);
}

function hasPermissionOwnership(ownership: PermissionOwnership): boolean {
	return (
		ownership.externalDirectory.length > 0 ||
		ownership.edit.length > 0 ||
		ownership.createdAgents.length > 0 ||
		ownership.createdPermissions.length > 0 ||
		ownership.scalarPermissions.length > 0
	);
}

async function readPermissionState(root: string): Promise<PermissionState> {
	const path = join(root, PERMISSION_STATE_RELATIVE_PATH);
	await assertNoSymbolicLinks(root, path);
	const content = await readOptionalFile(path);
	if (content === null) return emptyPermissionState();
	let value: unknown;
	try {
		value = JSON.parse(content);
	} catch {
		throw new Error(`Could not parse ${path} as Ghostbox reference state.`);
	}
	return assertPermissionState(value, path);
}

function assertPermissionState(value: unknown, path: string): PermissionState {
	if (
		!isPlainObject(value) ||
		value.version !== 1 ||
		!isPlainObject(value.targets)
	)
		throw new Error(
			`Refusing to update ${path}: invalid Ghostbox reference state.`,
		);
	const state = emptyPermissionState();
	for (const [referencePath, rawOwnership] of Object.entries(value.targets)) {
		if (!isPlainObject(rawOwnership))
			throw new Error(
				`Refusing to update ${path}: invalid ownership for ${referencePath}.`,
			);
		const ownership = emptyPermissionOwnership();
		for (const key of ["externalDirectory", "edit", "createdAgents"] as const) {
			const values = rawOwnership[key];
			if (
				!Array.isArray(values) ||
				values.some((item) => typeof item !== "string")
			)
				throw new Error(
					`Refusing to update ${path}: invalid ${key} ownership.`,
				);
			ownership[key] = [...values] as string[];
		}
		if (!Array.isArray(rawOwnership.createdPermissions))
			throw new Error(
				`Refusing to update ${path}: invalid created permission ownership.`,
			);
		for (const item of rawOwnership.createdPermissions) {
			if (
				!isPlainObject(item) ||
				typeof item.agent !== "string" ||
				!PERMISSION_NAMES.includes(item.name as PermissionName)
			)
				throw new Error(
					`Refusing to update ${path}: invalid created permission ownership.`,
				);
			ownership.createdPermissions.push({
				agent: item.agent,
				name: item.name as PermissionName,
			});
		}
		if (!Array.isArray(rawOwnership.scalarPermissions))
			throw new Error(
				`Refusing to update ${path}: invalid scalar permission ownership.`,
			);
		for (const item of rawOwnership.scalarPermissions) {
			if (
				!isPlainObject(item) ||
				typeof item.agent !== "string" ||
				!PERMISSION_ACTIONS.includes(item.value as PermissionAction)
			)
				throw new Error(
					`Refusing to update ${path}: invalid scalar permission ownership.`,
				);
			ownership.scalarPermissions.push({
				agent: item.agent,
				value: item.value as PermissionAction,
			});
		}
		if (typeof rawOwnership.createdAgentContainer !== "boolean")
			throw new Error(
				`Refusing to update ${path}: invalid agent-container ownership.`,
			);
		ownership.createdAgentContainer = rawOwnership.createdAgentContainer;
		state.targets[referencePath] = ownership;
	}
	return state;
}

async function writePermissionState(
	root: string,
	state: PermissionState,
): Promise<void> {
	const path = join(root, PERMISSION_STATE_RELATIVE_PATH);
	await assertNoSymbolicLinks(root, path);
	if (Object.keys(state.targets).length === 0) {
		try {
			await unlink(path);
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
		}
		return;
	}
	await mkdir(dirname(path), { recursive: true });
	await writeFile(path, `${JSON.stringify(state, null, "\t")}\n`, "utf8");
}

async function assertNoSymbolicLinks(
	root: string,
	path: string,
): Promise<void> {
	const relativePath = relative(root, path);
	let current = root;
	for (const segment of relativePath.split(/[\\/]/).filter(Boolean)) {
		current = join(current, segment);
		try {
			if ((await lstat(current)).isSymbolicLink()) {
				throw new Error(
					`Refusing to update ${path}: ${current} is a symbolic link.`,
				);
			}
		} catch (error) {
			if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
			throw error;
		}
	}
}

function ensureObject(
	config: Record<string, unknown>,
	key: string,
	path: string,
): Record<string, unknown> {
	if (config[key] === undefined) {
		config[key] = {};
	}
	return ensurePlainObject(config[key], `${path}.${key}`);
}

function ensurePlainObject(
	value: unknown,
	label: string,
): Record<string, unknown> {
	if (!isPlainObject(value)) {
		throw new Error(`Refusing to update ${label}: expected an object.`);
	}
	return value;
}

function ensurePermissionRuleObject(
	value: unknown,
	label: string,
): Record<string, PermissionAction> {
	const object = ensurePlainObject(value, label);
	for (const [pattern, action] of Object.entries(object)) {
		assertPermissionAction(action, `${label}.${pattern}`);
	}
	return object as Record<string, PermissionAction>;
}

function assertPermissionAction(
	value: unknown,
	label: string,
): PermissionAction {
	if (
		typeof value !== "string" ||
		!PERMISSION_ACTIONS.includes(value as PermissionAction)
	) {
		throw new Error(
			`Refusing to update ${label}: expected an allow, ask, or deny permission action.`,
		);
	}
	return value as PermissionAction;
}

function assertConfigShape(
	config: Record<string, unknown>,
	path: string,
): void {
	if (config.references !== undefined && !isPlainObject(config.references)) {
		throw new Error(
			`Refusing to update ${path}: expected "references" to be an object.`,
		);
	}
	if (config.agent !== undefined && !isPlainObject(config.agent)) {
		throw new Error(
			`Refusing to update ${path}: expected "agent" to be an object.`,
		);
	}
}

function assertAlias(alias: string): void {
	if (!REFERENCE_ALIAS.test(alias)) {
		throw new Error(
			`Invalid reference alias "${alias}". Use lowercase letters, numbers, and hyphens, starting with a letter.`,
		);
	}
}

function normalizeDescription(
	alias: string,
	description: string | undefined,
): string {
	const value = (
		description ??
		`Associated ${alias} repository for cross-repository context.`
	).trim();
	if (value === "")
		throw new Error("The reference description must not be empty.");
	return value;
}

function cloneConfig(config: Record<string, unknown>): Record<string, unknown> {
	return structuredClone(config) as Record<string, unknown>;
}

function ensureSchema(config: Record<string, unknown>): void {
	if (config.$schema === undefined) config.$schema = OPENCODE_SCHEMA;
}

async function writeConfig(
	path: string,
	config: Record<string, unknown>,
): Promise<void> {
	await mkdir(dirname(path), { recursive: true });
	await writeFile(path, `${JSON.stringify(config, null, "\t")}\n`, "utf8");
}

async function readOptionalFile(path: string): Promise<string | null> {
	try {
		return await readFile(path, "utf8");
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
		throw error;
	}
}

function parseConfig(content: string, path: string): Record<string, unknown> {
	const errors: ParseError[] = [];
	const value: unknown = parse(content, errors, { allowTrailingComma: true });
	if (errors.length > 0) {
		throw new Error(`Could not parse ${path} as OpenCode configuration.`);
	}
	if (!isPlainObject(value)) {
		throw new Error(`Refusing to update ${path}: expected a JSON object.`);
	}
	return value;
}

function deepMerge(
	earliest: Record<string, unknown>,
	later: Record<string, unknown>,
): Record<string, unknown> {
	return Object.fromEntries(
		[...new Set([...Object.keys(earliest), ...Object.keys(later)])].map(
			(key) => {
				const earlierValue = earliest[key];
				const laterValue = later[key];
				return [
					key,
					isPlainObject(earlierValue) && isPlainObject(laterValue)
						? deepMerge(earlierValue, laterValue)
						: laterValue === undefined
							? earlierValue
							: laterValue,
				];
			},
		),
	);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
