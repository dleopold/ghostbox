import { createHash } from "node:crypto";
import {
	lstat,
	mkdir,
	readFile,
	readdir,
	rm,
	writeFile,
} from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve } from "node:path";
import { type ParseError, parse } from "jsonc-parser";
import {
	commitCommandTemplate,
	commitPushCommandTemplate,
	curateTestsCommandTemplate,
	forbinAgentTemplate,
	gbBuilderTemplate,
	gbCommitPusherTemplate,
	gbCommitterTemplate,
	gbForbinLoopSkillTemplate,
	gbForbinRemediationSkillTemplate,
	gbLibrarianTemplate,
	gbOracleTemplate,
	gbParallelWavesSkillTemplate,
	gbReviewerTemplate,
	gbScoutTemplate,
	gbSplitReviserTemplate,
	gbTaskRunnerTemplate,
	gbTesterTemplate,
	gbUiCheckSkillTemplate,
	loopCommandTemplate,
} from "../features/forbin.js";
import {
	gbFrontendDesignSkillTemplate,
	telaAgentTemplate,
} from "../features/frontend.js";
import {
	icculusAgentTemplate,
	interrogateCommandTemplate,
} from "../features/icculus.js";
import {
	mapRepoCommandTemplate,
	scribeAgentTemplate,
} from "../features/scribe.js";
import {
	isManagedTemplate,
	writeManagedTemplate,
} from "../lib/managed-template.js";

export const GLOBAL_PROFILE_VERSION = 1;
const MANIFEST_PATH = join(".ghostbox", "global-profile.json");

export interface GlobalProfileResult {
	operation: "install" | "remove";
	configDir: string;
	artifacts: number;
	restartRequired: true;
	message: string;
}

export interface GlobalProfilePrecedenceResult {
	globalConfigPath: string;
	projectConfigPath: string;
	configSources: readonly string[];
	configurationOverrides: readonly string[];
	artifactOverrides: readonly string[];
	message: string;
}

interface GlobalProfileManifest {
	version: typeof GLOBAL_PROFILE_VERSION;
	managed: "global-profile";
	artifacts: Array<{ path: string; hash: string }>;
}

/** Installs only Ghostbox's reusable OpenCode workflow artifacts globally. */
export async function installGlobalProfile(
	configDir: string,
): Promise<GlobalProfileResult> {
	const root = resolve(configDir);
	const artifacts = globalProfileArtifacts();
	await assertNoSymlinks(root);
	await assertInstallable(root, artifacts);

	for (const artifact of artifacts) {
		await writeManagedTemplate(
			join(root, artifact.path),
			artifact.content,
			artifact.marker,
		);
	}
	await writeManifest(root, artifacts);
	return result("install", root, artifacts.length);
}

/** Removes only unchanged artifacts recorded by this profile's manifest. */
export async function removeGlobalProfile(
	configDir: string,
): Promise<GlobalProfileResult> {
	const root = resolve(configDir);
	await assertNoSymlinks(root);
	const manifest = await readManifest(root);
	if (!manifest) {
		throw new Error(`No Ghostbox global profile is installed in ${root}.`);
	}
	const artifacts = globalProfileArtifacts();
	const known = new Map(artifacts.map((artifact) => [artifact.path, artifact]));
	if (!hasExactArtifactPaths(manifest, new Set(known.keys()))) {
		throw new Error(
			`Refusing to remove ${root}: global-profile ownership metadata does not match this Ghostbox version.`,
		);
	}

	for (const entry of manifest.artifacts) {
		const artifact = known.get(entry.path);
		const content = await readRequiredFile(join(root, entry.path));
		if (
			!artifact ||
			!isManagedTemplate(content, artifact.marker) ||
			hash(content) !== entry.hash
		) {
			throw new Error(
				`Refusing to remove changed or unmanaged global-profile artifact: ${join(root, entry.path)}.`,
			);
		}
	}

	for (const entry of manifest.artifacts) {
		await rm(join(root, entry.path));
	}
	await rm(join(root, MANIFEST_PATH));
	return result("remove", root, manifest.artifacts.length);
}

/**
 * Reports OpenCode's documented project-over-global config precedence without
 * modifying either configuration location. Directory artifact loading remains
 * a source-derived diagnostic rather than a compatibility promise.
 */
export async function diagnoseGlobalProfilePrecedence(
	configDir: string,
	projectDir: string,
): Promise<GlobalProfilePrecedenceResult> {
	const globalRoot = resolve(configDir);
	const repositoryRoot = resolve(projectDir);
	const configSources = await readConfigSources(globalRoot, repositoryRoot);
	const globalConfigPath = join(globalRoot, "opencode.json");
	const projectConfigPath = join(repositoryRoot, ".opencode", "opencode.json");
	const configurationOverrides = configurationOverridePaths(configSources);
	const artifactOverrides = await sharedProfileArtifactPaths(
		globalRoot,
		join(repositoryRoot, ".opencode"),
	);
	const details = [
		configurationOverrides.length > 0
			? `Project configuration overrides: ${configurationOverrides.join(", ")}.`
			: "No overlapping global and project configuration values were found.",
		artifactOverrides.length > 0
			? `Project same-name artifacts are expected overrides: ${artifactOverrides.join(", ")}. Directory loading order is source-derived and may change upstream.`
			: "No same-name global and project artifacts were found.",
	].join(" ");

	return Object.freeze({
		globalConfigPath,
		projectConfigPath,
		configSources: Object.freeze(configSources.map(({ path }) => path)),
		configurationOverrides: Object.freeze(configurationOverrides),
		artifactOverrides: Object.freeze(artifactOverrides),
		message: `OpenCode configuration is documented to deep-merge global then project settings, with later project sources winning. ${details}`,
	});
}

export function defaultGlobalProfileDir(
	home = process.env.HOME,
	configHome = process.env.XDG_CONFIG_HOME,
): string {
	if (configHome) {
		if (!isAbsolute(configHome))
			throw new Error("XDG_CONFIG_HOME must be an absolute path when set.");
		return join(configHome, "opencode");
	}
	if (!home)
		throw new Error(
			"HOME is required to locate the OpenCode global configuration directory.",
		);
	return join(home, ".config", "opencode");
}

interface ProfileArtifact {
	path: string;
	content: string;
	marker: string;
}

function globalProfileArtifacts(): ProfileArtifact[] {
	return [
		...agentArtifacts("<!-- ghostbox:managed frontend -->", [
			["tela.md", telaAgentTemplate],
		]),
		...agentArtifacts("<!-- ghostbox:managed icculus -->", [
			["icculus.md", icculusAgentTemplate],
		]),
		...agentArtifacts("<!-- ghostbox:managed scribe -->", [
			["scribe.md", scribeAgentTemplate],
		]),
		...agentArtifacts("<!-- ghostbox:managed forbin -->", [
			["forbin.md", forbinAgentTemplate],
			["gb-task-runner.md", gbTaskRunnerTemplate],
			["gb-split-reviser.md", gbSplitReviserTemplate],
			["gb-committer.md", gbCommitterTemplate],
			["gb-commit-pusher.md", gbCommitPusherTemplate],
			["gb-scout.md", gbScoutTemplate],
			["gb-librarian.md", gbLibrarianTemplate],
			["gb-oracle.md", gbOracleTemplate],
			["gb-reviewer.md", gbReviewerTemplate],
			["gb-builder.md", gbBuilderTemplate],
			["gb-tester.md", gbTesterTemplate],
		]),
		...commandArtifacts("<!-- ghostbox:managed icculus -->", [
			["interrogate.md", interrogateCommandTemplate],
		]),
		...commandArtifacts("<!-- ghostbox:managed scribe -->", [
			["map-repo.md", mapRepoCommandTemplate],
		]),
		...commandArtifacts("<!-- ghostbox:managed forbin -->", [
			["loop.md", loopCommandTemplate],
			["curate-tests.md", curateTestsCommandTemplate],
			["commit.md", commitCommandTemplate],
			["commit-push.md", commitPushCommandTemplate],
		]),
		{
			path: "skills/gb-frontend-design/SKILL.md",
			content: gbFrontendDesignSkillTemplate(),
			marker: "<!-- ghostbox:managed frontend -->",
		},
		...skillArtifacts("<!-- ghostbox:managed forbin -->", [
			["gb-ui-check", gbUiCheckSkillTemplate],
			["gb-parallel-waves", gbParallelWavesSkillTemplate],
			["gb-forbin-remediation", gbForbinRemediationSkillTemplate],
			["gb-forbin-loop", gbForbinLoopSkillTemplate],
		]),
	];
}

function agentArtifacts(
	marker: string,
	templates: Array<[string, () => string]>,
): ProfileArtifact[] {
	return templates.map(([name, template]) => ({
		path: join("agent", name),
		content: template(),
		marker,
	}));
}

function commandArtifacts(
	marker: string,
	templates: Array<[string, () => string]>,
): ProfileArtifact[] {
	return templates.map(([name, template]) => ({
		path: join("command", name),
		content: template(),
		marker,
	}));
}

function skillArtifacts(
	marker: string,
	templates: Array<[string, () => string]>,
): ProfileArtifact[] {
	return templates.map(([name, template]) => ({
		path: join("skills", name, "SKILL.md"),
		content: template(),
		marker,
	}));
}

async function assertInstallable(
	root: string,
	artifacts: ProfileArtifact[],
): Promise<void> {
	const existingManifest = await readOptionalFile(join(root, MANIFEST_PATH));
	if (existingManifest !== null) {
		const manifest = parseManifest(existingManifest, root);
		const knownPaths = new Set(artifacts.map((artifact) => artifact.path));
		if (!hasExactArtifactPaths(manifest, knownPaths)) {
			throw new Error(
				`Refusing to upgrade ${root}: global-profile ownership metadata does not match this Ghostbox version.`,
			);
		}
		await assertRecordedArtifactsUnchanged(root, manifest);
	}
	for (const artifact of artifacts) {
		const existing = await readOptionalFile(join(root, artifact.path));
		if (existing !== null && !isManagedTemplate(existing, artifact.marker)) {
			throw new Error(
				`Refusing to overwrite unmanaged global-profile artifact: ${join(root, artifact.path)}.`,
			);
		}
	}
}

async function assertRecordedArtifactsUnchanged(
	root: string,
	manifest: GlobalProfileManifest,
): Promise<void> {
	for (const entry of manifest.artifacts) {
		const path = join(root, entry.path);
		const content = await readOptionalFile(path);
		if (content === null || hash(content) !== entry.hash) {
			throw new Error(
				`Refusing to upgrade missing or changed global-profile artifact: ${path}. Restore the recorded content or remove the global profile before upgrading.`,
			);
		}
	}
}

function hasExactArtifactPaths(
	manifest: GlobalProfileManifest,
	knownPaths: ReadonlySet<string>,
): boolean {
	const manifestPaths = new Set(manifest.artifacts.map((entry) => entry.path));
	return (
		manifest.artifacts.length === knownPaths.size &&
		manifestPaths.size === knownPaths.size &&
		[...manifestPaths].every((path) => knownPaths.has(path))
	);
}

async function writeManifest(
	root: string,
	artifacts: ProfileArtifact[],
): Promise<void> {
	const manifest: GlobalProfileManifest = {
		version: GLOBAL_PROFILE_VERSION,
		managed: "global-profile",
		artifacts: artifacts.map((artifact) => ({
			path: artifact.path,
			hash: hash(artifact.content),
		})),
	};
	const path = join(root, MANIFEST_PATH);
	await mkdir(dirname(path), { recursive: true });
	await writeFile(path, `${JSON.stringify(manifest, null, "\t")}\n`, "utf8");
}

async function readManifest(
	root: string,
): Promise<GlobalProfileManifest | null> {
	const content = await readOptionalFile(join(root, MANIFEST_PATH));
	return content === null ? null : parseManifest(content, root);
}

function parseManifest(content: string, root: string): GlobalProfileManifest {
	let value: unknown;
	try {
		value = JSON.parse(content);
	} catch {
		throw new Error(
			`Could not parse global-profile ownership metadata in ${root}.`,
		);
	}
	if (!isManifest(value))
		throw new Error(
			`Refusing to use invalid global-profile ownership metadata in ${root}.`,
		);
	return value;
}

function isManifest(value: unknown): value is GlobalProfileManifest {
	return (
		typeof value === "object" &&
		value !== null &&
		(value as GlobalProfileManifest).version === GLOBAL_PROFILE_VERSION &&
		(value as GlobalProfileManifest).managed === "global-profile" &&
		Array.isArray((value as GlobalProfileManifest).artifacts) &&
		new Set(
			(value as GlobalProfileManifest).artifacts.map((entry) => entry?.path),
		).size === (value as GlobalProfileManifest).artifacts.length &&
		(value as GlobalProfileManifest).artifacts.every(
			(entry) =>
				typeof entry?.path === "string" &&
				typeof entry?.hash === "string" &&
				relative(".", entry.path) === entry.path &&
				!entry.path.startsWith(".."),
		)
	);
}

async function assertNoSymlinks(path: string): Promise<void> {
	const stat = await lstat(path).catch((error: NodeJS.ErrnoException) => {
		if (error.code === "ENOENT") return null;
		throw error;
	});
	if (!stat) return;
	if (stat.isSymbolicLink())
		throw new Error(
			`Refusing to traverse symbolic link in global-profile path: ${path}.`,
		);
	if (!stat.isDirectory()) return;
	for (const entry of await readdir(path)) {
		await assertNoSymlinks(join(path, entry));
	}
}

async function readOptionalFile(path: string): Promise<string | null> {
	try {
		return await readFile(path, "utf8");
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
		throw error;
	}
}

interface ConfigSource {
	path: string;
	config: Record<string, unknown>;
}

async function readConfigSources(
	globalRoot: string,
	repositoryRoot: string,
): Promise<ConfigSource[]> {
	const paths = [
		...configPaths(globalRoot),
		...configPaths(repositoryRoot),
		...configPaths(join(repositoryRoot, ".opencode")),
	];
	return (
		await Promise.all(
			paths.map(async (path) => {
				const config = await readConfig(path);
				return config === null ? null : { path, config };
			}),
		)
	).filter((source): source is ConfigSource => source !== null);
}

function configPaths(root: string): string[] {
	return [join(root, "opencode.json"), join(root, "opencode.jsonc")];
}

async function readConfig(
	path: string,
): Promise<Record<string, unknown> | null> {
	const content = await readOptionalFile(path);
	if (content === null) return null;
	const errors: ParseError[] = [];
	const value: unknown = parse(content, errors, { allowTrailingComma: true });
	if (errors.length > 0) {
		throw new Error(
			`Incompatible OpenCode configuration at ${path}: parse errors are not supported.`,
		);
	}
	if (!isPlainObject(value)) {
		throw new Error(
			`Incompatible OpenCode configuration at ${path}: expected a JSON object.`,
		);
	}
	return value;
}

function configurationOverridePaths(
	sources: readonly ConfigSource[],
): string[] {
	let effectiveConfig: Record<string, unknown> = {};
	const overrides = new Set<string>();
	for (const { config } of sources) {
		for (const path of sharedConfigPaths(effectiveConfig, config)) {
			overrides.add(path);
		}
		effectiveConfig = deepMerge(effectiveConfig, config);
	}
	return [...overrides];
}

function sharedConfigPaths(
	earlierConfig: Record<string, unknown>,
	laterConfig: Record<string, unknown>,
	prefix = "",
): string[] {
	return Object.entries(laterConfig).flatMap(([key, laterValue]) => {
		if (!(key in earlierConfig)) return [];
		const path = prefix ? `${prefix}.${key}` : key;
		const earlierValue = earlierConfig[key];
		if (isPlainObject(earlierValue) && isPlainObject(laterValue)) {
			return sharedConfigPaths(earlierValue, laterValue, path);
		}
		return [path];
	});
}

function deepMerge(
	earlierConfig: Record<string, unknown>,
	laterConfig: Record<string, unknown>,
): Record<string, unknown> {
	return Object.fromEntries(
		[
			...new Set([...Object.keys(earlierConfig), ...Object.keys(laterConfig)]),
		].map((key) => {
			const earlierValue = earlierConfig[key];
			const laterValue = laterConfig[key];
			return [
				key,
				isPlainObject(earlierValue) && isPlainObject(laterValue)
					? deepMerge(earlierValue, laterValue)
					: laterValue === undefined
						? earlierValue
						: laterValue,
			];
		}),
	);
}

async function sharedProfileArtifactPaths(
	globalRoot: string,
	projectRoot: string,
): Promise<string[]> {
	const artifacts = globalProfileArtifacts();
	const shared = await Promise.all(
		artifacts.map(async ({ path }) => {
			const aliases = artifactPathAliases(path);
			return (await hasArtifactAtAnyPath(globalRoot, aliases)) &&
				(await hasArtifactAtAnyPath(projectRoot, aliases))
				? path
				: null;
		}),
	);
	return shared.filter((path): path is string => path !== null);
}

function artifactPathAliases(path: string): string[] {
	const [directory, ...rest] = path.split("/");
	if (directory === "agent") return [path, join("agents", ...rest)];
	if (directory === "command") return [path, join("commands", ...rest)];
	return [path];
}

async function hasArtifactAtAnyPath(
	root: string,
	paths: readonly string[],
): Promise<boolean> {
	return (
		await Promise.all(paths.map((path) => readOptionalFile(join(root, path))))
	).some((content) => content !== null);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function readRequiredFile(path: string): Promise<string> {
	const content = await readOptionalFile(path);
	if (content === null)
		throw new Error(
			`Refusing to remove missing global-profile artifact: ${path}.`,
		);
	return content;
}

function hash(content: string): string {
	return createHash("sha256").update(content).digest("hex");
}

function result(
	operation: "install" | "remove",
	configDir: string,
	artifacts: number,
): GlobalProfileResult {
	return {
		operation,
		configDir,
		artifacts,
		restartRequired: true,
		message: `Global Ghostbox profile ${operation === "install" ? "updated" : "removed"} (${artifacts} artifacts). Restart OpenCode to load the configuration change.`,
	};
}
